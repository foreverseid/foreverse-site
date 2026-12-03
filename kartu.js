/* ══════════════════════════════════════════════════════════════════
   FOREVERSE · kartu kenangan

   Satu gambar 1080×1920 (pas untuk story) yang dibuat di HP penerima
   dari isi surat: nama tema, visual tema, nama penerima & pengirim, dan
   satu kalimat pilihan pembeli. Isi surat TIDAK pernah ikut ke kartu.

   Dipakai di dua tempat:
   · pesan.html   → fvKartu.KALIMAT (3 kalimat pilihan per momen)
   · tiap tema    → tema-dasar.js memuat berkas ini saat penutup tema
                    dibangun, lalu memanggil fvKartu.pasang(jangkar)

   Tema baru dapat kartu dengan menambah satu baris di TEMA di bawah
   dan gambar visual tanpa nama orang di /kartu/<tema>.webp (668×610).
   ══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
if (window.fvKartu) return;

/* pilihan 1 dipakai otomatis kalau pembeli tidak mengisi kalimatnya */
var KALIMAT = {
  birthday:    ["Panjang umur, sehat selalu, dan bahagia terus ya, sayang.", "Bahagia dan ceria selalu ya, kamu.", "Makasih sudah lahir ke dunia. Aku beruntung punya kamu."],
  anniversary: ["Makin hari, aku makin sayang sama kamu.", "Makasih sudah bertahan sejauh ini sama aku.", "Masih kamu, dan akan selalu kamu."],
  ldr:         ["Jauh di mata, tapi kamu selalu dekat di hati.", "Sabar ya, sebentar lagi kita ketemu.", "Dari sini, aku kangen kamu setiap hari."],
  graduation:  ["Selamat lulus, sayang. Aku bangga banget sama kamu.", "Kerja kerasmu terbayar. Kamu hebat.", "Satu mimpi tercapai. Kejar yang berikutnya bareng aku, ya."],
  confess:     ["Dari dulu aku suka kamu. Hari ini aku berani bilang.", "Semoga kamu juga merasakan hal yang sama.", "Ternyata dari awal, yang aku tunggu itu kamu."],
  getwell:     ["Cepat sembuh ya, sayang. Aku kangen kamu yang ceria.", "Istirahat yang cukup ya, aku temani dari sini.", "Semoga besok kondisinya sudah jauh lebih baik."],
  askout:      ["Kita habiskan hari ini bersama-sama, yaa.", "Aku jemput ya, kamu tinggal siap-siap.", "Jalan bareng aku, yuk? Aku sudah kangen."],
  lovenote:    ["Kamu alasan aku tersenyum setiap hari.", "Makasih sudah jadi tempat paling nyaman buat aku pulang.", "Aku sayang kamu, hari ini dan seterusnya."],
  proposal:    ["Aku mau menghabiskan sisa hidupku bersama kamu.", "Mau jadi teman hidupku, selamanya?", "Dari semua kemungkinan, aku selalu memilih kamu."],
  apology:     ["Maafin aku ya, sayang. Aku janji belajar jadi lebih baik.", "Aku salah, dan aku benar-benar menyesal.", "Aku kangen kita yang dulu. Baikan, yuk?"],
  congrats:    ["Selamat ya, kamu pantas dapat semua ini.", "Aku ikut bangga sama kamu.", "Ini baru awal. Hal-hal hebat lain sudah menunggumu."],
  parting:     ["Terima kasih untuk semua cerita yang pernah kita punya.", "Semoga kamu selalu bahagia, di mana pun kamu berada.", "Kita selesai, tapi kenangannya akan tetap baik."],
  spesial:     ["Selamat menikmati hari spesialmu, sayang.", "Hari ini milikmu sepenuhnya. Nikmati, ya.", "Semoga hari ini seindah senyummu."]
};
var JUDUL = {
  birthday: "Selamat ulang tahun,", anniversary: "Selamat hari jadi,", ldr: "Sampai ketemu,",
  graduation: "Selamat wisuda,", confess: "Ada yang mau aku bilang,", getwell: "Lekas sembuh,",
  askout: "Jalan bareng, yuk,", lovenote: "Untukmu,", proposal: "Untuk selamanya,",
  apology: "Maafin aku,", congrats: "Selamat,", parting: "Terima kasih,", spesial: "Hari spesialmu,"
};
var LABEL = {
  birthday: "ULANG TAHUN", anniversary: "HARI JADI", ldr: "LDR", graduation: "WISUDA", confess: "PENGAKUAN",
  getwell: "LEKAS SEMBUH", askout: "AJAKAN", lovenote: "LOVE NOTE", proposal: "LAMARAN", apology: "MINTA MAAF",
  congrats: "SELAMAT", parting: "PERPISAHAN", spesial: "HARI SPESIAL"
};
/* tema yang sudah punya visual kartu.
   nama: { x, y, rot, font, warna, maks, rata } = tempat nama penerima ditulis DI ATAS visual
   (koordinat gambar 668×610), supaya visualnya tidak memuat nama contoh. */
