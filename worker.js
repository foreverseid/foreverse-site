/* ══════════════════════════════════════════════════════════════════
   FOREVERSE · pintu masuk Worker

   File ini yang membuat Cloudflare mengenali project sebagai Worker
   yang punya kode - bukan cuma kumpulan file statis. Tanpa ini,
   Bindings dan Secrets tidak bisa dipasang.

   Tugasnya cuma mengarahkan:
     /api/...      → logika sistem pesanan
     /f/...        → foto pelanggan
     /s/<kode>     → halaman surat
     /edit/<kode>  → halaman ubah surat
     selain itu    → file biasa (index.html, gambar, dll)
   ══════════════════════════════════════════════════════════════════ */

import { onRequest as tanganiApi, rawatHarian, rawatSering, infoGerbang, isiUntukPenerima, kodeDitahan } from "./functions/api/[[jalur]].js";
import { halamanGerbang } from "./functions/gerbang.js";
import { halamanMomen, MOMEN } from "./functions/momen.js";
import { onRequestGet as tanganiFoto } from "./functions/f/[[jalur]].js";

/* Ambil satu halaman statis TANPA membiarkan pengalihan sampai ke browser.

   Cloudflare menjawab permintaan "/surat.html" dengan pengalihan 307 ke
   "/surat". Kalau pengalihan itu diteruskan ke browser, alamat berubah dari
   "/s/nyk67z" menjadi "/surat" - kodenya hilang, dan suratnya tidak bisa
   dibuka. Jadi pengalihannya diikuti di sini, di server, dan browser hanya
   menerima isi halamannya. */
async function ambilHalaman(env, asal, nama, request) {
  async function minta(alamat) {
    let r = await env.ASSETS.fetch(new Request(alamat, request));
    for (let i = 0; i < 3 && r.status >= 300 && r.status < 400; i++) {
      const tujuan = r.headers.get("location");
      if (!tujuan) break;
      r = await env.ASSETS.fetch(new Request(new URL(tujuan, asal).toString(), request));
    }
    return r;
  }

  let r = await minta(asal + "/" + nama);
  if (r.status !== 200) r = await minta(asal + "/" + nama + ".html");

  const kepala = new Headers(r.headers);
  kepala.delete("location");
  kepala.set("cache-control", "no-store");
  kepala.set("content-type", "text/html; charset=utf-8");
  return new Response(r.body, { status: r.status, headers: kepala });
}

/* ── header keamanan untuk SEMUA jawaban ──
   CSP sengaja dibatasi ke yang tidak bisa merusak tema: tema memakai
   skrip & gaya sebaris, Google Fonts, foto blob/data, dan audio unggahan. */
const KEAMANAN = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  /* script-src: hanya skrip dari situs sendiri (tema memakai skrip sebaris; tidak
     ada skrip pihak ketiga selain Cloudflare Web Analytics yang disisipkan Cloudflare)
     - kalaupun ada celah, skrip luar tidak bisa dimuat.
     connect-src: fetch hanya ke /api sendiri - data tidak bisa dikirim keluar. */
  "content-security-policy": "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com"
};
function pasangKeamanan(r, jalur, env) {
  const kepala = new Headers(r.headers);
  /* CSP berkas unggahan (/f/: default-src 'none'; sandbox) lebih ketat, jangan ditimpa */
  const cspSendiri = /sandbox/.test(kepala.get("content-security-policy") || "");
  for (const [k, v] of Object.entries(KEAMANAN))
    if (!(cspSendiri && k === "content-security-policy")) kepala.set(k, v);
  /* lapis kedua di samping robots.txt & meta noindex: halaman pribadi tidak diindeks */
  if (/^\/(s|edit|f|api|developer|perpanjang)(\/|$|\.)|^\/(pesan|selesai)/.test(jalur || ""))
    kepala.set("x-robots-tag", "noindex, nofollow, noarchive");
  /* staging tidak boleh diindeks sama sekali, dan tiap halaman diberi pita penanda */
  if (env && env.STAGING) {
    kepala.set("x-robots-tag", "noindex, nofollow, noarchive");
    if ((kepala.get("content-type") || "").includes("text/html")) {
      const pita = '<div style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#E8734A;color:#fff;font:600 12px/1.6 sans-serif;text-align:center;padding:3px;pointer-events:none">STAGING · bukan situs asli · pembayaran sandbox</div>';
      kepala.delete("content-length");
      return r.text().then(h => new Response(h.replace(/<\/body>/i, pita + "</body>"), { status: r.status, statusText: r.statusText, headers: kepala }));
    }
  }
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: kepala });
}