var TEMA = {
  "kado-riang":    { nama: "Kado Riang", momen: "birthday", kertas: "#FBF3EA", cahaya: "rgba(240,150,110,.22)", aksen: "#D9603A", selotip: "#F6C86A",
                     tulis: { x: 334, y: 432, rot: -4, font: "800 {u}px 'Baloo 2'", u: 92, warna: "#2A2140", maks: 470, rata: "center" } },
  "sampai-ketemu": { nama: "Sampai Ketemu", momen: "ldr", kertas: "#F4F1F8", cahaya: "rgba(59,49,104,.16)", aksen: "#3B3168", selotip: "#E8A5B0",
                     tulis: { x: 112, y: 506, rot: -5, font: "600 {u}px Fraunces", u: 60, warna: "#16161A", maks: 300, rata: "left" } }
};
var BULAN = ["JAN","FEB","MAR","APR","MEI","JUN","JUL","AGU","SEP","OKT","NOV","DES"];
var VIOLET = "#3B3168", TINTA = "#16161A";

function kalimatUntuk(momen, isian){
  var t = String(isian || "").replace(/\s+/g, " ").trim();
  return t || (KALIMAT[momen] || KALIMAT.lovenote)[0];
}

/* ── huruf ── */
var hurufSiap = null;
function muatHuruf(){
  if (hurufSiap) return hurufSiap;
  /* @font-face baru ada setelah lembar gaya selesai dimuat; fonts.load sebelum itu langsung selesai tanpa huruf */
  var lembar = new Promise(function(ok){
    var l = document.createElement("link"); l.rel = "stylesheet"; l.onload = l.onerror = function(){ ok(); };
    l.href = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&family=Caveat:wght@600&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=Plus+Jakarta+Sans:wght@400;700;800&display=swap";
    document.head.appendChild(l);
  });
  var daftar = ["500 84px Fraunces", "italic 400 84px Fraunces", "600 40px Fraunces", "400 36px Fraunces", "600 64px Caveat", "800 96px 'Baloo 2'", "700 24px 'Plus Jakarta Sans'", "800 20px 'Plus Jakarta Sans'", "400 20px 'Plus Jakarta Sans'"];
  hurufSiap = Promise.race([
    lembar.then(function(){ return Promise.all(daftar.map(function(f){ return document.fonts ? document.fonts.load(f).catch(function(){}) : null; })); }),
    new Promise(function(r){ setTimeout(r, 8000); })
  ]);
  return hurufSiap;
}
function gambar(src){
  return new Promise(function(ok){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ ok(null); }; i.src = src; });
}