/* Skrip kecil yang disisipkan ke setiap /s/<kode>: mengabari server bahwa
   surat dibuka, kecuali di perangkat yang baru saja membayar surat itu
   (penanda "fv-edit-<kode>" dipasang pesan.html saat memesan atau membuka tautan edit),
   dan kecuali dibuka dari /developer (alamat berakhiran ?pratinjau=1). */
function sisipDibuka(html, kode) {
  const skrip = "<script>(function(){if(/[?&]pratinjau=1/.test(location.search))return;try{if(localStorage.getItem(\"fv-edit-" + kode +
    "\"))return}catch(_){}fetch(\"/api/dibuka\",{method:\"POST\",headers:{\"content-type\":\"application/json\"}," +
    "body:JSON.stringify({kode:\"" + kode + "\"}),keepalive:true}).catch(function(){})})()</script>";
  /* pembantu balasan harus ada SEBELUM skrip tema berjalan → taruh di <head> */
  const h = html.search(/<head[^>]*>/i);
  if (h > -1) { const akhirHead = html.indexOf(">", h) + 1; html = html.slice(0, akhirHead) + balasanPenerima(kode) + html.slice(akhirHead); }
  else html = balasanPenerima(kode) + html;
  const i = html.lastIndexOf("</body>");
  return i < 0 ? html + skrip : html.slice(0, i) + skrip + html.slice(i);
}

/* window.fvBalas - dipakai penutup tiap tema untuk tombol "Kirim balasan".
   Hanya ada di surat sungguhan (/s/<kode>), tidak di demo atau pratinjau,
   jadi tema yang dibuka tanpa skrip ini tetap memakai jalur WhatsApp saja.
   tombol(sumber, contoh, label): membuat tombol sejenis elemen "contoh"
   (tag & kelas sama); sumber = textarea, atau teks jadi. */
function balasanPenerima(kode) {
  return "<script>(function(){if(/[?&]pratinjau=1/.test(location.search))return;" +
    "function kirim(t){return fetch('/api/balas',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kode:" + JSON.stringify(kode) + ",teks:t})})" +
    ".then(function(r){return r.json()}).then(function(j){if(!j.ok)throw new Error(j.pesan||'Belum terkirim.');return j})}" +
    "window.fvBalas={kirim:kirim,tombol:function(sumber,contoh,label){" +
    "var b=document.createElement(contoh&&contoh.tagName==='BUTTON'?'button':'a');b.className=(contoh&&contoh.className)||'';" +
    "if(b.tagName==='A'){b.href='#';b.setAttribute('role','button')}else b.type='button';b.textContent=label;" +
    "b.addEventListener('click',function(e){e.preventDefault();if(b.dataset.s)return;" +
    "var t=typeof sumber==='string'?sumber:String(sumber.value||'').trim();if(!t){sumber.focus&&sumber.focus();return}" +
    "b.dataset.s='1';b.textContent='Mengirim…';kirim(t).then(function(){b.textContent='Terkirim \u2713';if(sumber.readOnly!==undefined)sumber.readOnly=true})" +
    ".catch(function(x){b.textContent=x.message;setTimeout(function(){b.textContent=label;delete b.dataset.s},2600)})});return b}}})()</script>";
}