/* ── alat gambar ── */
function teksRenggang(c, s, x, y, jarak, rata){
  var lebar = 0, i;
  for (i = 0; i < s.length; i++) lebar += c.measureText(s[i]).width + (i < s.length - 1 ? jarak : 0);
  var mulai = rata === "center" ? x - lebar / 2 : rata === "right" ? x - lebar : x;
  c.textAlign = "left";
  for (i = 0; i < s.length; i++) { c.fillText(s[i], mulai, y); mulai += c.measureText(s[i]).width + jarak; }
  return lebar;
}
function bungkus(c, s, maks){
  var kata = s.split(" "), baris = [], kini = "";
  kata.forEach(function(k){
    var coba = kini ? kini + " " + k : k;
    if (c.measureText(coba).width > maks && kini) { baris.push(kini); kini = k; } else kini = coba;
  });
  if (kini) baris.push(kini);
  return baris;
}
function pas(c, font, u, s, maks, min){
  for (; u > min; u -= 2) { c.font = font.replace("{u}", u); if (c.measureText(s).width <= maks) break; }
  c.font = font.replace("{u}", u); return u;
}
function kotakBulat(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function label(c, s, x, y, warna, isi){
  c.font = "800 20px 'Plus Jakarta Sans'";
  var w = 0; for (var i = 0; i < s.length; i++) w += c.measureText(s[i]).width + 3.6;
  kotakBulat(c, x, y, w + 36 - 3.6, 44, 6);
  if (isi) { c.fillStyle = warna; c.fill(); c.fillStyle = "#fff"; }
  else { c.strokeStyle = warna; c.lineWidth = 2.5; c.stroke(); c.fillStyle = warna; }
  teksRenggang(c, s, x + 18, y + 29, 3.6, "left");
  return w + 36;
}

/* ── kartu ──
   data: { tema, penerima, pengirim, kartu }. Hasil: Promise<Blob|null> */
function buat(data){
  var T = TEMA[data.tema]; if (!T) return Promise.resolve(null);
  return Promise.all([muatHuruf(), gambar("/kartu/" + data.tema + ".webp?v=1"), gambar("/foreverse-logo.png")]).then(function(h){
    var vis = h[1], logo = h[2];
    var W = 1080, H = 1920, kv = document.createElement("canvas"); kv.width = W; kv.height = H;
    var c = kv.getContext("2d");
    var penerima = String(data.penerima || "kamu").trim(), pengirim = String(data.pengirim || "").trim();

    /* kertas + cahaya + butiran */
    c.fillStyle = T.kertas; c.fillRect(0, 0, W, H);
    var g = c.createRadialGradient(540, 806, 0, 540, 806, 900); g.addColorStop(0, T.cahaya); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var bt = document.createElement("canvas"); bt.width = bt.height = 160; var bc = bt.getContext("2d"), px = bc.createImageData(160, 160);
    for (var i = 0; i < px.data.length; i += 4) { px.data[i] = 115; px.data[i + 1] = 97; px.data[i + 2] = 77; px.data[i + 3] = Math.random() * 22; }
    bc.putImageData(px, 0, 0); c.fillStyle = c.createPattern(bt, "repeat"); c.fillRect(0, 0, W, H);

    /* kepala: momen · tanggal, lalu judul + nama */
    var d = new Date(), tgl = d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear();
    c.fillStyle = VIOLET; c.font = "700 24px 'Plus Jakarta Sans'";
    var eb = (LABEL[T.momen] || "") + " · " + tgl, lb = teksRenggang(c, eb, 540, 168, 6.2, "center");
    c.globalAlpha = .35; c.fillRect(540 - lb / 2 - 72, 159, 54, 2); c.fillRect(540 + lb / 2 + 18, 159, 54, 2); c.globalAlpha = 1;
    c.fillStyle = TINTA; c.textAlign = "center";
    pas(c, "500 {u}px Fraunces", 88, JUDUL[T.momen] || "Untukmu,", 960, 56); c.fillText(JUDUL[T.momen] || "Untukmu,", 540, 282);
    c.fillStyle = T.aksen; pas(c, "italic 400 {u}px Fraunces", 88, penerima, 960, 48); c.fillText(penerima, 540, 374);

    /* prangko bergerigi (digambar terpisah, lalu ditempel dengan bayangan) */
    var PW = 740, PH = 780, pr = document.createElement("canvas"); pr.width = PW; pr.height = PH;
    var p = pr.getContext("2d"); p.fillStyle = "#fff"; p.fillRect(0, 0, PW, PH);
    if (vis) p.drawImage(vis, 36, 36, 668, 610); else { p.fillStyle = T.aksen; p.fillRect(36, 36, 668, 610); }
    var tl = T.tulis;
    if (tl) {
      p.save(); p.translate(36 + tl.x, 36 + tl.y); p.rotate(tl.rot * Math.PI / 180); p.fillStyle = tl.warna;
      p.textAlign = tl.rata; pas(p, tl.font, tl.u, penerima, tl.maks, 28); p.fillText(penerima, 0, 0); p.restore();
    }
    p.strokeStyle = "rgba(0,0,0,.06)"; p.lineWidth = 2; p.strokeRect(37, 37, 666, 608);
    p.fillStyle = VIOLET; p.font = "600 40px Fraunces"; p.textAlign = "left"; p.fillText(T.nama, 44, 36 + 610 + 64);
    p.globalCompositeOperation = "destination-out";
    for (var x = 19; x < PW; x += 38) { p.beginPath(); p.arc(x, 0, 13, 0, 7); p.arc(x, PH, 13, 0, 7); p.fill(); }
    for (var y = 19; y < PH; y += 38) { p.beginPath(); p.arc(0, y, 13, 0, 7); p.arc(PW, y, 13, 0, 7); p.fill(); }
    var SK = 1.04;
    c.save(); c.translate(540, 448 + PH * SK / 2); c.rotate(-2.2 * Math.PI / 180); c.scale(SK, SK);
    c.shadowColor = "rgba(60,30,20,.22)"; c.shadowBlur = 34; c.shadowOffsetY = 26;
    c.drawImage(pr, -PW / 2, -PH / 2); c.restore();

    /* selotip */
    c.save(); c.translate(540, 450); c.rotate(-5 * Math.PI / 180); c.globalAlpha = .82; c.fillStyle = T.selotip;
    c.fillRect(-120, -31, 240, 62); c.restore();

    /* cap pos: tanggal kartu dibuat + garis gelombang */
    c.save(); c.translate(812, 1192); c.rotate(-8 * Math.PI / 180); c.globalAlpha = .82;
    c.strokeStyle = VIOLET; c.fillStyle = VIOLET; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 98, 0, 7); c.stroke();
    c.textAlign = "center"; c.font = "600 40px Fraunces"; c.fillText(String(d.getDate()), 0, -6);
    c.font = "800 20px 'Plus Jakarta Sans'"; teksRenggang(c, BULAN[d.getMonth()], 0, 26, 3, "center"); teksRenggang(c, String(d.getFullYear()), 0, 54, 3, "center");
    c.lineCap = "round";
    for (var k = 0; k < 3; k++) {
      c.beginPath(); var yy = -48 + k * 30; c.moveTo(80, yy);
      for (var s = 0; s < 4; s++) c.quadraticCurveTo(95 + s * 30, yy - 12, 110 + s * 30, yy), c.quadraticCurveTo(125 + s * 30, yy + 12, 140 + s * 30, yy);
      c.stroke();
    }
    c.restore();

    /* catatan bergaris berisi kalimat pilihan pembeli */
    var NX = 100, NW = 850, kal = kalimatUntuk(T.momen, data.kartu), u = 64;
    c.font = "600 64px Caveat"; var bar = bungkus(c, kal, NW - 100);
    if (bar.length > 3) { u = 54; c.font = "600 54px Caveat"; bar = bungkus(c, kal, NW - 100); }
    var lh = u + 8, NH = 56 + bar.length * lh + 78;
    c.save(); c.translate(NX + NW / 2, 1372 + NH / 2); c.rotate(1.6 * Math.PI / 180); c.translate(-NW / 2, -NH / 2);
    c.shadowColor = "rgba(60,30,20,.16)"; c.shadowBlur = 30; c.shadowOffsetY = 18;
    c.fillStyle = "#FFFDF8"; c.fillRect(0, 0, NW, NH); c.shadowColor = "transparent";
    c.fillStyle = "rgba(59,49,104,.13)";
    for (var gy = 56 + lh - 6; gy < NH - 50; gy += lh) c.fillRect(0, gy, NW, 2);
    c.fillStyle = "#2A2140"; c.textAlign = "left";
    bar.forEach(function(b, n){ c.fillText(b, 50, 56 + (n + 1) * lh - 18); });
    c.rotate(-2 * Math.PI / 180); label(c, "UNTUK " + penerima.toUpperCase(), 44, -22, T.aksen, true); c.rotate(2 * Math.PI / 180);
    if (pengirim) {
      c.font = "800 20px 'Plus Jakarta Sans'"; var teksDari = "DARI " + pengirim.toUpperCase(), wd = 0;
      for (var q = 0; q < teksDari.length; q++) wd += c.measureText(teksDari[q]).width + 3.6;
      label(c, teksDari, NW - 50 - (wd + 32.4), NH - 62, VIOLET, false);
    }
    c.restore();

    /* kaki: logo + foreverse.id + tagline (di atas zona balas story) */
    c.fillStyle = VIOLET; c.font = "400 36px Fraunces"; c.textAlign = "left";
    var lw = c.measureText("foreverse.id").width, x0 = 540 - (44 + 12 + lw) / 2;
    if (logo) c.drawImage(logo, x0, 1772 - 36, 44, 44 * logo.height / logo.width);
    c.fillText("foreverse.id", x0 + 56, 1770);
    c.globalAlpha = .65; c.font = "400 20px 'Plus Jakarta Sans'"; teksRenggang(c, "Surat digital yang bisa dimainkan.", 540, 1810, 1.2, "center"); c.globalAlpha = 1;

    return new Promise(function(ok){ kv.toBlob(function(b){ ok(b); }, "image/jpeg", 0.92); });
  });
}

/* ── panel di penutup tema ── */
function gaya(){
  if (document.getElementById("fvk-gaya")) return;
  var s = document.createElement("style"); s.id = "fvk-gaya";
  /* !important: gaya tema (huruf, warna, ukuran p/button) tidak boleh menembus panel */
  var I = " !important";
  s.textContent =
    ".fvk{box-sizing:border-box" + I + ";display:flex" + I + ";gap:16px;align-items:center;max-width:440px;width:calc(100% - 8px);margin:18px auto 6px" + I + ";padding:16px" + I + ";border-radius:20px" + I + ";background:#FBFAF7" + I + ";color:#16161A" + I + ";box-shadow:0 10px 28px rgba(0,0,0,.14);text-align:left" + I + ";position:relative;z-index:5}" +
    ".fvk *{box-sizing:border-box" + I + ";letter-spacing:0" + I + ";text-transform:none" + I + ";text-shadow:none" + I + "}" +
    ".fvk .fvk-pra{flex:0 0 84px;width:84px" + I + ";height:149px" + I + ";border-radius:10px;background:#E4E2DC;object-fit:cover;box-shadow:0 4px 12px rgba(0,0,0,.12);margin:0" + I + "}" +
    ".fvk .fvk-isi{flex:1;min-width:0}" +
    ".fvk .fvk-j{font:500 18px/1.25 Fraunces,Georgia,serif" + I + ";color:#16161A" + I + ";margin:0 0 4px" + I + ";padding:0" + I + "}" +
    ".fvk .fvk-k{font:400 13px/1.45 'Plus Jakarta Sans',system-ui,sans-serif" + I + ";color:#5A566A" + I + ";margin:0 0 12px" + I + ";padding:0" + I + "}" +
    ".fvk .fvk-tb{display:flex" + I + ";gap:8px;flex-wrap:wrap;margin:0" + I + "}" +
    ".fvk .fvk-tb button{flex:1 1 120px;border-radius:999px" + I + ";padding:11px 10px" + I + ";font:700 14px/1.2 'Plus Jakarta Sans',system-ui,sans-serif" + I + ";cursor:pointer;border:1.5px solid #3B3168" + I + ";margin:0" + I + ";min-height:0" + I + ";width:auto" + I + ";box-shadow:none" + I + "}" +
    ".fvk .fvk-u{background:#3B3168" + I + ";color:#fff" + I + "}.fvk .fvk-d{background:#fff" + I + ";color:#3B3168" + I + "}.fvk .fvk-tb button:disabled{opacity:.6}" +
    ".fvk .fvk-kabar{font:400 12px/1.4 'Plus Jakarta Sans',system-ui,sans-serif" + I + ";color:#5A566A" + I + ";margin:8px 0 0" + I + ";min-height:1em}";
  document.head.appendChild(s);
}
function bacaData(){
  try { return JSON.parse(document.getElementById("foreverse-data").textContent) || {}; } catch (e) { return {}; }
}
function bisaBagikan(berkas){
  try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [berkas] })); } catch (e) { return false; }
}
function unduh(blob, nama){
  var a = document.createElement("a"), u = URL.createObjectURL(blob);
  a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(u); }, 4000);
}
function pasang(jangkar, dataLuar){
  var data = dataLuar || bacaData(); if (!TEMA[data.tema] || !jangkar || !jangkar.parentNode) return null;
  if (document.querySelector(".fvk")) return document.querySelector(".fvk");
  gaya();
  var p = document.createElement("div"); p.className = "fvk";
  p.innerHTML = '<img class="fvk-pra" alt="Kartu kenangan">' +
    '<div class="fvk-isi"><p class="fvk-j">Simpan surat ini jadi kartu</p><p class="fvk-k">Gambar kenangan yang pas untuk story atau dikirim lewat chat.</p>' +
    '<div class="fvk-tb"><button type="button" class="fvk-u">Simpan kenangan</button><button type="button" class="fvk-d">Bagikan</button></div><p class="fvk-kabar" role="status"></p></div>';
  jangkar.parentNode.insertBefore(p, jangkar.nextSibling);
  var janji = null, nama = "kenangan-foreverse.jpg";
  function siapkan(){
    if (!janji) janji = buat(data).then(function(b){
      if (b) p.querySelector(".fvk-pra").src = URL.createObjectURL(b);
      return b;
    });
    return janji;
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function(e){ if (e.some(function(x){ return x.isIntersecting; })) { io.disconnect(); siapkan(); } }, { rootMargin: "200px" });
    io.observe(p);
  } else siapkan();
  var kabar = p.querySelector(".fvk-kabar");
  function jalan(tb, bagikan){
    tb.disabled = true; kabar.textContent = "Menyiapkan kartunya…";
    siapkan().then(function(b){
      if (!b) throw new Error("Kartunya belum bisa dibuat. Coba lagi, ya.");
      var f = new File([b], nama, { type: "image/jpeg" });
      var iPhone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      /* iPhone tidak menyimpan unduhan ke Foto; lembar bagikan punya "Simpan Gambar" */
      if ((bagikan || iPhone) && bisaBagikan(f))
        return navigator.share({ files: [f] }).then(function(){ kabar.textContent = ""; }, function(x){ if (x && x.name === "AbortError") kabar.textContent = ""; else throw x; });
      unduh(b, nama);
      kabar.textContent = bagikan ? "HP ini belum bisa langsung membagikan gambar. Kartunya sudah diunduh, kirim dari galeri, ya." : "Kartunya sudah diunduh ke HP-mu.";
    }).catch(function(x){ kabar.textContent = (x && x.message) || "Kartunya belum bisa dibuat. Coba lagi, ya."; })
      .then(function(){ tb.disabled = false; });
  }
  p.querySelector(".fvk-u").addEventListener("click", function(){ jalan(this, false); });
  p.querySelector(".fvk-d").addEventListener("click", function(){ jalan(this, true); });
  return p;
}

window.fvKartu = { KALIMAT: KALIMAT, JUDUL: JUDUL, TEMA: TEMA, kalimatUntuk: kalimatUntuk, buat: buat, pasang: pasang };
})();