export default {
  async fetch(request, env, ctx) {
    return pasangKeamanan(await tangani(request, env, ctx), new URL(request.url).pathname, env);
  },
  /* Cron Trigger harian (wrangler.jsonc → triggers.crons): pengingat masa
     simpan, penghapusan surat yang masanya habis, dan pembersihan draf. */
  async scheduled(event, env, ctx) {
    // cron harian 02.00 WIB → rawatHarian; cron tiap 15 menit → rawatSering
    ctx.waitUntil(event.cron === "0 19 * * *" ? rawatHarian(env) : rawatSering(env));
  }
};

async function tangani(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;

    try {
      /* ── sistem pesanan ── */
      if (p === "/api" || p.startsWith("/api/")) {
        return await tanganiApi({
          request,
          env,
          params: {},
          waitUntil: (janji) => ctx.waitUntil(janji)
        });
      }

      /* ── foto pelanggan ── */
      if (p.startsWith("/f/")) {
        return await tanganiFoto({
          request,
          env,
          params: { jalur: p.slice(3).split("/").filter(Boolean) }
        });
      }

      /* ── www.foreverse.id → foreverse.id ──
         Satu alamat saja, supaya Cloudflare Access (yang memagari
         /developer di foreverse.id) tidak bisa dilewati lewat www. */
      if (url.hostname.startsWith("www.")) {
        url.hostname = url.hostname.slice(4);
        return Response.redirect(url.toString(), 301);
      }

      /* ── tema yang dirombak & berganti nama: alamat lama dialihkan ── */
      const PINDAH_TEMA = { "peta-perjalanan": "kapal-botol", "graduation-benih": "loker-terakhir" };
      const lamaBerkas = p.match(/^\/(peta-perjalanan|graduation-benih)(-demo)?(\.html)?$/);
      if (lamaBerkas)
        return Response.redirect(url.origin + "/" + PINDAH_TEMA[lamaBerkas[1]] + (lamaBerkas[2] || "") + ".html", 301);

      /* ── halaman beranda yang terpisah: satu berkas index.html ── */
      if (/^\/(template|momen|contoh|cara-pesan|harga|faq)\/?$/.test(p) || /^\/tema\/[a-z0-9-]+\/?$/.test(p))
        return await ambilHalaman(env, url.origin, "index", request);

      /* ── halaman per momen untuk mesin pencari: /ulang-tahun, /anniversary, … ── */
      const slugMomen = p.replace(/^\/|\/$/g, "");
      if (MOMEN[slugMomen]) {
        let mati = [];
        try { const r = env.DB && await env.DB.prepare(`SELECT nilai FROM pengaturan WHERE kunci='tema_mati'`).first(); mati = JSON.parse((r && r.nilai) || "[]"); } catch (_) {}
        return new Response(halamanMomen(slugMomen, mati), {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
      }

      if (p === "/kreator" || p === "/kreator/") return await ambilHalaman(env, url.origin, "kreator", request);

      /* ── tautan kreator: /r/KODE → beranda, kodenya diingat 30 hari ── */
      const rujuk = p.match(/^\/r\/([A-Za-z0-9]{3,20})\/?$/);
      if (rujuk) {
        const kodeRef = rujuk[1].toUpperCase();
        return new Response(null, { status: 302, headers: {
          location: "/?kreator=" + kodeRef,
          "set-cookie": "fv_ref=" + kodeRef + "; Path=/; Max-Age=" + 30 * 86400 + "; SameSite=Lax; Secure",
          "cache-control": "no-store" } });
      }

      /* ── perpanjangan masa simpan: /perpanjang/<token> ── */
      if (/^\/perpanjang\/[A-Za-z0-9]{8,40}\/?$/.test(p))
        return await ambilHalaman(env, url.origin, "perpanjang", request);

      /* ── alamat pendek: /edit/<token> ── */
      if (/^\/edit\/[A-Za-z0-9]{8,40}\/?$/.test(p))
        return await ambilHalaman(env, url.origin, "pesan", request);

      /* ── alamat pendek: /s/<kode> ──
         Semua mesin tema (surat.html = Bait, kado-riang.html,
         langit-harapan.html, kapal-botol.html, zona-waktu.html,
         loker-terakhir.html, confess-kunang.html, getwell-365.html,
         pasar-malam.html, lewat-duluan.html, kasus-pengirim.html, rumah-contoh.html,
         kotak-musik.html, garis-finis.html, stasiun-terakhir.html, rumah-menyala.html, hitung-mundur.html, pabrik-cokelat.html, malam-takbiran.html, pemutaran-perdana.html, herbarium.html, celengan.html, gembok.html, toko-bunga.html, buku-kita.html, buku-kita.html, kalender-kita.html, kapsul-waktu.html, rekap-umurmu.html, balon-huruf.html, mesin-capit.html, komputer-lama.html, bangku-belakang.html, sampai-ketemu.html, episode-kita.html, selamanya.html, lukis.html, seserahan.html, kunci-cadangan.html, pesawat.html, jemuran.html, bekal.html, cangkir.html, tanaman.html, titipan.html, bubur.html, pengumuman.html, tumpeng.html, payung.html, meja-dua.html, edisi-kamu.html, prosesi.html, studio.html, persembahan.html, sulam.html, radio.html, koper.html,
         rekonstruksi.html)
         berbagi alamat /s/<kode> yang sama. Temanya dilihat dulu di D1,
         baru file yang cocok disajikan. Bait tetap mengambil datanya
         sendiri lewat fetch client-side (lihat surat.html) - mesin-mesin
         lain datanya ditulis langsung di sini, karena mesinnya membaca
         data secara serentak (tanpa fetch) saat halamannya baru dibuka. */
      if (/^\/s\/[A-Za-z0-9]{4,16}\/?$/.test(p)) {
        const kode = p.split("/")[2];
        if (await kodeDitahan(env, request, false))
          return new Response("Terlalu banyak alamat surat yang salah. Coba lagi beberapa menit lagi, ya.",
            { status: 429, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
        let baris = null;
        try { baris = env.DB && await env.DB.prepare("SELECT tema,isi,status,aktif,simpan_sampai FROM pesanan WHERE kode=?").bind(kode).first(); }
        catch (_) { baris = null; }

        if (!baris || baris.status !== "lunas" || !baris.aktif) {
          if (!baris) await kodeDitahan(env, request, true);
          return new Response(
            "<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\">" +
            "<body style=\"font-family:system-ui;background:#FAF3E8;color:#1B1B2F;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center\">" +
            "<p>" + (baris && baris.simpan_sampai && baris.simpan_sampai <= Date.now()
              ? "Masa simpan surat ini sudah habis, jadi isi dan fotonya sudah kami hapus untuk menjaga privasi kalian."
              : "Surat ini tidak ditemukan atau belum aktif.") + "</p></body>",
            { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }
          );
        }

        /* kunci pembuka: selama belum terbuka, yang disajikan hanya gerbangnya */
        let isiPenuh = {};
        try { isiPenuh = JSON.parse(baris.isi || "{}"); } catch (_) {}
        const gerbang = infoGerbang(isiPenuh, request.headers.get("cookie"), kode);
        if (gerbang)
          return new Response(halamanGerbang(gerbang, kode), {
            headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
          });

        const tema = baris.tema;
        const nama = tema === "kado-riang" ? "kado-riang"
          : tema === "langit-harapan" ? "langit-harapan"
          : (tema === "kapal-botol" || tema === "peta-perjalanan") ? "kapal-botol"
          : tema === "zona-waktu" ? "zona-waktu"
          : (tema === "loker-terakhir" || tema === "graduation-benih") ? "loker-terakhir"
          : tema === "confess-kunang" ? "confess-kunang"
          : tema === "getwell-365" ? "getwell-365"
          : tema === "pasar-malam" ? "pasar-malam"
          : tema === "lewat-duluan" ? "lewat-duluan"
          : tema === "kasus-pengirim" ? "kasus-pengirim"
          : tema === "rekonstruksi" ? "rekonstruksi"
          : tema === "rumah-contoh" ? "rumah-contoh"
          : tema === "kotak-musik" ? "kotak-musik"
          : tema === "garis-finis" ? "garis-finis"
          : tema === "stasiun-terakhir" ? "stasiun-terakhir"
          : tema === "rumah-menyala" ? "rumah-menyala"
          : tema === "hitung-mundur" ? "hitung-mundur"
          : tema === "pabrik-cokelat" ? "pabrik-cokelat"
          : tema === "malam-takbiran" ? "malam-takbiran"
          : tema === "pemutaran-perdana" ? "pemutaran-perdana"
          : tema === "herbarium" ? "herbarium"
          : tema === "celengan" ? "celengan"
          : tema === "koper" ? "koper"
          : tema === "gembok" ? "gembok"
          : tema === "toko-bunga" ? "toko-bunga"
          : tema === "buku-kita" ? "buku-kita"
          : tema === "kalender-kita" ? "kalender-kita"
          : tema === "kapsul-waktu" ? "kapsul-waktu"
          : tema === "rekap-umurmu" ? "rekap-umurmu"
          : tema === "balon-huruf" ? "balon-huruf"
          : tema === "mesin-capit" ? "mesin-capit"
          : tema === "komputer-lama" ? "komputer-lama"
          : tema === "bangku-belakang" ? "bangku-belakang"
          : tema === "sampai-ketemu" ? "sampai-ketemu"
          : tema === "episode-kita" ? "episode-kita"
          : tema === "selamanya" ? "selamanya"
          : tema === "lukis" ? "lukis"
          : tema === "seserahan" ? "seserahan"
          : tema === "kunci-cadangan" ? "kunci-cadangan"
          : tema === "pesawat" ? "pesawat"
          : tema === "jemuran" ? "jemuran"
          : tema === "bekal" ? "bekal"
          : tema === "cangkir" ? "cangkir"
          : tema === "tanaman" ? "tanaman"
          : tema === "titipan" ? "titipan"
          : tema === "bubur" ? "bubur"
          : tema === "pengumuman" ? "pengumuman"
          : tema === "tumpeng" ? "tumpeng"
          : tema === "payung" ? "payung"
          : tema === "meja-dua" ? "meja-dua"
          : tema === "edisi-kamu" ? "edisi-kamu"
          : tema === "prosesi" ? "prosesi"
          : tema === "studio" ? "studio"
          : tema === "persembahan" ? "persembahan"
          : tema === "sulam" ? "sulam"
          : tema === "radio" ? "radio"
          : "surat";
        const r = await ambilHalaman(env, url.origin, nama, request);

        const html = await r.text();
        if (nama === "surat")   // Bait: ambil datanya sendiri lewat /api/surat
          return new Response(sisipDibuka(html, kode), { status: r.status, headers: new Headers(r.headers) });

        /* semua "<" jadi \u003c: JSON tetap sama artinya, tapi teks pembeli
           ("</script>", "<!--<script>") tidak bisa memotong atau merusak tag skrip */
        const aman = JSON.stringify(Object.assign({ tema }, isiUntukPenerima(isiPenuh))).replace(/</g, "\\u003c");
        const ditulis = html.replace(
          /(<script id="foreverse-data" type="application\/json">\n)[\s\S]*?(\n<\/script>)/,
          "$1" + aman + "$2"
        );
        const kepala = new Headers(r.headers);
        return new Response(sisipDibuka(ditulis, kode), { status: r.status, headers: kepala });
      }

      /* ── sisanya: file biasa ── */
      return await env.ASSETS.fetch(request);

    } catch (e) {
      return new Response(
        JSON.stringify({ ok: false, pesan: "Terjadi kesalahan di server. Coba lagi sebentar, ya." }),
        { status: 500, headers: { "content-type": "application/json; charset=utf-8" } }
      );
    }
}
