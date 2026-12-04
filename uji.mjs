/* ══════════════════════════════════════════════════════════════════
   FOREVERSE · uji otomatis alur pembayaran DOKU
   Jalankan:  node uji.mjs
   ══════════════════════════════════════════════════════════════════ */

import { buatLingkungan, KUNCI, rangkaiBebas, tandaBebas, digestBebas } from "./sim.mjs";
import { readFile, readdir } from "node:fs/promises";

let lulus = 0, gagal = 0;
const kegagalan = [];

async function uji(nama, jalankan) {
  try { await jalankan(); lulus++; console.log("  ✓ " + nama); }
  catch (e) { gagal++; kegagalan.push(nama + " → " + e.message); console.log("  ✗ " + nama + "\n      " + e.message); }
}
function harus(syarat, pesan) { if (!syarat) throw new Error(pesan); }
function sama(a, b, pesan) {
  if (a !== b) throw new Error((pesan || "nilai beda") + " — dapat " + JSON.stringify(a) + ", harusnya " + JSON.stringify(b));
}
function judul(t) { console.log("\n" + t); }

const FOTO = "data:image/jpeg;base64," + Buffer.from("x".repeat(400)).toString("base64");

function isiDraf() {
  return {
    tema: "bait", momen: "birthday",
    email: "pembeli@contoh.id", whatsapp: "6289512385393",
    isi: {
      penerima: "Amira", pengirim: "Adriel", ucapan: "selamat",
      surat: ["Selamat ulang tahun.", "Semoga sehat selalu.", "Sampai jumpa."],
      tanggalLahir: "2001-05-14", sembunyikanUmur: false,
      rahasia: "Aku menunggu di halaman terakhir.",
      telegram: ["Semoga sehat.", "Semoga lancar.", "Semoga senang."]
    },
    foto: fotoPenuh(4)
  };
}

function fotoPenuh(n) { return Array.from({ length: n }, (_, i) => ({ data: FOTO, mime: "image/jpeg", caption: i ? "" : "foto pertama" })); }

/* Isian tambahan per tema (Standar Tema v1), dibaca langsung dari API */
const TAMBAHAN_UJI = Object.fromEntries([...(await readFile("./functions/api/[[jalur]].js", "utf8"))
  .match(/const TAMBAHAN = \{([\s\S]*?)\n\};/)[1].matchAll(/"([\w-]+)": \{ kunci: "(\w+)", n: (\d+), batas: (\d+)/g)]
  .map(m => [m[1], { kunci: m[2], n: +m[3], batas: +m[4] }]));
function isiDrafTema(tema) {
  const d = isiDraf();
  d.tema = tema;
  const JUMLAH_FOTO = { "edisi-kamu": 4, "episode-kita": 4, "komputer-lama": 4, "rekap-umurmu": 4, "buku-kita": 4, "gembok": 4, "toko-bunga": 4, "kalender-kita": 4, "kapsul-waktu": 4, "balon-huruf": 4, "mesin-capit": 4, "bangku-belakang": 4, "sampai-ketemu": 4, "selamanya": 4, "lukis": 4, "seserahan": 4, "kunci-cadangan": 4, "pesawat": 4, "jemuran": 4, "bekal": 4, "cangkir": 4, "tanaman": 4, "titipan": 4, "bubur": 4, "pengumuman": 4, "tumpeng": 4, "payung": 4, "meja-dua": 4, "prosesi": 4, "studio": 4, "persembahan": 4, "radio": 4, "sulam": 4, "confess-kunang": 4, "pasar-malam": 4, "zona-waktu": 4, "bait": 4, "rumah-contoh": 4, "rekonstruksi": 4, "lewat-duluan": 4, "kasus-pengirim": 4, "kado-riang": 5, "langit-harapan": 4, "getwell-365": 4, "kotak-musik": 4, "garis-finis": 4, "stasiun-terakhir": 4, "rumah-menyala": 4, "hitung-mundur": 4, "pabrik-cokelat": 4, "malam-takbiran": 4, "herbarium": 4, "celengan": 4, "koper": 4, "pemutaran-perdana": 5, "kapal-botol": 4, "loker-terakhir": 4 };
  d.foto = fotoPenuh(JUMLAH_FOTO[tema] || 3);
  if (tema === "kado-riang") {
    delete d.isi.rahasia;
    d.isi.kupon = ["Kupon satu", "Kupon dua", "Kupon tiga"];
  } else if (tema === "langit-harapan") {
    delete d.isi.rahasia;
    d.isi.kuis = [
      { tanya: "Soal satu?", pilihan: ["A", "B", "C"], benar: 0 },
      { tanya: "Soal dua?", pilihan: ["A", "B", "C"], benar: 1 },
      { tanya: "Soal tiga?", pilihan: ["A", "B", "C"], benar: 2 }
    ];
    d.isi.harapan = ["Harapan satu.", "Harapan dua.", "Harapan tiga."];
  } else if (tema === "kapal-botol" || tema === "kalender-kita" || tema === "buku-kita" || tema === "mesin-capit") {
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    d.isi.jenisHariJadi = "pacaran";
    d.isi.tanggalMulai = "2021-10-24";
    d.isi.sembunyikanTahun = false;
    d.isi.rahasia = "Destinasi berikutnya, kamu yang pilih.";
  } else if (tema === "celengan" || tema === "koper" || tema === "radio" || tema === "sulam" || tema === "sampai-ketemu") {
    d.momen = "ldr";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.kotaPengirim = "jakarta";
    d.isi.kotaPenerima = "tokyo";
    if (tema === "celengan") d.isi.rencana = ["Rencana satu.", "Rencana dua.", "Rencana tiga."];
    else d.isi.barang = ["Barang satu.", "Barang dua.", "Barang tiga."];
  } else if (tema === "zona-waktu") {
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.kotaPengirim = "tokyo";
    d.isi.kotaPenerima = "jakarta";
    d.isi.rutinitas = [{ jam: "07:30", kegiatan: "berangkat kerja" }, { jam: "12:15", kegiatan: "makan siang" }, { jam: "22:30", kegiatan: "siap tidur" }];
    d.isi.oleh = ["Gantungan kunci", "Teh", "Peluk"];
    d.isi.tanggalKetemu = "";
    d.isi.penutup = "";
  } else if (tema === "loker-terakhir" || tema === "edisi-kamu" || tema === "prosesi" || tema === "studio" || tema === "persembahan") {
    d.momen = "graduation";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    d.isi.jenjang = "s1";
    d.isi.tanggalWisuda = "2026-10-24";
    d.isi.sembunyikanTahun = false;
    d.isi.rahasia = "Toga ini aku simpan fotonya, buat pigura nanti.";
  } else if (tema === "confess-kunang" || tema === "bangku-belakang" || tema === "komputer-lama") {
    d.momen = "confess";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    d.isi.rahasia = "Aku cuma butuh satu kesempatan buat bilang ini langsung.";
    d.isi.kunang = ["Caramu bilang bentar ya", "Satu gorengan yang disisain", "Ketawamu di ujung lorong"];
    d.isi.sejak = "kamu minjemin payung di halte";
  } else if (tema === "getwell-365" || tema === "titipan" || tema === "bubur") {
    d.momen = "getwell";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    d.isi.tanggalSakit = "2026-10-21";
    d.isi.sembunyikanHari = false;
    d.isi.dosis = [
      { teks: "Inget, kamu nggak sendirian.", aturan: "3x sehari setelah makan" },
      { teks: "Nggak usah balas chat siapa-siapa dulu.", aturan: "1x sehari" },
      { teks: "Kalau masih lemes, kabarin.", aturan: "bila perlu" }
    ];
    d.isi.enakan = ["Teh anget", "Lampu diredupin", "Suara hujan"];
    d.isi.airPesan = "minum dulu, pelan-pelan.";
    d.isi.rahasia = "Udah tidur? Aku di sini kalau butuh apa-apa.";
  } else if (tema === "pasar-malam" || tema === "payung" || tema === "meja-dua") {
    d.momen = "askout";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.tanggalAjak = "2026-11-07";
    d.isi.jamAjak = "19:00";
    d.isi.titikTemu = "Depan kosan kamu";
    d.isi.kegiatan = ["mie malam-malam", "nonton", "muter nggak jelas", "ngopi"];
    d.isi.alasan = ["Alasan satu.", "Alasan dua.", "Alasan tiga."];
    d.isi.catatanTunda = "Nggak apa-apa. Aku nunggu sampai kamu siap.";
  } else if (tema === "lewat-duluan" || tema === "selamanya" || tema === "episode-kita" || tema === "jemuran" || tema === "bekal") {
    d.momen = "lovenote";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.kebiasaan = "Tiap pagi aku masih nyiapin dua mug.";
    d.isi.kangen = ["Hal satu.", "Hal dua.", "Hal tiga."];
    d.isi.barang = ["Susu stroberi", "Roti sobek", "Keripik"];
    d.isi.penutup = "Besok aku lewat sini duluan lagi.";
  } else if (tema === "rumah-contoh" || tema === "lukis" || tema === "seserahan") {
    d.momen = "proposal";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.janji = ["Janji teras.", "Janji tamu.", "Janji dapur.", "Janji halaman."];
    d.isi.penutup = "";
  } else if (tema === "kotak-musik" || tema === "cangkir" || tema === "tanaman" || tema === "garis-finis" || tema === "stasiun-terakhir" || tema === "rumah-menyala" || tema === "hitung-mundur" || tema === "pabrik-cokelat" || tema === "toko-bunga" || tema === "gembok" || tema === "malam-takbiran" || tema === "herbarium") {
    d.momen = tema === "kotak-musik" ? "apology" : tema === "garis-finis" ? "congrats" : (tema === "rumah-menyala" || tema === "hitung-mundur" || tema === "pabrik-cokelat" || tema === "toko-bunga" || tema === "gembok" || tema === "malam-takbiran" || tema === "herbarium") ? "spesial" : "parting";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    if (tema === "kotak-musik") d.isi.sadar = ["Sadar satu.", "Sadar dua.", "Sadar tiga."];
    if (tema === "garis-finis") { d.isi.pencapaian = "Lulus sidang"; d.isi.sorakan = ["Sorak satu", "Sorak dua", "Sorak tiga"]; }
    if (tema === "pabrik-cokelat") d.isi.alasan = ["Alasan satu.", "Alasan dua.", "Alasan tiga."];
    if (tema === "herbarium") d.isi.kagum = ["Kagum satu.", "Kagum dua.", "Kagum tiga."];
    if (tema === "malam-takbiran") { d.isi.ucapan = "minal"; d.isi.maaf = ["Maaf satu.", "Maaf dua.", "Maaf tiga."]; }
    if (tema === "hitung-mundur") d.isi.janji = ["Janji satu.", "Janji dua.", "Janji tiga."];
    if (tema === "rumah-menyala") { d.isi.ucapan = "merry"; d.isi.harapan = ["Harap satu.", "Harap dua.", "Harap tiga.", "Harap empat."]; }
    if (tema === "stasiun-terakhir") { d.isi.stasiun = [{ nama: "Kafe", kenangan: "Satu." }, { nama: "Pantai", kenangan: "Dua." }, { nama: "Stasiun", kenangan: "Tiga." }]; d.isi.penutup = ""; }
  } else if (tema === "kasus-pengirim") {
    d.momen = "confess";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.karakter = "perempuan";
    d.isi.catatan = "Kamu selalu pilih kursi menghadap jendela.";
    d.isi.pesanan = "es kopi susu";
    d.isi.tahu = "Kamu nyobek bungkus gula tapi nggak dipakai.";
    d.isi.penutup = "";
  } else if (tema === "pemutaran-perdana") {
    d.momen = "anniversary";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.jenisHariJadi = "pacaran";
    d.isi.tanggalMulai = "2021-03-14";
    d.isi.sembunyikanTahun = false;
    d.isi.judulFilm = "Dua Kopi, Satu Meja";
    d.isi.lokasi = ["Kedai kopi", "Pantai", "Teras"];
  } else if (tema === "rekonstruksi") {
    d.momen = "anniversary";
    delete d.isi.ucapan;
    delete d.isi.tanggalLahir;
    delete d.isi.sembunyikanUmur;
    delete d.isi.rahasia;
    d.isi.jenisHariJadi = "pacaran";
    d.isi.tanggalMulai = "2021-03-14";
    d.isi.sembunyikanTahun = false;
    d.isi.karakterPenerima = "perempuan";
    d.isi.karakterPengirim = "laki";
    d.isi.kejadian = [
      { tempat: "Toko buku", jam: "10:15", cerita: "Satu." },
      { tempat: "Kedai mi", jam: "12:40", cerita: "Dua." },
      { tempat: "Halte", jam: "16:05", cerita: "Tiga." },
      { tempat: "Taman", jam: "19:30", cerita: "Empat." }
    ];
    d.isi.penutup = "";
  }
  const tb = TAMBAHAN_UJI[tema];
  if (tb) d.isi[tb.kunci] = Array.from({ length: tb.n }, (_, i) => "Tambahan " + (i + 1) + ".");
  return d;
}

async function buatPesanan(L) {
  const r = await L.panggil("/api/draf", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(isiDraf())
  });
  const j = await r.json();
  harus(j.ok, "draf gagal dibuat: " + JSON.stringify(j));
  const rb = await L.panggil("/api/bayar", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: j.kode })
  });
  const jb = await rb.json();
  harus(jb.ok, "bayar gagal: " + JSON.stringify(jb));
  return { kode: j.kode, token: j.token, faktur: jb.order_id, url: jb.url };
}

function notifSukses(faktur, jumlah = 15000) {
  return {
    order: { invoice_number: faktur, amount: jumlah },
    transaction: { status: "SUCCESS", date: new Date().toISOString() },
    service: { id: "CHECKOUT" }, channel: { id: "QRIS" }
  };
}

/* ═══════════ a · tanda tangan permintaan keluar ═══════════ */
judul("a · Tanda tangan permintaan ke DOKU");

await uji("susunan komponen sama persis dengan contoh di dokumentasi DOKU", () => {
  const dapat = rangkaiBebas(
    "MCH-0001-10791114622547", "cc682442-6c22-493e-8121-b9ef6b3fa728",
    "2020-08-11T08:45:42Z", "/doku-virtual-account/v2/payment-code",
    "5WIYK2TJg6iiZ0d5v4IXSR0EkYEkYOezJIma3Ufli5s=");
  const harusnya = "Client-Id:MCH-0001-10791114622547\n"
    + "Request-Id:cc682442-6c22-493e-8121-b9ef6b3fa728\n"
    + "Request-Timestamp:2020-08-11T08:45:42Z\n"
    + "Request-Target:/doku-virtual-account/v2/payment-code\n"
    + "Digest:5WIYK2TJg6iiZ0d5v4IXSR0EkYEkYOezJIma3Ufli5s=";
  sama(dapat, harusnya, "rangkaian komponen");
  harus(!dapat.endsWith("\n"), "tidak boleh ada newline di akhir");
});

await uji("tanda tangan kode kita lolos pemeriksaan pustaka lain (node:crypto)", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L);
  const p = L.catatan.panggilan.find(x => x.jalur === "/checkout/v1/payment");
  harus(p, "tidak ada panggilan ke /checkout/v1/payment");
  harus(p.tandaSah, "tanda tangan ditolak pemeriksa bebas");
});

await uji("Request-Id selalu baru tiap panggilan", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L); await buatPesanan(L);
  const id = L.catatan.panggilan.map(x => x.requestId);
  sama(new Set(id).size, id.length, "Request-Id terulang");
});

await uji("Request-Timestamp berformat ISO8601 UTC tanpa milidetik", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L);
  const s = L.catatan.panggilan[0].stempel;
  harus(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s), "format stempel salah: " + s);
});

await uji("metode pembayaran dikunci ke QRIS saja", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L);
  const p = L.catatan.panggilan.find(x => x.jalur === "/checkout/v1/payment");
  sama(JSON.stringify(p.badan.payment.payment_method_types), '["QRIS"]', "daftar metode");
});

await uji("B1: biaya ditanggung Foreverse: DOKU menagih tepat Rp15.000, tanpa baris biaya", async () => {
  const L = await buatLingkungan();
  const i = await (await L.panggil("/api/info")).json();
  sama(i.biaya, 0, "biaya di info");
  sama(i.metode[0].biaya, 0, "biaya QRIS");
  await buatPesanan(L);
  const p = L.catatan.panggilan.find(x => x.jalur === "/checkout/v1/payment");
  sama(p.badan.order.amount, 15000, "jumlah");
  sama(p.badan.order.line_items.length, 1, "jumlah rincian");
  sama(p.badan.order.line_items[0].price, 15000, "harga surat di rincian");
});

await uji("DOKU_MODE=sandbox memakai host sandbox", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L);
  sama(L.catatan.sandbox, true, "host sandbox");
});

await uji("DOKU_MODE kosong tetap dianggap Sandbox, bukan Production", async () => {
  const L = await buatLingkungan({ DOKU_MODE: "" });
  await buatPesanan(L);
  sama(L.catatan.sandbox, true, "mode kosong harus jatuh ke sandbox");
});

await uji("DOKU_MODE=production memakai host sungguhan", async () => {
  const L = await buatLingkungan({ DOKU_MODE: "production" });
  await buatPesanan(L);
  sama(L.catatan.sandbox, false, "host production");
});

/* ═══════════ b · webhook sah ═══════════ */
judul("b · Notifikasi sah");

await uji("notifikasi SUCCESS membuat pesanan lunas", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.notifikasi(notifSukses(p.faktur));
  sama(r.status, 200, "status balasan");
  await L.tunggu();
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  sama(s.status, "lunas", "status pesanan");
});

await uji("balasan webhook 2xx dan tidak memuat Secret Key", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.notifikasi(notifSukses(p.faktur));
  const t = await r.text();
  harus(r.status >= 200 && r.status < 300, "harus 2xx, dapat " + r.status);
  harus(!t.includes(KUNCI.DOKU_SECRET_KEY), "Secret Key bocor ke respons");
});

await uji("surat baru bisa dibuka setelah lunas", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  sama((await L.panggil("/api/surat?kode=" + p.kode)).status, 404, "sebelum lunas harus 404");
  await L.notifikasi(notifSukses(p.faktur));
  await L.tunggu();
  const r = await L.panggil("/api/surat?kode=" + p.kode);
  sama(r.status, 200, "setelah lunas harus 200");
  const j = await r.json();
  sama(j.isi.penerima, "Amira", "isi surat");
});

/* ═══════════ c · tanda tangan salah ═══════════ */
judul("c · Notifikasi palsu ditolak");

await uji("tanda tangan rusak ditolak 403", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.notifikasi(notifSukses(p.faktur), { rusak: true });
  sama(r.status, 403, "status");
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(s.status !== "lunas", "pesanan tidak boleh jadi lunas");
});

await uji("tanda tangan dari Secret Key lain ditolak", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.notifikasi(notifSukses(p.faktur), { rahasia: "kunci-penyerang" });
  sama(r.status, 403, "status");
});

await uji("Client-Id asing ditolak", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.notifikasi(notifSukses(p.faktur), { clientId: "MCH-PENYERANG" });
  sama(r.status, 403, "status");
});

await uji("badan diubah setelah ditandatangani ditolak (Digest tidak cocok)", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const isi = notifSukses(p.faktur);
  const badan = JSON.stringify(isi);
  const requestId = "notif-ubah";
  const stempel = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const tanda = tandaBebas(KUNCI.DOKU_SECRET_KEY, rangkaiBebas(
    KUNCI.DOKU_CLIENT_ID, requestId, stempel, "/api/notifikasi-doku", digestBebas(badan)));
  const diubah = JSON.stringify({ ...isi, order: { ...isi.order, amount: 1 } });
  const r = await L.panggil("/api/notifikasi-doku", {
    method: "POST",
    headers: { "content-type": "application/json", "Client-Id": KUNCI.DOKU_CLIENT_ID,
               "Request-Id": requestId, "Request-Timestamp": stempel, "Signature": tanda },
    body: diubah
  });
  sama(r.status, 403, "status");
});

/* ═══════════ d · notifikasi dobel ═══════════ */
judul("d · Notifikasi dobel (idempotensi)");

await uji("tiga notifikasi sama hanya mengirim satu email", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  sama(L.catatan.email.length, 1, "jumlah email terkirim");
});

await uji("notifikasi dobel tidak menggeser batas edit", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const a = await (await L.panggil("/api/draf?token=" + p.token)).json();
  await new Promise(r => setTimeout(r, 15));
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const b = await (await L.panggil("/api/draf?token=" + p.token)).json();
  sama(a.batas_edit, b.batas_edit, "batas edit");
});

/* ═══════════ e · stempel basi ═══════════ */
judul("e · Stempel waktu");

await uji("stempel 30 jam yang lalu ditolak", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const basi = new Date(Date.now() - 30 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  sama((await L.notifikasi(notifSukses(p.faktur), { stempel: basi })).status, 403, "status");
});

await uji("stempel 11 jam yang lalu DITERIMA (DOKU mencoba ulang sampai 12 jam)", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const telat = new Date(Date.now() - 11 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  sama((await L.notifikasi(notifSukses(p.faktur), { stempel: telat })).status, 200, "status");
  await L.tunggu();
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  sama(s.status, "lunas", "percobaan ulang yang sah harus tetap diproses");
});

await uji("stempel jauh di masa depan ditolak", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const depan = new Date(Date.now() + 40 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  sama((await L.notifikasi(notifSukses(p.faktur), { stempel: depan })).status, 403, "status");
});

/* ═══════════ f · status bukan SUCCESS ═══════════ */
judul("f · Status selain SUCCESS");

for (const st of ["FAILED", "PENDING", "EXPIRED"]) {
  await uji(st + " diabaikan, pesanan tidak berubah jadi lunas", async () => {
    const L = await buatLingkungan();
    const p = await buatPesanan(L);
    const isi = notifSukses(p.faktur); isi.transaction.status = st;
    const r = await L.notifikasi(isi);
    harus(r.status >= 200 && r.status < 300, "harus dibalas 2xx supaya DOKU berhenti mencoba");
    await L.tunggu();
    const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
    harus(s.status !== "lunas", "tidak boleh lunas");
    sama(L.catatan.email.length, 0, "tidak boleh ada email");
  });
}

/* ═══════════ g · jumlah tidak cocok ═══════════ */
judul("g · Jumlah pembayaran");

await uji("jumlah kurang dari harga ditolak", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  sama((await L.notifikasi(notifSukses(p.faktur, 1000))).status, 403, "status");
  await L.tunggu();
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(s.status !== "lunas", "tidak boleh lunas");
  sama(L.catatan.email.filter(e => e.to[0] === "pembeli@contoh.id").length, 0, "tidak boleh ada email ke pembeli");
  sama(L.catatan.email.filter(e => /kegagalan/.test(e.subject)).length, 1, "pemilik harus dikabari sekali");
});

await uji("faktur yang tidak dikenal dibalas 2xx tanpa efek", async () => {
  const L = await buatLingkungan();
  await buatPesanan(L);
  const r = await L.notifikasi(notifSukses("FV-tidak-ada"));
  harus(r.status >= 200 && r.status < 300, "harus 2xx, dapat " + r.status);
  sama(L.catatan.email.length, 0, "tidak boleh ada email");
});

/* ═══════════ cek status sebagai cadangan ═══════════ */
judul("Cek status (cadangan kalau notifikasi tidak sampai)");

await uji("tanpa notifikasi, cek status menemukan SUCCESS dan melunasi", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  L.catatan.status[p.faktur] = "SUCCESS";
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  sama(s.status, "lunas", "status");
  await L.tunggu();
  sama(L.catatan.email.length, 1, "email terkirim sekali");
});

await uji("cek status menolak jumlah yang tidak cocok", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  L.catatan.status[p.faktur] = "SUCCESS";
  L.catatan.jumlah[p.faktur] = 500;
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(s.status !== "lunas", "tidak boleh lunas");
});

await uji("cek status PENDING tidak melunasi", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(s.status !== "lunas", "tidak boleh lunas");
});

await uji("status surat tidak membocorkan token edit", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const t = await (await L.panggil("/api/status?kode=" + p.kode)).text();
  harus(!t.includes(p.token), "token edit bocor di /api/status");
});

/* ═══════════ h · alur pesan.html ═══════════ */
judul("h · Alur pembeli dari ujung ke ujung");

await uji("draf → bayar → notifikasi → surat aktif", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  harus(p.url.startsWith("https://"), "url pembayaran harus https, dapat " + p.url);
  harus(p.faktur.startsWith("FV-"), "nomor faktur harus berawalan FV-");
  harus(p.faktur.length <= 64, "nomor faktur melebihi 64 karakter");
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  sama((await L.panggil("/api/surat?kode=" + p.kode)).status, 200, "surat aktif");
  sama(L.catatan.email.length, 1, "email terkirim");
});

await uji("pesan.html mengalihkan ke url DOKU, bukan membuka Snap", async () => {
  const t = await readFile("./pesan.html", "utf8");
  harus(t.includes("location.href = bayar.url"), "pengalihan ke bayar.url tidak ditemukan");
  harus(!/snap/i.test(t), "masih ada sisa Snap di pesan.html");
});

await uji("pembeli yang menutup tab bisa melanjutkan dari draf yang sama", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const sebelum = L.catatan.panggilan.length;
  const r = await L.panggil("/api/bayar", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: p.kode })
  });
  const j = await r.json();
  harus(j.ok && j.url, "pembayaran kedua gagal dibuka");
  harus(L.catatan.panggilan.length > sebelum, "tidak ada panggilan baru ke DOKU");
  const t = await readFile("./selesai.html", "utf8");
  harus(t.includes("tblLanjut"), "tombol lanjutkan pembayaran tidak ada di selesai.html");
});

await uji("pesanan yang sudah lunas tidak membuat tagihan baru", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const r = await L.panggil("/api/bayar", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: p.kode })
  });
  const j = await r.json();
  sama(j.sudah, true, "harus menjawab sudah lunas");
  sama(L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").length, 1, "jumlah tagihan");
});

/* ═══════════ i · dasbor Developer Control ═══════════ */
judul("i · Dasbor Developer Control");

async function dev(L, isi) {
  const r = await L.panggil("/api/developer", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sandi: KUNCI.ADMIN_PASSWORD, ...isi })
  });
  return { status: r.status, j: await r.json() };
}

await uji("panel Sistem melaporkan DOKU, bukan Midtrans", async () => {
  const L = await buatLingkungan();
  const { j } = await dev(L, { aksi: "periksa" });
  harus(j.ok, "periksa gagal");
  sama(j.doku, true, "sambungan DOKU");
  harus(!("midtrans" in j), "masih ada field midtrans");
  sama(j.metode, "QRIS", "daftar metode");
  sama(j.harga, 15000, "harga");
  sama(j.sandbox, true, "mode sandbox");
  sama(j.mode_tegas, true, "DOKU_MODE tegas");
});

await uji("DOKU_MODE kosong dilaporkan sebagai belum tegas", async () => {
  const L = await buatLingkungan({ DOKU_MODE: "" });
  const { j } = await dev(L, { aksi: "periksa" });
  sama(j.mode_tegas, false, "mode_tegas");
  harus(j.mode.includes("DOKU_MODE"), "pesan mode harus menyebut DOKU_MODE");
});

await uji("kunci DOKU belum dipasang terbaca di panel", async () => {
  const L = await buatLingkungan({ DOKU_CLIENT_ID: "", DOKU_SECRET_KEY: "" });
  const { j } = await dev(L, { aksi: "periksa" });
  sama(j.doku, false, "doku");
});

await uji("periksa tidak pernah membocorkan Secret Key", async () => {
  const L = await buatLingkungan();
  const r = await L.panggil("/api/developer", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sandi: KUNCI.ADMIN_PASSWORD, aksi: "periksa" })
  });
  const t = await r.text();
  harus(!t.includes(KUNCI.DOKU_SECRET_KEY), "Secret Key bocor");
  harus(!t.includes("SK-SIMULASI"), "potongan Secret Key bocor");
});

await uji("daftar pesanan tampil dengan status yang benar", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const { j } = await dev(L, { aksi: "daftar" });
  sama(j.lunas, 1, "jumlah lunas");
  sama(j.pendapatan, 15000, "pendapatan");
  const baris = j.baris.find(b => b.kode === p.kode);
  sama(baris.status, "lunas", "status baris");
  sama(baris.penerima, "Amira", "penerima");
  harus(!("isi" in baris), "isi mentah tidak boleh ikut");
});

await uji("minat per tema: dibuka, mulai isi, terbayar terhitung di dasbor", async () => {
  const L = await buatLingkungan();
  const catat = b => L.panggil("/api/catat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
  for (let i = 0; i < 3; i++) sama((await catat({ tema: "pasar-malam", jenis: "demo" })).status, 200, "catat demo");
  await catat({ tema: "pasar-malam", jenis: "form" });
  sama((await catat({ tema: "tidak-ada", jenis: "demo" })).status, 400, "tema asing ditolak");
  sama((await catat({ tema: "bait", jenis: "klik" })).status, 400, "jenis asing ditolak");
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const { j } = await dev(L, { aksi: "daftar" });
  sama(j.minat["pasar-malam"].demo, 3, "dibuka");
  sama(j.minat["pasar-malam"].form, 1, "mulai isi");
  sama(j.minat["bait"].lunas, 1, "terbayar");
  sama(Object.keys(j.minat).length, 57, "semua tema terdaftar");
});

await uji("rumah-contoh · pesanan lengkap diterima, momen proposal, empat janji tersimpan", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("rumah-contoh"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "rumah-contoh", "tema"); sama(b.momen, "proposal", "momen");
  const i = JSON.parse(b.isi);
  sama(i.janji[3], "Janji halaman.", "janji 4"); harus(!("tanggalLahir" in i), "isian birthday tidak boleh nyangkut");
});

await uji("rumah-contoh · janji kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("rumah-contoh"); d.isi.janji[1] = "";
  const r = await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) });
  sama(r.status, 400, "status");
});

await uji("password salah ditolak", async () => {
  const L = await buatLingkungan();
  const r = await L.panggil("/api/developer", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sandi: "salah", aksi: "periksa" })
  });
  sama(r.status, 401, "status");
});

await uji("aksi nonaktifkan surat berfungsi", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await dev(L, { aksi: "aktif", kode: p.kode, nilai: false });
  sama((await L.panggil("/api/surat?kode=" + p.kode)).status, 410, "surat harus 410");
});

await uji("kirim ulang email dari panel berfungsi", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await dev(L, { aksi: "email", kode: p.kode });
  sama(L.catatan.email.length, 2, "email kedua dikirim atas permintaan");
});

/* ═══════════ bersih dari Midtrans ═══════════ */
judul("Sisa jejak Midtrans");

for (const berkas of ["functions/api/[[jalur]].js", "pesan.html", "selesai.html",
                      "developer.html", "syarat-ketentuan.html", "kebijakan-privasi.html"]) {
  await uji(berkas + " tidak menyebut Midtrans lagi", async () => {
    const t = await readFile("./" + berkas, "utf8");
    harus(!/midtrans/i.test(t), "masih ada kata Midtrans");
  });
}


/* ═══════════ skrip di dalam halaman ═══════════
   Unduhan browser Playwright diblokir di lingkungan ini, jadi halaman
   tidak bisa dijalankan sungguhan. Yang diperiksa di sini: skrip di
   dalam halaman masih bisa diurai, dan tidak ada sisa pemanggilan ke
   fungsi yang sudah dibuang. Uji di browser sungguhan tetap wajib
   dilakukan manual di langkah 4 panduan cutover.                    */
judul("Skrip di dalam halaman");

async function skripHalaman(berkas) {
  const t = await readFile("./" + berkas, "utf8");
  const potong = [...t.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  harus(potong.length, "tidak ada skrip di " + berkas);
  return potong;
}

for (const berkas of ["pesan.html", "selesai.html", "developer.html", "surat.html",
                      "kado-riang.html", "langit-harapan.html", "kapal-botol.html",
                      "kapal-botol-demo.html", "zona-waktu.html", "zona-waktu-demo.html",
                      "loker-terakhir.html", "loker-terakhir-demo.html", "gembok.html", "gembok-demo.html", "toko-bunga.html", "toko-bunga-demo.html", "kalender-kita.html", "kalender-kita-demo.html", "buku-kita.html", "buku-kita-demo.html", "kapsul-waktu.html", "kapsul-waktu-demo.html", "balon-huruf.html", "balon-huruf-demo.html", "rekap-umurmu.html", "rekap-umurmu-demo.html", "mesin-capit.html", "mesin-capit-demo.html", "bangku-belakang.html", "bangku-belakang-demo.html", "komputer-lama.html", "komputer-lama-demo.html", "sampai-ketemu.html", "sampai-ketemu-demo.html", "selamanya.html", "selamanya-demo.html", "episode-kita.html", "episode-kita-demo.html", "lukis.html", "lukis-demo.html", "seserahan.html", "seserahan-demo.html", "kunci-cadangan.html", "kunci-cadangan-demo.html", "pesawat.html", "pesawat-demo.html", "jemuran.html", "jemuran-demo.html", "bekal.html", "bekal-demo.html", "cangkir.html", "cangkir-demo.html", "tanaman.html", "tanaman-demo.html", "titipan.html", "titipan-demo.html", "bubur.html", "bubur-demo.html", "pengumuman.html", "pengumuman-demo.html", "tumpeng.html", "tumpeng-demo.html", "payung.html", "payung-demo.html", "meja-dua.html", "meja-dua-demo.html", "prosesi.html", "prosesi-demo.html", "edisi-kamu.html", "edisi-kamu-demo.html", "studio.html", "studio-demo.html", "persembahan.html", "persembahan-demo.html",
                      "confess-kunang.html", "confess-kunang-demo.html",
                      "getwell-365.html", "getwell-365-demo.html",
                      "pasar-malam.html", "pasar-malam-demo.html",
                      "lewat-duluan.html", "lewat-duluan-demo.html",
                      "kasus-pengirim.html", "kasus-pengirim-demo.html",
                      "rekonstruksi.html", "rekonstruksi-demo.html",
                      "rumah-contoh.html", "rumah-contoh-demo.html",
                      "kotak-musik.html", "kotak-musik-demo.html", "garis-finis.html", "garis-finis-demo.html",
                      "stasiun-terakhir.html", "stasiun-terakhir-demo.html", "bait-demo.html",
                      "rumah-menyala.html", "rumah-menyala-demo.html", "hitung-mundur.html", "hitung-mundur-demo.html", "pabrik-cokelat.html", "pabrik-cokelat-demo.html", "malam-takbiran.html", "malam-takbiran-demo.html", "herbarium.html", "herbarium-demo.html", "celengan.html", "celengan-demo.html", "koper.html", "radio.html", "sulam.html", "koper-demo.html", "radio.html", "radio-demo.html", "sulam.html", "sulam-demo.html", "pemutaran-perdana.html", "pemutaran-perdana-demo.html",
                      "index.html"]) {
  await uji(berkas + " · skrip di dalamnya masih bisa diurai", async () => {
    const { execFileSync } = await import("node:child_process");
    const { writeFileSync, rmSync } = await import("node:fs");
    const potong = await skripHalaman(berkas);
    potong.forEach((kode, i) => {
      const sementara = "/tmp/fv-periksa-" + i + ".js";
      writeFileSync(sementara, kode);
      try { execFileSync(process.execPath, ["--check", sementara], { stdio: "pipe" }); }
      catch (e) { throw new Error("skrip ke-" + (i + 1) + " rusak: " + String(e.stderr).slice(0, 200)); }
      finally { rmSync(sementara, { force: true }); }
    });
  });
}

/* Penjaga untuk tiga bug formulir yang lolos sampai live (29-10-2026):
   (1) penghitung karakter yang melempar galat di kolom tanpa tempat angka
       mematikan seluruh formulir Langit Harapan saat dibuka;
   (2)(3) tautan edit LDR & Get Well tidak mengisi ulang isian dasarnya,
       dan 36,5 tidak mengisi ulang isian khasnya, sehingga pembeli tidak
       bisa menyimpan perubahan. */
await uji("pesan.html · penghitung karakter tidak boleh melempar galat di kolom tanpa tempat angka", async () => {
  const t = await readFile("./pesan.html", "utf8");
  const fn = t.slice(t.indexOf("function pasangHitung"), t.indexOf("function pasangHitung") + 700);
  harus(/if\(!tampil\) return;/.test(fn), "pasangHitung harus berhenti diam-diam kalau .angka tidak ada");
});

await uji("pesan.html · mode edit mengisi ulang isian dasar SETIAP momen yang punya isian dasar", async () => {
  const t = await readFile("./pesan.html", "utf8");
  const edit = t.slice(t.indexOf("siapkanTema(h.j.tema"), t.indexOf("var lagu = i.lagu"));
  const momen = [...new Set([...t.matchAll(/momen:"([a-z]+)"/g)].map(m => m[1]))];
  const tanpaIsianDasar = ["birthday", "confess", "lovenote", "proposal", "apology", "congrats", "parting", "spesial"];   // birthday = cabang bawaan
  for (const m of momen) {
    if (tanpaIsianDasar.includes(m)) continue;
    harus(edit.includes('MOMEN_GRUP === "' + m + '"'), "momen " + m + " tidak punya cabang isi-ulang di mode edit");
  }
});

await uji("pesan.html · mode edit mengisi ulang isian khas setiap tema yang punya isian khas sendiri", async () => {
  const t = await readFile("./pesan.html", "utf8");
  const edit = t.slice(t.indexOf("siapkanTema(h.j.tema"), t.indexOf("var lagu = i.lagu"));
  const khusus = t.slice(t.indexOf("function isiKhusus"), t.indexOf("function fotoRange"));
  const tema = [...khusus.matchAll(/TEMA === "([a-z0-9-]+)"/g)].map(m => m[1]);
  harus(tema.length >= 7, "daftar tema di isiKhusus() tidak terbaca (" + tema.length + ")");
  for (const x of tema) harus(edit.includes('TEMA === "' + x + '"'), "tema " + x + " tidak punya cabang isi-ulang di mode edit");
});

await uji("pesan.html · simpan otomatis: hanya pesanan baru, dibersihkan saat lunas, tercantum di Kebijakan Privasi", async () => {
  const t = await readFile("./pesan.html", "utf8"), s = await readFile("./selesai.html", "utf8"), k = await readFile("./kebijakan-privasi.html", "utf8");
  harus(/if\(!MODE_EDIT\) SIMPAN\.mulai\(\);/.test(t), "simpan otomatis harus mati di mode edit");
  harus(t.includes('indexedDB.open("fv-formulir"') && s.includes('indexedDB.deleteDatabase("fv-formulir")'), "nama basis data formulir harus sama di pesan & selesai");
  harus(/JAM = 24/.test(t), "masa simpan 24 jam");
  harus(k.includes("Isian formulir yang belum dikirim"), "kebijakan privasi menyebut simpanan di perangkat");
});

await uji("semua mesin & demo tema memuat tombol balasan contoh, dan demo tidak tertinggal dari mesinnya", async () => {
  const { readdir } = await import("node:fs/promises");
  const berkas = (await readdir(".")).filter(f => f.endsWith(".html"));
  let n = 0;
  for (const f of berkas) {
    const t = await readFile("./" + f, "utf8");
    if (!t.includes('id="foreverse-data"') && f !== "surat.html") continue;
    n++;
    harus(t.indexOf("/balas-contoh.js") > t.indexOf("/tema-dasar.js") && t.indexOf("/balas-contoh.js") < t.indexOf("</head>"), f + ": balas-contoh.js harus di <head> sesudah tema-dasar.js");
    harus(t.includes("fvBalas"), f + ": penutupnya tidak memakai fvBalas");
  }
  harus(n >= 52, "jumlah berkas tema terlalu sedikit (" + n + ")");
  const c = await readFile("./balas-contoh.js", "utf8");
  harus(/if\(window\.fvBalas \|\| \/\^\\\/s\\\/\/\.test\(location\.pathname\)\) return;/.test(c), "balas-contoh tidak boleh aktif di surat sungguhan");
});

await uji("WhatsApp di semua demo tersambung ke nomor Foreverse", async () => {
  const { readdir } = await import("node:fs/promises");
  const wa = (await readFile("./bantuan.js", "utf8")).match(/var WA = "62(\d+)"/)[1];
  for (const f of (await readdir(".")).filter(f => f.endsWith("-demo.html"))) {
    const t = await readFile("./" + f, "utf8"), m = t.match(/"waPengirim":\s*"([^"]*)"/);
    if (m) sama(m[1].replace(/^(0|62)/, ""), wa, f + ": nomor WhatsApp demo harus nomor Foreverse");
  }
});

await uji("tidak ada panggilan ke fungsi yang sudah dibuang", async () => {
  const t = await readFile("./pesan.html", "utf8");
  for (const hilang of ["muatSnap", "window.snap", "client_key", "bayar.token"])
    harus(!t.includes(hilang), "masih memanggil " + hilang);
});

/* worker.js menulis data pesanan asli ke blok <script id="foreverse-data">
   kado-riang.html & langit-harapan.html dengan regex yang mensyaratkan
   newline persis sebelum "</script>". Kalau berkasnya diedit dan baris
   penutup berubah jadi "}</script>" tanpa newline, regexnya tetap
   "match" — tapi mencaplok sampai </script> SKRIP BERIKUTNYA, menghapus
   skrip bootstrap pratinjau. Uji ini memastikan match-nya selalu pas
   satu skrip saja. */
for (const berkas of ["kado-riang.html", "langit-harapan.html", "kapal-botol.html", "zona-waktu.html", "loker-terakhir.html", "persembahan.html", "confess-kunang.html", "getwell-365.html", "pasar-malam.html", "lewat-duluan.html", "kasus-pengirim.html", "rekonstruksi.html", "rumah-contoh.html", "kotak-musik.html", "garis-finis.html", "stasiun-terakhir.html", "rumah-menyala.html", "hitung-mundur.html", "pabrik-cokelat.html", "malam-takbiran.html", "herbarium.html", "celengan.html", "koper.html", "pemutaran-perdana.html"]) {
  await uji(berkas + " · pola sisip data worker.js pas satu skrip, tidak mencaplok skrip berikutnya", async () => {
    const t = await readFile("./" + berkas, "utf8");
    const re = /(<script id="foreverse-data" type="application\/json">\n)[\s\S]*?(\n<\/script>)/;
    const m = t.match(re);
    harus(!!m, "regex tidak menemukan blok data sama sekali");
    const isiBlok = m[0];
    harus(!/<script>[\s\S]*\(function/.test(isiBlok), "match mencaplok skrip berikutnya juga — baris penutup data kemungkinan hilang newline-nya");
  });
}


/* ═══════════ lagu ═══════════ */
judul("Lagu");

const MP3 = (n = 2000) => "data:audio/mpeg;base64," + Buffer.alloc(n, 7).toString("base64");

async function drafLagu(L, lagu, token) {
  const isi = isiDraf();
  isi.isi.lagu = lagu;
  if (token) {
    const r = await L.panggil("/api/simpan", { method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, ...isi }) });
    return await r.json();
  }
  const r = await L.panggil("/api/draf", { method: "POST",
    headers: { "content-type": "application/json" }, body: JSON.stringify(isi) });
  return await r.json();
}

async function laguTersimpan(L, kode) {
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(kode).first();
  return JSON.parse(b.isi).lagu;
}

await uji("tanpa unggahan, lagu kosong — surat memakai kotak musik bawaan", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { mulai: 0, selesai: 0 });
  harus(j.ok, "draf gagal");
  const l = await laguTersimpan(L, j.kode);
  sama(l.src, "", "src harus kosong");
});

await uji("MP3 yang diunggah tersimpan dan bisa diputar", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(), mime: "audio/mpeg", judul: "lagu kami" });
  harus(j.ok, "draf gagal: " + j.pesan);
  const l = await laguTersimpan(L, j.kode);
  sama(l.src.length > 0, true, "src harus terisi");
  sama(l.judul, "lagu kami", "judul");
  harus(l.src.startsWith("/f/" + j.kode + "/lagu-"), "alamat berkas salah: " + l.src);
  harus(/\.mp3$/.test(l.src), "akhiran berkas harus .mp3");
  harus([...L.env.FOTO._isi.keys()].some(k => k.includes("/lagu-")), "berkas tidak masuk ke R2");
});

await uji("M4A juga diterima", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(), mime: "audio/x-m4a", judul: "m4a" });
  harus(j.ok, "draf gagal: " + j.pesan);
  harus(/\.m4a$/.test((await laguTersimpan(L, j.kode)).src), "akhiran harus .m4a");
});

await uji("format selain MP3/M4A ditolak dengan pesan yang jelas", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(), mime: "audio/wav" });
  sama(j.ok, false, "harus ditolak");
  harus(/MP3 atau M4A/.test(j.pesan), "pesan galat kurang jelas: " + j.pesan);
});

await uji("berkas lebih dari 10 MB ditolak", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(11 * 1024 * 1024), mime: "audio/mpeg" });
  sama(j.ok, false, "harus ditolak");
  harus(/10 MB/.test(j.pesan), "pesan galat harus menyebut 10 MB: " + j.pesan);
});

await uji("potongan mulai–selesai tersimpan apa adanya", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(), mime: "audio/mpeg", mulai: 30, selesai: 75 });
  const l = await laguTersimpan(L, j.kode);
  sama(l.mulai, 30, "mulai"); sama(l.selesai, 75, "selesai");
});

await uji("potongan kurang dari 3 detik diabaikan, lagu diputar sampai habis", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { data: MP3(), mime: "audio/mpeg", mulai: 30, selesai: 31 });
  sama((await laguTersimpan(L, j.kode)).selesai, 0, "selesai harus dinolkan");
});

await uji("mengedit tanpa mengganti berkas mempertahankan lagu lama", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await drafLagu(L, { data: MP3(), mime: "audio/mpeg", judul: "asli" }, p.token);
  const sebelum = await laguTersimpan(L, p.kode);
  await drafLagu(L, { pakaiLama: true, mulai: 12, selesai: 40 }, p.token);
  const sesudah = await laguTersimpan(L, p.kode);
  sama(sesudah.src, sebelum.src, "berkas harus sama");
  sama(sesudah.judul, "asli", "judul harus ikut bertahan");
  sama(sesudah.mulai, 12, "mulai boleh berubah");
});

await uji("menghapus lagu saat edit juga membuang berkasnya dari penyimpanan", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await drafLagu(L, { data: MP3(), mime: "audio/mpeg" }, p.token);
  harus([...L.env.FOTO._isi.keys()].some(k => k.includes("/lagu-")), "berkas belum masuk");
  await drafLagu(L, { mulai: 0, selesai: 0 }, p.token);
  sama((await laguTersimpan(L, p.kode)).src, "", "lagu harus kosong");
  harus(![...L.env.FOTO._isi.keys()].some(k => k.includes("/lagu-")), "berkas lagu masih tertinggal di R2");
});

await uji("jalur YouTube benar-benar dicabut, bukan sekadar disembunyikan", async () => {
  const L = await buatLingkungan();
  const j = await drafLagu(L, { youtube: "https://youtu.be/dQw4w9WgXcQ" });
  harus(j.ok, "draf gagal");
  const l = await laguTersimpan(L, j.kode);
  sama(l.src, "", "tidak boleh ada berkas");
  harus(!("youtube" in l), "field youtube masih tersimpan");
  for (const berkas of ["functions/api/[[jalur]].js", "pesan.html", "surat.html"]) {
    const t = await readFile("./" + berkas, "utf8");
    harus(!/youtube|ytPlayer|dockLayar/i.test(t), berkas + " masih menyebut YouTube");
  }
});

await uji("jalur galeri dicabut — folder lagu/ memang tidak pernah ada", async () => {
  const t = await readFile("./functions/api/[[jalur]].js", "utf8");
  harus(!/daftarGaleri|galeri/i.test(t), "masih ada sisa kode galeri");
});

await uji("surat.html memutar kotak musik bawaan kalau tidak ada lagu, dan menghormati potongan mulai/selesai kalau ada", async () => {
  const t = await readFile("./surat.html", "utf8");
  harus(/function musicBox\(/.test(t), "musicBox tidak didefinisikan");
  harus(/synth=musicBox\(\)/.test(t), "musicBox tidak dipanggil sebagai cadangan");
  harus(!/K\.demo/.test(t), "masih bergantung pada penanda demo");
  harus(/L\.mulai/.test(t) && /L\.selesai/.test(t), "potongan mulai/selesai tidak dibaca dari data lagu");
  harus(/audio\.currentTime=st/.test(t), "potongan mulai tidak diterapkan ke audio");
});


/* ═══════════ ketukan pemeriksaan DOKU ═══════════ */
judul("Ketukan pemeriksaan alamat notifikasi");

await uji("GET ke alamat notifikasi dijawab 200 (dipakai DOKU saat menyimpan URL)", async () => {
  const L = await buatLingkungan();
  const r = await L.panggil("/api/notifikasi-doku");
  sama(r.status, 200, "status");
  const j = await r.json();
  sama(j.ok, true, "ok");
});

await uji("POST tanpa tanda tangan dijawab 200 tapi tidak memproses apa pun", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  const r = await L.panggil("/api/notifikasi-doku", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(notifSukses(p.faktur)) });
  sama(r.status, 200, "status");
  await L.tunggu();
  const st = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(st.status !== "lunas", "pesanan TIDAK boleh lunas tanpa tanda tangan");
  sama(L.catatan.email.length, 0, "tidak boleh ada email");
});

await uji("tanda tangan palsu tetap ditolak 403, bukan ikut dijawab 200", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  sama((await L.notifikasi(notifSukses(p.faktur), { rusak: true })).status, 403, "status");
});

/* ═══════════ tema Kado Riang & Langit Harapan ═══════════ */
judul("Tema Kado Riang & Langit Harapan");

async function draf(L, isi) {
  const r = await L.panggil("/api/draf", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(isi)
  });
  return r.json();
}

for (const tema of ["kado-riang", "langit-harapan"]) {
  await uji(tema + " · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
    const L = await buatLingkungan();
    const j = await draf(L, isiDrafTema(tema));
    harus(j.ok, "draf gagal: " + JSON.stringify(j));
    const b = await L.env.DB.prepare("SELECT tema,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
    sama(b.tema, tema, "tema tersimpan");
    const isi = JSON.parse(b.isi);
    sama(isi.foto[0].caption, "foto pertama", "caption foto ikut tersimpan");
  });
}

await uji("kado-riang · kupon yang belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kado-riang");
  d.isi.kupon = ["Kupon satu", "", "Kupon tiga"];
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena kupon kedua kosong");
});

await uji("langit-harapan · kuis yang belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("langit-harapan");
  d.isi.kuis[1].pilihan[2] = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena pilihan jawaban kosong");
});

await uji("langit-harapan · harapan yang belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("langit-harapan");
  d.isi.harapan[2] = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena harapan ketiga kosong");
});

/* ═══════════ tema Kapal dalam Botol (Anniversary) ═══════════ */
judul("Tema Kapal dalam Botol");

await uji("kapal-botol · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("kapal-botol"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "kapal-botol", "tema tersimpan");
  const isi = JSON.parse(b.isi);
  sama(isi.jenisHariJadi, "pacaran", "jenis hari jadi tersimpan");
  sama(isi.tanggalMulai, "2021-10-24", "tanggal mulai tersimpan");
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut nyangkut di momen anniversary");
});

await uji("kapal-botol · tanggal mulai kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kapal-botol");
  d.isi.tanggalMulai = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena tanggal mulai kosong");
});

await uji("kapal-botol · jenisHariJadi di luar daftar jatuh ke 'pacaran'", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kapal-botol");
  d.isi.jenisHariJadi = "piknik";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(JSON.parse(b.isi).jenisHariJadi, "pacaran", "jatuh ke bawaan");
});

await uji("kapal-botol · bukan tema birthday, jadi tidak ikut terkena skema birthday di rapikanIsi()", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kapal-botol");
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus("sembunyikanTahun" in isi, "sembunyikanTahun harus ada");
  harus(!("sembunyikanUmur" in isi), "sembunyikanUmur (birthday) tidak boleh ikut");
});

/* ═══════════ tema Zona Waktu (LDR) ═══════════ */
judul("Tema Zona Waktu");

await uji("zona-waktu · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("zona-waktu"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "zona-waktu", "tema tersimpan");
  const isi = JSON.parse(b.isi);
  sama(isi.kotaPengirim, "tokyo", "kota pengirim tersimpan");
  sama(isi.kotaPenerima, "jakarta", "kota penerima tersimpan");
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut nyangkut di momen ldr");
  harus(!("jenisHariJadi" in isi) && !("tanggalMulai" in isi), "isian anniversary tidak boleh ikut nyangkut di momen ldr");
});

await uji("zona-waktu · kota pengirim kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("zona-waktu");
  d.isi.kotaPengirim = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena kota pengirim kosong");
});

await uji("zona-waktu · kota penerima kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("zona-waktu");
  d.isi.kotaPenerima = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena kota penerima kosong");
});

await uji("zona-waktu · kota di luar daftar ditolak (bukan jatuh ke bawaan — kota harus pilihan sah)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("zona-waktu");
  d.isi.kotaPengirim = "narnia";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena kota tidak dikenal");
});

await uji("zona-waktu · rutinitas & isi paket tersimpan; tanggal ketemu & penutup opsional", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("zona-waktu"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  sama(isi.rutinitas[2].jam, "22:30", "jam rutinitas tersimpan");
  sama(isi.oleh.length, 3, "tiga lapis paket");
  harus(!("rahasia" in isi), "versi baru tidak lagi memakai pesan rahasia");
});

await uji("zona-waktu · jam rutinitas ngawur ditolak (dipakai kuis & samakan jadwal)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("zona-waktu"); d.isi.rutinitas[1].jam = "30:00";
  const j = await draf(L, d);
  harus(!j.ok && /Jam rutinitas 2/.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("zona-waktu · kegiatan rutinitas & isi paket kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d1 = isiDrafTema("zona-waktu"); d1.isi.rutinitas[0].kegiatan = "";
  const j1 = await draf(L, d1);
  harus(!j1.ok && /Kegiatan rutinitas 1/.test(j1.pesan || ""), "kegiatan kosong harus ditolak");
  const d2 = isiDrafTema("zona-waktu"); d2.isi.oleh[2] = "";
  const j2 = await draf(L, d2);
  harus(!j2.ok && /paket/i.test(j2.pesan || ""), "isi paket kosong harus ditolak");
});

/* ═══════════ tema Loker Terakhir (Graduation) ═══════════ */
judul("Tema Loker Terakhir");

await uji("loker-terakhir · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("loker-terakhir"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "loker-terakhir", "tema tersimpan");
  sama(b.momen, "graduation", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.jenjang, "s1", "jenjang tersimpan");
  sama(isi.tanggalWisuda, "2026-10-24", "tanggal wisuda tersimpan");
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut nyangkut di momen graduation");
});

await uji("Graduation: /wisuda menawarkan keempat tema, Prosesi tampil juga di Hari Spesial (musim wisuda), maks. 2 tempat", async () => {
  const { halamanMomen } = await import("./functions/momen.js");
  const h = halamanMomen("wisuda", []);
  for (const t of ["loker-terakhir", "persembahan", "studio", "prosesi"]) harus(h.includes("tema=" + t), "/wisuda tidak menawarkan " + t);
  const idx = await readFile("./index.html", "utf8"), daftar = idx.slice(idx.indexOf('nama:"Graduation"'), idx.indexOf("];", idx.indexOf('nama:"Graduation"')));
  harus(/nama:"Hari Spesial"[^\n]*"prosesi"/.test(daftar), "Prosesi belum tampil di Hari Spesial");
  harus((daftar.match(/"prosesi"/g) || []).length === 2, "Prosesi harus tepat di 2 momen");
});

await uji("pesan.html · keterangan isian dasar tiap momen tidak menyebut adegan satu tema saja; /ajak-kencan menawarkan 3 tema", async () => {
  const t = await readFile("./pesan.html", "utf8"), i = t.indexOf("function renderBlokDasar"), blok = t.slice(i, t.indexOf("\n  }\n", i));
  for (const kata of ["bianglala", "lingkar tahun", "pin bertanggal", "stempel umur", "papan lampu"]) harus(!blok.includes(kata), "isian dasar masih menyebut " + kata);
  const { halamanMomen } = await import("./functions/momen.js");
  const h = halamanMomen("ajak-kencan", []);
  for (const tm of ["pasar-malam", "meja-dua", "payung"]) harus(h.includes("tema=" + tm), "/ajak-kencan tidak menawarkan " + tm);
});

await uji("persembahan · jenjang SMA ditolak (tema skripsi untuk D3 sampai S3), S2 diterima", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("persembahan"); d.isi.jenjang = "sma";
  const j = await draf(L, d);
  harus(!j.ok && /D3 sampai S3/.test(j.pesan || ""), "SMA seharusnya ditolak: " + JSON.stringify(j));
  const d2 = isiDrafTema("persembahan"); d2.isi.jenjang = "s2";
  harus((await draf(L, d2)).ok, "S2 seharusnya diterima");
});

await uji("loker-terakhir · tanggal wisuda kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("loker-terakhir");
  d.isi.tanggalWisuda = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena tanggal wisuda kosong");
});

await uji("loker-terakhir · jenjang di luar daftar jatuh ke 's1'", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("loker-terakhir");
  d.isi.jenjang = "sd";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(JSON.parse(b.isi).jenjang, "s1", "jatuh ke bawaan");
});

await uji("loker-terakhir · bukan tema birthday/kado-riang/langit-harapan, jadi tidak ikut terkena skema khusus tema lain di rapikanIsi()", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("loker-terakhir");
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus("sembunyikanTahun" in isi, "sembunyikanTahun harus ada");
  harus(!("sembunyikanUmur" in isi), "sembunyikanUmur (birthday) tidak boleh ikut");
  harus(!("kupon" in isi), "kupon (kado-riang) tidak boleh ikut");
  harus(!("kuis" in isi) && !("harapan" in isi), "kuis/harapan (langit-harapan) tidak boleh ikut");
});

await uji("confess-kunang · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("confess-kunang"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "confess-kunang", "tema tersimpan");
  sama(b.momen, "confess", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.rahasia, "Aku cuma butuh satu kesempatan buat bilang ini langsung.", "rahasia tersimpan");
});

await uji("confess-kunang · momen confess tidak punya isian dasar tambahan — tanggal/jenjang/kota birthday-anniversary-ldr-graduation tidak boleh ikut nyangkut", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("confess-kunang");
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi) && !("sembunyikanUmur" in isi), "isian birthday tidak boleh ikut");
  harus(!("jenisHariJadi" in isi) && !("tanggalMulai" in isi), "isian anniversary tidak boleh ikut");
  harus(!("kotaPengirim" in isi) && !("kotaPenerima" in isi), "isian ldr tidak boleh ikut");
  harus(!("jenjang" in isi) && !("tanggalWisuda" in isi), "isian graduation tidak boleh ikut");
  harus(!("sembunyikanTahun" in isi), "sembunyikanTahun (momen lain) tidak boleh ikut di confess");
});

await uji("confess-kunang · tiga kunang-kunang & 'sejak' tersimpan persis", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("confess-kunang"));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const i = JSON.parse(b.isi);
  sama(i.kunang[1], "Satu gorengan yang disisain", "kunang 2");
  sama(i.sejak, "kamu minjemin payung di halte", "sejak");
});

for (const [kunci, ubah] of [["kunang", d => { d.isi.kunang[2] = ""; }], ["sejak", d => { d.isi.sejak = " "; }]]) {
  await uji("confess-kunang · " + kunci + " kosong ditolak", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema("confess-kunang"); ubah(d);
    const r = await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) });
    sama(r.status, 400, "status");
  });
}

await uji("confess-kunang · pesan rahasia boleh kosong (opsional, sama seperti tema lain)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("confess-kunang");
  d.isi.rahasia = "";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
});

await uji("confess-kunang · bukan tema birthday/kado-riang/langit-harapan, jadi tidak ikut terkena skema khusus tema lain di rapikanIsi()", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("confess-kunang");
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("kupon" in isi), "kupon (kado-riang) tidak boleh ikut");
  harus(!("kuis" in isi) && !("harapan" in isi), "kuis/harapan (langit-harapan) tidak boleh ikut");
});

await uji("getwell-365 · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("getwell-365"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "getwell-365", "tema tersimpan");
  sama(b.momen, "getwell", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.tanggalSakit, "2026-10-21", "tanggal mulai sakit tersimpan");
  sama(isi.dosis.length, 3, "tiga dosis tersimpan");
  sama(isi.dosis[0].aturan, "3x sehari setelah makan", "aturan pakai dosis tersimpan");
  sama(isi.enakan[1], "Lampu diredupin", "hal yang bikin enakan tersimpan");
  sama(isi.airPesan, "minum dulu, pelan-pelan.", "tulisan di dasar gelas tersimpan");
});

await uji("getwell-365 · tanggal mulai sakit kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.isi.tanggalSakit = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena tanggal mulai sakit kosong");
});

await uji("getwell-365 · dosis yang belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.isi.dosis[2].teks = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena satu dosis kosong");
});

await uji("getwell-365 · hal yang bikin enakan belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.isi.enakan[0] = "";
  const j = await draf(L, d);
  harus(!j.ok, "seharusnya ditolak karena satu hal enakan kosong");
});

await uji("getwell-365 · aturan pakai & tulisan gelas boleh kosong (opsional)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.isi.dosis.forEach(x => { x.aturan = ""; });
  d.isi.airPesan = "";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
});

await uji("getwell-365 · momen getwell tidak kena isian momen lain, dan isian khas tema lain tidak nyangkut", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("getwell-365"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut");
  harus(!("tanggalMulai" in isi) && !("jenisHariJadi" in isi), "isian anniversary tidak boleh ikut");
  harus(!("tanggalWisuda" in isi) && !("jenjang" in isi), "isian graduation tidak boleh ikut");
  harus(!("kotaPengirim" in isi), "isian ldr tidak boleh ikut");
  harus(!("kupon" in isi) && !("kuis" in isi), "isian kado-riang/langit-harapan tidak boleh ikut");
  harus("sembunyikanHari" in isi, "sembunyikanHari harus ada");
  harus(!("sembunyikanTahun" in isi) && !("sembunyikanUmur" in isi), "flag sembunyikan momen lain tidak boleh ikut");
});

await uji("pasar-malam · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("pasar-malam"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "pasar-malam", "tema tersimpan");
  sama(b.momen, "askout", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.tanggalAjak, "2026-11-07", "tanggal ajakan tersimpan");
  sama(isi.jamAjak, "19:00", "jam ajakan tersimpan");
  sama(isi.kegiatan.length, 4, "empat rencana tersimpan");
  sama(isi.alasan.length, 3, "tiga alasan tersimpan");
  sama(isi.titikTemu, "Depan kosan kamu", "titik temu tersimpan");
});

await uji("pasar-malam · tanggal ajakan kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.tanggalAjak = "";
  const j = await draf(L, d);
  harus(!j.ok && /Tanggal ajakannya/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("pasar-malam · jam ajakan kosong atau ngawur ditolak (dipakai jarum jam menara)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.jamAjak = "";
  const j1 = await draf(L, d);
  harus(!j1.ok && /Jam ajakannya/i.test(j1.pesan || ""), "jam kosong harus ditolak: " + JSON.stringify(j1));
  const d2 = isiDrafTema("pasar-malam");
  d2.isi.jamAjak = "33:99";
  const j2 = await draf(L, d2);
  harus(!j2.ok && /Jam ajakannya/i.test(j2.pesan || ""), "jam ngawur harus ditolak: " + JSON.stringify(j2));
});

await uji("pasar-malam · jam satu digit dirapikan jadi HH:MM", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.jamAjak = "9:30";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(JSON.parse(b.isi).jamAjak, "09:30", "jam dirapikan");
});

await uji("pasar-malam · rencana di botol yang belum lengkap ditolak (tiap botol wajib berlabel)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.kegiatan[2] = "";
  const j = await draf(L, d);
  harus(!j.ok && /rencana/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("pasar-malam · alasan yang belum lengkap ditolak (tiga lapis gula kapas)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.alasan[0] = "";
  const j = await draf(L, d);
  harus(!j.ok && /alasan/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("pasar-malam · titik temu & catatan tunda boleh kosong (opsional)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("pasar-malam");
  d.isi.titikTemu = "";
  d.isi.catatanTunda = "";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
});

await uji("pasar-malam · momen askout tidak kena isian momen lain, dan isian khas tema lain tidak nyangkut", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("pasar-malam"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut");
  harus(!("tanggalMulai" in isi) && !("jenisHariJadi" in isi), "isian anniversary tidak boleh ikut");
  harus(!("tanggalWisuda" in isi) && !("jenjang" in isi), "isian graduation tidak boleh ikut");
  harus(!("kotaPengirim" in isi) && !("tanggalSakit" in isi), "isian ldr/getwell tidak boleh ikut");
  harus(!("kupon" in isi) && !("kuis" in isi) && !("dosis" in isi), "isian khas tema lain tidak boleh ikut");
  harus(!("rahasia" in isi), "pasar-malam tidak memakai pesan rahasia");
  harus(!("sembunyikanTahun" in isi) && !("sembunyikanUmur" in isi) && !("sembunyikanHari" in isi), "flag sembunyikan momen lain tidak boleh ikut");
});

await uji("lewat-duluan · pesanan lengkap diterima dan tersimpan dengan tema yang benar", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("lewat-duluan"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "lewat-duluan", "tema tersimpan");
  sama(b.momen, "lovenote", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.kebiasaan, "Tiap pagi aku masih nyiapin dua mug.", "kebiasaan tersimpan");
  sama(isi.kangen.length, 3, "tiga hal kangen tersimpan");
  sama(isi.barang.length, 3, "tiga barang tersimpan");
  sama(isi.penutup, "Besok aku lewat sini duluan lagi.", "penutup tersimpan");
});

await uji("lewat-duluan · kebiasaan kosong ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("lewat-duluan");
  d.isi.kebiasaan = "";
  const j = await draf(L, d);
  harus(!j.ok && /Kebiasaan/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("lewat-duluan · hal yang dikangenin belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("lewat-duluan");
  d.isi.kangen[1] = "";
  const j = await draf(L, d);
  harus(!j.ok && /kangen/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("lewat-duluan · barang kesukaan belum lengkap ditolak (game minimarket butuh ketiganya)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("lewat-duluan");
  d.isi.barang[2] = "";
  const j = await draf(L, d);
  harus(!j.ok && /barang/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("lewat-duluan · kalimat penutup boleh kosong (opsional)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("lewat-duluan");
  d.isi.penutup = "";
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
});

await uji("lewat-duluan · momen lovenote tidak kena isian momen lain, dan isian khas tema lain tidak nyangkut", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("lewat-duluan"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("ucapan" in isi) && !("tanggalLahir" in isi), "isian birthday tidak boleh ikut");
  harus(!("tanggalMulai" in isi) && !("tanggalWisuda" in isi) && !("tanggalAjak" in isi), "tanggal momen lain tidak boleh ikut");
  harus(!("kotaPengirim" in isi) && !("tanggalSakit" in isi), "isian ldr/getwell tidak boleh ikut");
  harus(!("kupon" in isi) && !("kegiatan" in isi) && !("dosis" in isi), "isian khas tema lain tidak boleh ikut");
  harus(!("rahasia" in isi), "tema ini tidak memakai pesan rahasia");
});

await uji("standar foto · slot tegak/mendatar, titik fokus, dan nomor slot tersimpan", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.foto = [{ data: FOTO, mime: "image/jpeg", caption: "satu", fx: 20, fy: 140 }, { data: FOTO, mime: "image/jpeg" },
            { data: FOTO, mime: "image/jpeg", caption: "tiga", fx: "x" }, { data: FOTO, mime: "image/jpeg" }];
  const j = await draf(L, d);
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const f = JSON.parse(b.isi).foto;
  sama(f.length, 4, "empat foto tersimpan");
  harus(f[0].bentuk === "T" && f[0].slot === 0 && f[0].fx === 20 && f[0].fy === 100, "slot 0 tegak, fokus dijepit: " + JSON.stringify(f[0]));
  harus(f[2].bentuk === "R" && f[2].slot === 2 && f[2].fx === 50, "slot 2 mendatar, fokus bawaan 50: " + JSON.stringify(f[2]));
});

await uji("standar foto · pesanan dengan foto belum lengkap ditolak", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("getwell-365");
  d.foto = [d.foto[0], { caption: "" }, d.foto[2], d.foto[3]];
  const j = await draf(L, d);
  harus(!j.ok && /foto/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

await uji("kasus-pengirim · pesanan lengkap diterima, momen confess, isian khas tersimpan", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("kasus-pengirim"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "kasus-pengirim", "tema tersimpan");
  sama(b.momen, "confess", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.karakter, "perempuan", "karakter tersimpan");
  sama(isi.pesanan, "es kopi susu", "pesanan tersimpan");
  harus(!!isi.catatan && !!isi.tahu, "catatan & tahu tersimpan");
});

await uji("kasus-pengirim · karakter laki-laki tersimpan; nilai di luar daftar jatuh ke perempuan", async () => {
  const L = await buatLingkungan();
  const d1 = isiDrafTema("kasus-pengirim"); d1.isi.karakter = "laki";
  const j1 = await draf(L, d1);
  const b1 = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j1.kode).first();
  sama(JSON.parse(b1.isi).karakter, "laki", "laki-laki tersimpan");
  const d2 = isiDrafTema("kasus-pengirim"); d2.isi.karakter = "robot";
  const j2 = await draf(L, d2);
  const b2 = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j2.kode).first();
  sama(JSON.parse(b2.isi).karakter, "perempuan", "nilai asing jatuh ke perempuan");
});

for (const [kunci, pola] of [["catatan", /kertas/i], ["pesanan", /Pesanan/i], ["tahu", /Hal kecil/i]]) {
  await uji("kasus-pengirim · " + kunci + " kosong ditolak (bukti wajib)", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema("kasus-pengirim"); d.isi[kunci] = "";
    const j = await draf(L, d);
    harus(!j.ok && pola.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
  });
}

await uji("kasus-pengirim · tidak ikut skema confess-kunang (tanpa pesan rahasia) dan isian tema lain tidak nyangkut", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("kasus-pengirim"));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("rahasia" in isi), "pesan rahasia confess-kunang tidak boleh ikut");
  harus(!("kangen" in isi) && !("kegiatan" in isi) && !("kupon" in isi), "isian khas tema lain tidak boleh ikut");
  harus(!("tanggalLahir" in isi) && !("tanggalAjak" in isi), "tanggal momen lain tidak boleh ikut");
});

await uji("rekonstruksi · pesanan lengkap diterima, momen anniversary, empat kejadian tersimpan", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("rekonstruksi"));
  harus(j.ok, "draf gagal: " + JSON.stringify(j));
  const b = await L.env.DB.prepare("SELECT tema,momen,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b.tema, "rekonstruksi", "tema tersimpan");
  sama(b.momen, "anniversary", "momen tersimpan sesuai skema tema");
  const isi = JSON.parse(b.isi);
  sama(isi.kejadian.length, 4, "empat kejadian");
  sama(isi.kejadian[1].jam, "12:40", "jam tersimpan");
  sama(isi.tanggalMulai, "2021-03-14", "isian dasar anniversary tetap ada");
});

await uji("rekonstruksi · jam kejadian ngawur ditolak (jam = jawaban garis waktu)", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("rekonstruksi"); d.isi.kejadian[2].jam = "25:99";
  const j = await draf(L, d);
  harus(!j.ok && /Jam kejadian 3/i.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
});

for (const [kunci, pola] of [["tempat", /Tempat kejadian 1/], ["cerita", /Cerita kejadian 1/]]) {
  await uji("rekonstruksi · " + kunci + " kejadian kosong ditolak", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema("rekonstruksi"); d.isi.kejadian[0][kunci] = "";
    const j = await draf(L, d);
    harus(!j.ok && pola.test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
  });
}

await uji("rekonstruksi · tampilan dua sosok tersimpan; nilai asing jatuh ke bawaan", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("rekonstruksi"); d.isi.karakterPenerima = "laki"; d.isi.karakterPengirim = "alien";
  const j = await draf(L, d);
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  sama(isi.karakterPenerima, "laki", "pilihan sah tersimpan");
  sama(isi.karakterPengirim, "laki", "nilai asing jatuh ke bawaan");
});

await uji("rekonstruksi · tidak ikut skema kapal-botol (tanpa pesan rahasia) & isian tema lain tidak nyangkut", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("rekonstruksi"));
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  const isi = JSON.parse(b.isi);
  harus(!("rahasia" in isi), "pesan rahasia kapal-botol tidak boleh ikut");
  harus(!("catatan" in isi) && !("kangen" in isi) && !("kupon" in isi), "isian khas tema lain tidak boleh ikut");
});

await uji("tema terkunci — tidak bisa diganti lewat edit", async () => {
  const L = await buatLingkungan();
  const j = await draf(L, isiDrafTema("kado-riang"));
  const b1 = await L.env.DB.prepare("SELECT token FROM pesanan WHERE kode=?").bind(j.kode).first();
  await L.env.DB.prepare("UPDATE pesanan SET status='lunas' WHERE kode=?").bind(j.kode).run();
  const d2 = isiDrafTema("kado-riang");
  d2.tema = "bait";                             // coba selundupkan tema lain lewat /simpan
  const r = await L.panggil("/api/simpan", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ token: b1.token }, d2))
  });
  const jr = await r.json();
  harus(jr.ok, "simpan seharusnya tetap berhasil (isian kado-riang tetap lengkap): " + JSON.stringify(jr));
  const b2 = await L.env.DB.prepare("SELECT tema,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  sama(b2.tema, "kado-riang", "tema tidak boleh berubah lewat edit");
  harus(!!JSON.parse(b2.isi).kupon, "isian kupon (milik kado-riang) harus tetap ada, bukan ketiban isian bait");
});

/* ═══════════ paket keamanan & pengawasan (31-10-2026) ═══════════ */
judul("Keamanan, batas laju, kabar dibuka, pencarian");

async function admin(L, isi) {
  return (await L.panggil("/api/developer", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sandi: KUNCI.ADMIN_PASSWORD, ...isi })
  })).json();
}
async function lunaskan(L) {
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur));
  await L.tunggu();
  return p;
}

await uji("kode surat baru 10 huruf, kode lama 6 huruf tetap terbuka", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  sama(p.kode.length, 10, "panjang kode baru");
  await L.env.DB.prepare("UPDATE pesanan SET kode='abc234' WHERE kode=?").bind(p.kode).run();
  sama((await L.panggil("/s/abc234")).status, 200, "kode lama 6 huruf");
});

await uji("header keamanan ada di halaman, aset, dan API", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  for (const jalan of ["/", "/s/" + p.kode, "/api/status?kode=" + p.kode]) {
    const r = await L.panggil(jalan);
    sama(r.headers.get("x-frame-options"), "SAMEORIGIN", jalan + " x-frame-options");
    harus(/frame-ancestors 'self'/.test(r.headers.get("content-security-policy") || ""), jalan + " CSP");
    harus(/max-age=/.test(r.headers.get("strict-transport-security") || ""), jalan + " HSTS");
    sama(r.headers.get("x-content-type-options"), "nosniff", jalan + " nosniff");
  }
});

await uji("batas laju: draf ke-13 dari IP yang sama dalam 10 menit ditolak 429", async () => {
  const L = await buatLingkungan();
  const kirim = (ip) => L.panggil("/api/draf", {
    method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify(isiDraf())
  });
  for (let i = 0; i < 12; i++) sama((await kirim("203.0.113.7")).status, 200, "draf ke-" + (i + 1));
  sama((await kirim("203.0.113.7")).status, 429, "draf ke-13");
  sama((await kirim("203.0.113.8")).status, 200, "IP lain tidak ikut tertahan");
  const isiLaju = await L.env.DB.prepare("SELECT kunci FROM laju").all();
  harus(!JSON.stringify(isiLaju.results).includes("203.0.113"), "IP mentah tidak boleh tersimpan");
});

await uji("surat dibuka: skrip tersisip di semua mesin tema", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  /* semua tema yang terdaftar di API, bukan contoh beberapa saja */
  const semuaTema = [...(await readFile("./functions/api/[[jalur]].js", "utf8")).match(/const TEMA_SKEMA = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s*"([\w-]+)":/gm)].map(m => m[1]);
  harus(semuaTema.length >= 26, "daftar tema tidak terbaca (" + semuaTema.length + ")");
  for (const tema of semuaTema) {
    await L.env.DB.prepare("UPDATE pesanan SET tema=? WHERE kode=?").bind(tema, p.kode).run();
    const html = await (await L.panggil("/s/" + p.kode)).text();
    harus(html.includes('"/api/dibuka"') && html.includes('fv-edit-' + p.kode), tema + ": skrip dibuka tidak tersisip");
    harus(html.includes("window.fvBalas="), tema + ": tombol balasan email tidak tersisip");
    harus(html.indexOf("/api/dibuka") < html.lastIndexOf("</body>"), tema + ": skrip harus sebelum </body>");
  }
});

await uji("surat dibuka: email ke pembeli sekali saja, hitungan bertambah", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const awal = L.catatan.email.length;
  for (let i = 0; i < 3; i++) {
    await L.panggil("/api/dibuka", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: p.kode }) });
    await L.tunggu();
  }
  const baru = L.catatan.email.slice(awal);
  sama(baru.length, 1, "email dibuka");
  harus(/sudah dibuka/.test(baru[0].subject) && baru[0].to[0] === "pembeli@contoh.id", "isi email dibuka");
  const b = await L.env.DB.prepare("SELECT n_buka,dibuka FROM pesanan WHERE kode=?").bind(p.kode).first();
  sama(b.n_buka, 3, "hitungan bukaan");
  harus(b.dibuka > 0, "waktu pertama dibuka");
  const d = await admin(L, { aksi: "daftar" });
  sama(d.baris[0].n_buka, 3, "tampil di developer");
});

await uji("surat dibuka: draf belum lunas tidak dihitung", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.panggil("/api/dibuka", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: p.kode }) });
  await L.tunggu();
  const b = await L.env.DB.prepare("SELECT n_buka,dibuka FROM pesanan WHERE kode=?").bind(p.kode).first();
  sama(b.n_buka, 0, "hitungan"); sama(b.dibuka, null, "dibuka");
});

await uji("pencarian pesanan: kode, email, nama, dan tanpa hasil", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  for (const cari of [p.kode.slice(2, 7), "PEMBELI@contoh", "amira"])
    sama((await admin(L, { aksi: "daftar", cari })).baris.length, 1, "cari " + cari);
  sama((await admin(L, { aksi: "daftar", cari: "tidak-ada-%" })).baris.length, 0, "cari tanpa hasil");
});

await uji("kegagalan tercatat di tab Sistem dan pemilik dikabari maks. sekali per jam", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur), { rusak: true });
  await L.notifikasi(notifSukses(p.faktur), { rusak: true });
  const k = (await admin(L, { aksi: "periksa" })).kejadian;
  sama(k.length, 2, "dua kejadian tercatat");
  sama(k[0].jenis, "notifikasi DOKU ditolak", "jenis");
  sama(L.catatan.email.filter(e => /kegagalan/.test(e.subject)).length, 1, "email pemilik");
});

/* ═══════════ masa simpan 2 bulan ═══════════ */
judul("Masa simpan 2 bulan");
const { rawatHarian } = await import("./functions/api/[[jalur]].js");

await uji("lunas → simpan_sampai = 2 bulan setelah bayar", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const b = await L.env.DB.prepare("SELECT dibayar,simpan_sampai FROM pesanan WHERE kode=?").bind(p.kode).first();
  const hari = (b.simpan_sampai - b.dibayar) / 86400000;
  harus(hari >= 59 && hari <= 62, "selisih hari (2 bulan): " + hari);
});

await uji("pengingat dikirim sekali, 14 hari sebelum habis", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=? WHERE kode=?").bind(Date.now() + 10 * 86400000, p.kode).run();
  const awal = L.catatan.email.length;
  await rawatHarian(L.env); await rawatHarian(L.env);
  const baru = L.catatan.email.slice(awal);
  sama(baru.length, 1, "jumlah email pengingat");
  harus(/disimpan sampai/.test(baru[0].subject), "subjek pengingat");
  sama((await L.panggil("/s/" + p.kode)).status, 200, "surat masih terbuka");
});

await uji("belum masuk 14 hari terakhir → tidak ada pengingat", async () => {
  const L = await buatLingkungan();
  await lunaskan(L);
  const awal = L.catatan.email.length;
  await rawatHarian(L.env);
  sama(L.catatan.email.length, awal, "email");
});

await uji("masa habis → isi, kontak, token, foto dihapus; tautan menjelaskan", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=? WHERE kode=?").bind(Date.now() - 1000, p.kode).run();
  const h = await rawatHarian(L.env);
  sama(h.dihapus, 1, "dihapus");
  const b = await L.env.DB.prepare("SELECT isi,email,whatsapp,token,aktif,status,jumlah FROM pesanan WHERE kode=?").bind(p.kode).first();
  sama(b.isi, "{}", "isi"); sama(b.email, "", "email"); sama(b.whatsapp, "", "wa"); sama(b.token, null, "token"); sama(b.aktif, 0, "aktif");
  sama(b.status, "lunas", "catatan transaksi tetap"); sama(b.jumlah, 15000, "jumlah tetap");
  const f = await L.env.DB.prepare("SELECT COUNT(*) n FROM foto WHERE kode=?").bind(p.kode).first();
  sama(f.n, 0, "foto");
  const r = await L.panggil("/s/" + p.kode);
  sama(r.status, 404, "status");
  harus(/Masa simpan surat ini sudah habis/.test(await r.text()), "pesan masa habis");
});

await uji("pesanan lama ikut diberi masa simpan, minimal 30 hari dari sekarang", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const lamaSekali = Date.now() - 300 * 86400000;     // dibayar ±10 bulan lalu
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=NULL, dibayar=? WHERE kode=?").bind(lamaSekali, p.kode).run();
  const h = await rawatHarian(L.env);
  sama(h.dihapus, 0, "tidak langsung dihapus");
  const b = await L.env.DB.prepare("SELECT simpan_sampai,isi FROM pesanan WHERE kode=?").bind(p.kode).first();
  const hari = (b.simpan_sampai - Date.now()) / 86400000;
  harus(hari > 29 && hari <= 30.01, "sisa hari: " + hari);
  harus(b.isi !== "{}", "isi tetap ada");
  sama((await L.panggil("/s/" + p.kode)).status, 200, "masih terbuka");
});

/* ═══════════ kunci pembuka surat ═══════════ */
judul("Kunci pembuka surat");

async function lunasBerkunci(L, kunci, tema = "bait") {
  const d = isiDrafTema ? (tema === "bait" ? isiDraf() : isiDrafTema(tema)) : isiDraf();
  d.isi.kunci = kunci;
  const j = await draf(L, d);
  harus(j.ok, "draf berkunci gagal: " + JSON.stringify(j));
  await L.env.DB.prepare("UPDATE pesanan SET status='lunas', dibayar=? WHERE kode=?").bind(Date.now(), j.kode).run();
  return j.kode;
}
const bukaKunci = (L, kode, jawab) => L.panggil("/api/buka", { method: "POST",
  headers: { "content-type": "application/json" }, body: JSON.stringify({ kode, jawab }) });

for (const tema of ["bait", "kado-riang"]) {
  await uji(tema + " · PIN: gerbang tampil, isi & PIN tidak bocor, PIN benar membuka", async () => {
    const L = await buatLingkungan();
    const kode = await lunasBerkunci(L, { jenis: "pin", pin: "2410", petunjuk: "tanggal jadian" }, tema);
    const g = await (await L.panggil("/s/" + kode)).text();
    harus(/Masukkan PIN-nya/.test(g) && /tanggal jadian/.test(g), "gerbang PIN tampil dengan petunjuk");
    harus(!g.includes("2410") && !g.includes("Selamat ulang tahun"), "PIN / isi surat bocor ke gerbang");
    harus(!g.includes("/api/dibuka"), "gerbang tidak boleh menghitung 'dibuka'");
    sama((await L.panggil("/api/surat?kode=" + kode)).status, 403, "/api/surat terkunci");
    sama((await bukaKunci(L, kode, "1234")).status, 401, "PIN salah");
    const r = await bukaKunci(L, kode, "2410");
    sama(r.status, 200, "PIN benar");
    const ck = (r.headers.get("set-cookie") || "").split(";")[0];
    harus(ck.startsWith("fvk_" + kode + "="), "cookie tiket");
    const s = await (await L.panggil("/s/" + kode, { headers: { cookie: ck } })).text();
    harus(!/Masukkan PIN-nya/.test(s) && s.includes("/api/dibuka"), "surat terbuka setelah PIN benar");
    harus(!s.includes('"kunci"'), "data kunci tidak boleh ikut ke halaman surat");
    const api = await (await L.panggil("/api/surat?kode=" + kode, { headers: { cookie: ck } })).json();
    harus(api.ok && !("kunci" in api.isi), "/api/surat terbuka tanpa data kunci");
  });
}

await uji("pertanyaan rahasia: huruf besar/kecil, spasi, tanda baca diabaikan", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { jenis: "tanya", tanya: "Kencan pertama kita makan apa?", jawab: "Mie Ayam" });
  harus((await (await L.panggil("/s/" + kode)).text()).includes("Kencan pertama kita makan apa?"), "pertanyaan tampil");
  sama((await bukaKunci(L, kode, "bakso")).status, 401, "jawaban salah");
  sama((await bukaKunci(L, kode, "  mie-AYAM! ")).status, 200, "jawaban longgar diterima");
});

await uji("kunci tanggal", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { jenis: "tanggal", tanggal: "2021-10-24" });
  sama((await bukaKunci(L, kode, "2021-10-25")).status, 401, "tanggal salah");
  sama((await bukaKunci(L, kode, "2021-10-24")).status, 200, "tanggal benar");
});

await uji("kunci waktu: belum waktunya → hitung mundur, tidak bisa dipaksa; lewat waktu → terbuka", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { buka: Date.now() + 3600000 });
  const g = await (await L.panggil("/s/" + kode)).text();
  harus(/Sebentar lagi/.test(g) && g.includes('id="jam"'), "gerbang hitung mundur");
  sama((await L.panggil("/api/surat?kode=" + kode)).status, 403, "api terkunci");
  const isi = JSON.parse((await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(kode).first()).isi);
  isi.kunci.buka = Date.now() - 1000;
  await L.env.DB.prepare("UPDATE pesanan SET isi=? WHERE kode=?").bind(JSON.stringify(isi), kode).run();
  harus((await (await L.panggil("/s/" + kode)).text()).includes("/api/dibuka"), "terbuka setelah waktunya");
});

await uji("kunci waktu + PIN: PIN benar pun tetap menunggu waktunya", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { jenis: "pin", pin: "1111", buka: Date.now() + 3600000 });
  sama((await bukaKunci(L, kode, "1111")).status, 403, "belum waktunya");
});

await uji("validasi kunci: PIN 3 angka & pertanyaan tanpa jawaban ditolak; tanpa kunci tetap jalan", async () => {
  const L = await buatLingkungan();
  for (const k of [{ jenis: "pin", pin: "123" }, { jenis: "tanya", tanya: "Apa?", jawab: "" }]) {
    const d = isiDraf(); d.isi.kunci = k;
    harus(!(await draf(L, d)).ok, "harus ditolak: " + JSON.stringify(k));
  }
  const d = isiDraf(); d.isi.kunci = { jenis: "" };
  const j = await draf(L, d);
  harus(j.ok, "tanpa kunci");
  const b = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first();
  harus(!("kunci" in JSON.parse(b.isi)), "tanpa kunci tidak menyimpan apa pun");
});

await uji("tebakan beruntun dibatasi", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { jenis: "pin", pin: "2410" });
  let terakhir = 0;
  for (let i = 0; i < 13; i++) terakhir = (await L.panggil("/api/buka", { method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.9" },
    body: JSON.stringify({ kode, jawab: "0000" }) })).status;
  sama(terakhir, 429, "tebakan ke-13");
});

/* ═══════════ "Ingetin aku" ═══════════ */
judul("Ingetin aku");

function tglNanti(hari) { const d = new Date(Date.now() + 7 * 3600000 + hari * 86400000); return "2001-" + d.toISOString().slice(5, 10); }

await uji("pemilik bisa minta diingatkan; konfirmasi terkirim; status memberi tahu bisa_ingat", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const s = await (await L.panggil("/api/status?kode=" + p.kode)).json();
  harus(s.bisa_ingat === true, "bisa_ingat");
  const awal = L.catatan.email.length;
  const r = await (await L.panggil("/api/ingat", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: p.kode, token: p.token }) })).json();
  harus(r.ok && r.tanggal === "14 Mei", "jawaban: " + JSON.stringify(r));
  await L.tunggu();
  sama(L.catatan.email.length - awal, 1, "email konfirmasi");
  const row = await L.env.DB.prepare("SELECT * FROM pengingat WHERE kode=?").bind(p.kode).first();
  sama(row.bulan, 5, "bulan"); sama(row.hari, 14, "hari"); sama(row.nama, "Amira", "nama");
  harus(!("tahun" in row), "tahun tidak disimpan");
});

await uji("tanpa token yang benar ditolak", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  sama((await L.panggil("/api/ingat", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: p.kode, token: "salah" }) })).status, 403, "status");
});

await uji("cron: email terkirim tepat 7 hari sebelum, lalu datanya dihapus; hari lain tidak", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  for (const [kode, hari] of [[p.kode, 7], ["lain", 8]]) {
    const t = tglNanti(hari).split("-").map(Number);
    await L.env.DB.prepare("INSERT INTO pengingat(id,kode,email,nama,jenis,bulan,hari,dibuat) VALUES(?,?,?,?,?,?,?,?)")
      .bind("id-" + kode, kode, "pembeli@contoh.id", "Amira", "ultah", t[1], t[2], Date.now()).run();
  }
  const awal = L.catatan.email.length;
  const h = await rawatHarian(L.env);
  sama(h.ingatMomen, 1, "satu pengingat");
  harus(/tinggal 7 hari lagi/.test(L.catatan.email[awal].subject), "subjek");
  sama((await L.env.DB.prepare("SELECT COUNT(*) n FROM pengingat").first()).n, 1, "yang terkirim dihapus");
});

await uji("tautan hapus pengingat bekerja", async () => {
  const L = await buatLingkungan();
  await L.env.DB.prepare("INSERT INTO pengingat(id,kode,email,nama,jenis,bulan,hari,dibuat) VALUES('abc','k','e','n','ultah',1,1,0)").run();
  sama((await L.panggil("/api/ingat/batal?id=abc")).status, 200, "status");
  sama((await L.env.DB.prepare("SELECT COUNT(*) n FROM pengingat").first()).n, 0, "terhapus");
});

/* ═══════════ developer control, promo, perpanjangan, cadangan ═══════════ */
judul("Pengaturan, promo, perpanjangan, cadangan");

async function buatDrafDengan(L, ubah) {
  const d = Object.assign(isiDraf(), ubah || {});
  return (await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) })).json();
}
async function bayarDraf(L, kode) {
  return (await L.panggil("/api/bayar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) })).json();
}

await uji("asal pembeli: sumber.js menebak sumber kunjungan pertama, tanpa bertanya", async () => {
  const vm = await import("node:vm");
  const kode = await readFile(new URL("./sumber.js", import.meta.url), "utf8");
  const jalan = ({ cari = "", ref = "", ua = "Mozilla/5.0", simpan = {} } = {}) => {
    const ls = { getItem: k => simpan[k] ?? null, setItem: (k, v) => { simpan[k] = v; } };
    vm.runInNewContext(kode, { location: { search: cari, host: "foreverse.id" }, document: { referrer: ref },
      navigator: { userAgent: ua }, localStorage: ls, URL, URLSearchParams, JSON, Date });
    return simpan["fv-sumber"] ? JSON.parse(simpan["fv-sumber"]) : null;
  };
  sama(jalan({ cari: "?utm_source=ig&utm_campaign=bio" }).s, "instagram", "utm ig");
  sama(jalan({ cari: "?utm_source=ig&utm_campaign=bio" }).r, "bio", "kampanye ikut");
  sama(jalan({ cari: "?kreator=AMIRA" }).s, "kreator", "tautan kreator");
  sama(jalan({ ref: "https://foreverse.id/?ref=surat", cari: "?ref=surat" }).s, "surat", "dari penutup surat");
  sama(jalan({ ua: "Mozilla/5.0 Instagram 300.0" }).s, "instagram", "peramban Instagram");
  sama(jalan({ ua: "Mozilla/5.0 musical_ly_2023" }).s, "tiktok", "peramban TikTok");
  sama(jalan({ ref: "https://www.google.co.id/" }).s, "google", "Google");
  sama(jalan({ ref: "android-app://com.whatsapp/" }).s, "whatsapp", "WhatsApp Android");
  sama(jalan({ ref: "https://blog.contoh.com/a" }).r, "blog.contoh.com", "situs lain dicatat namanya");
  sama(jalan({}).s, "langsung", "tanpa perujuk");
  sama(jalan({ ref: "https://foreverse.id/template" }), null, "pindah halaman di dalam situs tidak dihitung");
  const simpan = { "fv-sumber": JSON.stringify({ s: "tiktok", r: "", w: Date.now() }) };
  sama(jalan({ cari: "?utm_source=google", simpan }).s, "tiktok", "kunjungan pertama yang diingat (30 hari)");
  const tua = { "fv-sumber": JSON.stringify({ s: "tiktok", r: "", w: Date.now() - 31 * 86400000 }) };
  sama(jalan({ cari: "?utm_source=google", simpan: tua }).s, "google", "lewat 30 hari diganti");
  const src = await readFile(new URL("./pesan.html", import.meta.url), "utf8");
  harus(/fv-sumber/.test(src), "formulir mengirim sumber bersama draf");
  for (const f of ["index.html", "pesan.html", "selesai.html", "kreator.html", "syarat-ketentuan.html", "kebijakan-privasi.html", "functions/momen.js"])
    harus((await readFile(new URL("./" + f, import.meta.url), "utf8")).includes('src="/sumber.js"'), f + " memuat sumber.js");
});

await uji("asal pembeli: tersimpan di pesanan (hanya jenis dikenal) dan muncul di /developer", async () => {
  const L = await buatLingkungan();
  const a = await buatDrafDengan(L, { sumber: { s: "instagram", r: "bio<script>" } });
  await buatDrafDengan(L, { sumber: { s: "hacker'; DROP", r: "" } });
  await buatDrafDengan(L, {});
  const b = await L.env.DB.prepare("SELECT sumber, sumber_rinci FROM pesanan WHERE kode=?").bind(a.kode).first();
  sama(b.sumber, "instagram", "jenis"); sama(b.sumber_rinci, "bioscript", "rincian dibersihkan");
  const d = await admin(L, { aksi: "daftar" });
  sama(d.asal.instagram.masuk, 1, "instagram dihitung"); sama(d.asal.lain.masuk, 1, "jenis asing jadi 'lain'");
  sama(d.asal["tidak diketahui"].masuk, 1, "tanpa sumber");
  harus("sumber" in d.baris[0], "kolom sumber ikut di daftar pesanan");
});

await uji("harga diubah dari /developer: draf baru & DOKU memakai harga baru, notifikasi dicek ke harga itu", async () => {
  const L = await buatLingkungan();
  harus((await admin(L, { aksi: "atur", harga: 20000 })).harga === 20000, "harga tersimpan");
  const info = await (await L.panggil("/api/info")).json();
  sama(info.harga, 20000, "info publik");
  const d = await buatDrafDengan(L);
  sama(d.jumlah, 20000, "jumlah draf");
  const b = await bayarDraf(L, d.kode);
  sama((await L.notifikasi(notifSukses(b.order_id, 15000))).status, 403, "harga lama ditolak");
  sama((await L.notifikasi(notifSukses(b.order_id, 20000))).status, 200, "harga baru diterima");
  sama((await (await L.panggil("/api/status?kode=" + d.kode)).json()).status, "lunas", "lunas");
});

await uji("tema dimatikan: tidak bisa dipesan, muncul di info publik", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", tema_mati: ["bait", "tidak-ada"] });
  const info = await (await L.panggil("/api/info")).json();
  sama(JSON.stringify(info.tema_mati), '["bait"]', "hanya tema sah");
  harus(!(await buatDrafDengan(L)).ok, "draf bait harus ditolak");
  await admin(L, { aksi: "atur", tema_mati: [] });
  harus((await buatDrafDengan(L)).ok, "bisa lagi");
});

await uji("promo persen & rupiah: potongan benar, bisa sampai Rp0, kuota & tanggal berakhir dihormati", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "launch20", jenis: "persen", nilai: 20, kuota: 1 });
  await admin(L, { aksi: "promo_simpan", kode: "GEDE", jenis: "rupiah", nilai: 50000 });
  await admin(L, { aksi: "promo_simpan", kode: "LEWAT", jenis: "rupiah", nilai: 1000, sampai: Date.now() - 1000 });
  const cek = async (k) => (await L.panggil("/api/promo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: k }) })).json();
  const a = await cek("launch-20");
  harus(a.ok && a.potongan === 3000 && a.harga === 12000 && a.total === 12000, "persen: " + JSON.stringify(a));
  const g = await cek("gede");
  sama(g.harga, 0, "potongan sebesar harga → gratis");
  harus(!(await cek("LEWAT")).ok, "promo berakhir ditolak");
  harus(!(await cek("ASAL")).ok, "promo asing ditolak");
  const d = await buatDrafDengan(L, { promo: "LAUNCH20" });
  sama(d.jumlah, 12000, "draf memakai harga promo");
  const b = await bayarDraf(L, d.kode);
  harus(L.catatan.panggilan.some(x => x.badan && x.badan.order && x.badan.order.amount === 12000), "DOKU menagih 12.560");
  await L.notifikasi(notifSukses(b.order_id, 12000)); await L.tunggu();
  const p = (await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "LAUNCH20");
  sama(p.terpakai, 1, "terpakai bertambah saat lunas");
  harus(!(await cek("LAUNCH20")).ok, "kuota 1 habis");
  harus(!(await buatDrafDengan(L, { promo: "ASAL" })).ok, "draf dengan promo asing ditolak");
});

await uji("perpanjangan: info, bayar ke DOKU, notifikasi FP- menambah 2 bulan & kirim email", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await admin(L, { aksi: "atur", harga_perpanjang: 12000 });
  const awal = (await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(p.kode).first()).simpan_sampai;
  const info = await (await L.panggil("/api/perpanjang/info?token=" + p.token)).json();
  harus(info.ok && info.harga === 12000 && info.penerima === "Amira", "info: " + JSON.stringify(info));
  sama((await L.panggil("/api/perpanjang/info?token=salah")).status, 404, "token salah");
  const r = await (await L.panggil("/api/perpanjang", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: p.token }) })).json();
  harus(r.ok && r.order_id.startsWith("FP-"), "tagihan dibuat");
  sama((await L.notifikasi(notifSukses(r.order_id, 15000))).status, 403, "jumlah salah ditolak");
  const nEmail = L.catatan.email.length;
  sama((await L.notifikasi(notifSukses(r.order_id, 12000))).status, 200, "jumlah benar");
  await L.notifikasi(notifSukses(r.order_id, 12000));
  const b = await L.env.DB.prepare("SELECT simpan_sampai,n_panjang FROM pesanan WHERE kode=?").bind(p.kode).first();
  const hari = (b.simpan_sampai - awal) / 86400000;
  harus(hari > 58 && hari < 63, "bertambah ±2 bulan: " + hari);
  sama(b.n_panjang, 1, "dihitung sekali walau notifikasi dobel");
  sama(L.catatan.email.length - nEmail, 1, "satu email konfirmasi");
  harus((await (await L.panggil("/perpanjang/" + p.token)).text()).includes("perpanjang"), "halaman perpanjang tersaji");
});

await uji("email pengingat masa simpan memuat tombol perpanjang", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=? WHERE kode=?").bind(Date.now() + 5 * 86400000, p.kode).run();
  const awal = L.catatan.email.length;
  await rawatHarian(L.env);
  harus(L.catatan.email.slice(awal).some(e => (e.html || "").includes("/perpanjang/" + p.token)), "tombol perpanjang");
});

await uji("cadangan: harian ke R2 (draf tidak ikut), daftar & unduh dari /developer", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await buatDrafDengan(L);
  const h = await rawatHarian(L.env);
  harus(h.cadangan && h.cadangan.nama.startsWith("cadangan/"), "dibuat: " + JSON.stringify(h.cadangan));
  sama(h.cadangan.pesanan, 1, "hanya pesanan lunas");
  const d = await admin(L, { aksi: "cadangan_daftar" });
  sama(d.daftar.length, 1, "terdaftar");
  const u = await admin(L, { aksi: "cadangan" });
  harus(u.data.pesanan.some(x => x.kode === p.kode) && Array.isArray(u.data.promo), "isi unduhan");
});

await uji("aturan 6→2 bulan: pesanan lama yang belum diperpanjang dipendekkan (min. 30 hari), yang diperpanjang tidak", async () => {
  const L = await buatLingkungan();
  const a = await lunaskan(L), b = await lunaskan(L);
  const enamBulan = Date.now() + 170 * 86400000;
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=?, dibayar=? WHERE kode IN (?,?)").bind(enamBulan, Date.now() - 10 * 86400000, a.kode, b.kode).run();
  await L.env.DB.prepare("UPDATE pesanan SET n_panjang=1 WHERE kode=?").bind(b.kode).run();
  await rawatHarian(L.env);
  const ha = ((await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(a.kode).first()).simpan_sampai - Date.now()) / 86400000;
  const hb = ((await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(b.kode).first()).simpan_sampai - Date.now()) / 86400000;
  harus(ha > 45 && ha < 53, "dipendekkan ke 2 bulan sejak bayar: " + ha);
  harus(hb > 165, "yang sudah diperpanjang tidak disentuh: " + hb);
});

/* ═══════════ ketahanan: pulihkan, rawat 15 menit, tutup, sehat, staging ═══════════ */
judul("Ketahanan & staging");
const { rawatSering } = await import("./functions/api/[[jalur]].js");

await uji("pulihkan: cek hanya menghitung, isi menambah yang hilang, cadangan pengaman dibuat dulu", async () => {
  const L = await buatLingkungan();
  const a = await lunaskan(L), b = await lunaskan(L);
  const cad = (await admin(L, { aksi: "cadangan" })).data;
  await L.env.DB.prepare("DELETE FROM pesanan WHERE kode=?").bind(a.kode).run();
  await L.env.DB.prepare("UPDATE pesanan SET email='baru@contoh.id' WHERE kode=?").bind(b.kode).run();
  const c = await admin(L, { aksi: "pulihkan", mode: "cek", data: cad });
  sama(c.laporan.pesanan.belum_ada, 1, "terhitung hilang"); sama(c.laporan.pesanan.ditulis, 0, "cek tidak menulis");
  harus(!(await L.env.DB.prepare("SELECT 1 FROM pesanan WHERE kode=?").bind(a.kode).first()), "masih hilang setelah cek");
  const i = await admin(L, { aksi: "pulihkan", mode: "isi", data: cad });
  harus(i.laporan._cadanganSebelum && i.laporan._cadanganSebelum.includes("sebelum-pulih"), "cadangan pengaman");
  harus(await L.env.DB.prepare("SELECT 1 FROM pesanan WHERE kode=?").bind(a.kode).first(), "kembali");
  sama((await L.env.DB.prepare("SELECT email FROM pesanan WHERE kode=?").bind(b.kode).first()).email, "baru@contoh.id", "isi tidak menimpa");
  await admin(L, { aksi: "pulihkan", mode: "timpa", data: cad });
  harus((await L.env.DB.prepare("SELECT email FROM pesanan WHERE kode=?").bind(b.kode).first()).email !== "baru@contoh.id", "timpa menimpa");
  harus(!(await admin(L, { aksi: "pulihkan", mode: "cek", data: { asal: 1 } })).ok, "berkas asing ditolak");
});

await uji("rawat 15 menit: pembayaran yang notifikasinya hilang tetap dilunasi; email gagal dikirim ulang", async () => {
  const L = await buatLingkungan();
  const p = await buatPesanan(L);
  L.catatan.status[p.faktur] = "SUCCESS";
  sama((await rawatSering(L.env)).lunas, 1, "dilunasi tanpa notifikasi");
  sama((await L.env.DB.prepare("SELECT status FROM pesanan WHERE kode=?").bind(p.kode).first()).status, "lunas", "lunas");
  await L.env.DB.prepare("UPDATE pesanan SET email_terkirim=0 WHERE kode=?").bind(p.kode).run();
  sama((await rawatSering(L.env)).email, 1, "email dikirim ulang");
  sama((await rawatSering(L.env)).email, 0, "tidak dobel");
});

await uji("tutup sementara: pesanan baru ditolak dengan pesan, info publik memuatnya, buka lagi normal", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "tutup", nilai: true, pesan: "Lagi perawatan sebentar." });
  sama((await (await L.panggil("/api/info")).json()).tutup, "Lagi perawatan sebentar.", "info");
  const r = await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(isiDraf()) });
  sama(r.status, 503, "draf ditolak");
  await admin(L, { aksi: "tutup", nilai: false });
  harus((await buatDrafDengan(L)).ok, "buka lagi");
});

await uji("refund & anonimkan: surat mati, isi/kontak hilang, catatan transaksi tetap", async () => {
  const L = await buatLingkungan();
  const a = await lunaskan(L), b = await lunaskan(L);
  await admin(L, { aksi: "refund", kode: a.kode });
  const ra = await L.env.DB.prepare("SELECT status,aktif FROM pesanan WHERE kode=?").bind(a.kode).first();
  harus(ra.status === "refund" && ra.aktif === 0, "refund: " + JSON.stringify(ra));
  await admin(L, { aksi: "anonimkan", kode: b.kode });
  const rb = await L.env.DB.prepare("SELECT isi,email,status,jumlah FROM pesanan WHERE kode=?").bind(b.kode).first();
  harus(rb.isi === "{}" && rb.email === "" && rb.status === "lunas", "anonim: " + JSON.stringify(rb));
});

await uji("/api/sehat 200 saat semua tersambung, 503 kalau kunci hilang; email dihitung per hari", async () => {
  const L = await buatLingkungan();
  sama((await L.panggil("/api/sehat")).status, 200, "sehat");
  await lunaskan(L);
  harus((await admin(L, { aksi: "periksa" })).email_hari_ini >= 1, "terhitung");
  const L2 = await buatLingkungan({ RESEND_API_KEY: "" });
  sama((await L2.panggil("/api/sehat")).status, 503, "tidak sehat");
});

await uji("staging: email ke pemilik bertanda [STAGING], DOKU dipaksa sandbox", async () => {
  const L = await buatLingkungan({ STAGING: "1", EMAIL_PEMILIK: "pemilik@contoh.id", DOKU_MODE: "production" });
  await lunaskan(L);
  harus(L.catatan.email.length > 0, "ada email");
  harus(L.catatan.email.every(e => e.to[0] === "pemilik@contoh.id" && e.subject.startsWith("[STAGING]")), "dialihkan");
  sama(L.catatan.sandbox, true, "sandbox");
  const h = await L.panggil("/");
  harus(/noindex/.test(h.headers.get("x-robots-tag") || ""), "noindex");
  harus((await h.text()).includes("STAGING"), "pita staging");
});

await uji("balasan penerima: dikirim ke email pembeli, tidak disimpan, maks. 3, surat terkunci ditolak", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const kirim = (teks, kode = p.kode, cookie) => L.panggil("/api/balas", { method: "POST",
    headers: Object.assign({ "content-type": "application/json" }, cookie ? { cookie } : {}), body: JSON.stringify({ kode, teks }) });
  const n0 = L.catatan.email.length;
  sama((await kirim("Makasih ya, aku suka banget.")).status, 200, "terkirim");
  const e = L.catatan.email[n0];
  harus(e && e.subject.includes("membalas suratmu") && e.html.includes("aku suka banget"), "email balasan");
  const row = await L.env.DB.prepare("SELECT * FROM pesanan WHERE kode=?").bind(p.kode).first();
  harus(!JSON.stringify(row).includes("aku suka banget"), "isi balasan tidak disimpan");
  sama(row.n_balas, 1, "dihitung");
  await kirim("dua"); await kirim("tiga");
  sama((await kirim("empat")).status, 429, "maks 3");
  sama((await kirim("")).status, 400, "kosong ditolak");
  sama((await kirim("hai", "tidakada12")).status, 404, "kode asing");
  const L2 = await buatLingkungan();
  const k = await lunasBerkunci(L2, { jenis: "pin", pin: "1234" });
  sama((await L2.panggil("/api/balas", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ kode: k, teks: "hai" }) })).status, 403, "terkunci ditolak");
  const h = await (await L.panggil("/s/" + p.kode)).text();
  harus(h.includes("window.fvBalas"), "pembantu disisipkan di surat");
});

await uji("program kreator: kode promo mencatat @kreator, jumlah laku, dan pendapatannya", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "AMIRA10", jenis: "persen", nilai: 10, kreator: "amira.kreator" });
  const d = await buatDrafDengan(L, { promo: "AMIRA10" });
  const b = await bayarDraf(L, d.kode);
  await L.notifikasi(notifSukses(b.order_id, 13500)); await L.tunggu();
  const p = (await admin(L, { aksi: "promo_daftar" })).promo[0];
  harus(p.kreator === "@amira.kreator" && p.laku === 1 && p.pendapatan === 13500, JSON.stringify(p));
});

await uji("metode bayar diatur dari /developer: DANA dibuka dgn biaya 1,5%, ditagih tepat, metode tertutup ditolak", async () => {
  const L = await buatLingkungan();
  harus(!(await admin(L, { aksi: "atur", metode: { QRIS: { aktif: false } } })).ok, "tidak boleh semua tertutup");
  await admin(L, { aksi: "atur", metode: { EMONEY_DANA: { aktif: true, tetap: 0, persen: 1.5 } } });
  const info = await (await L.panggil("/api/info")).json();
  sama(info.metode.map(m => m.kode).join(), "QRIS,EMONEY_DANA", "info publik");
  sama(info.metode[1].biaya, 225, "1,5% dari 15.000 = 225");
  const d = await buatDrafDengan(L);
  const tolak = await L.panggil("/api/bayar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: d.kode, metode: "EMONEY_OVO" }) });
  sama(tolak.status, 503, "OVO belum dibuka");
  const b = await (await L.panggil("/api/bayar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: d.kode, metode: "EMONEY_DANA" }) })).json();
  const pg = L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").pop();
  sama(pg.badan.order.amount, 15225, "jumlah ke DOKU");
  sama(pg.badan.payment.payment_method_types.join(), "EMONEY_DANA", "hanya DANA");
  sama((await L.notifikasi(notifSukses(b.order_id, 15000))).status, 403, "jumlah QRIS ditolak untuk pesanan DANA");
  sama((await L.notifikasi(notifSukses(b.order_id, 15225))).status, 200, "jumlah DANA diterima");
});

const BUKA_EW = { EMONEY_OVO: { aktif: true, tetap: 0, persen: 1.5 }, EMONEY_DANA: { aktif: true, tetap: 0, persen: 1.5 } };
const POSJ = b => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });

await uji("M1: minimum total per metode disaring sesuai total (info, promo), bisa diatur di /developer", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", metode: BUKA_EW });
  const info = await (await L.panggil("/api/info")).json();
  sama(info.metode.map(m => m.kode).join(), "QRIS,EMONEY_DANA,EMONEY_OVO", "harga normal: semua tampil");
  sama(info.metode.find(m => m.kode === "EMONEY_OVO").min, 10000, "min OVO bawaan");
  sama(info.metode.find(m => m.kode === "QRIS").min, 1, "min QRIS bawaan");
  await admin(L, { aksi: "promo_simpan", kode: "SETENGAH", jenis: "persen", nilai: 50 });
  const pr = await (await L.panggil("/api/promo", POSJ({ kode: "SETENGAH" }))).json();
  sama(pr.harga, 7500, "50% dari 15.000");
  sama(pr.metode.map(m => m.kode).join(), "QRIS", "promo 50%: OVO dan DANA tidak tampil");
  await admin(L, { aksi: "atur", metode: Object.assign({}, BUKA_EW, { EMONEY_OVO: { aktif: true, tetap: 0, persen: 1.5, min: 5000 } }) });
  const pr2 = await (await L.panggil("/api/promo", POSJ({ kode: "SETENGAH" }))).json();
  harus(pr2.metode.some(m => m.kode === "EMONEY_OVO"), "minimum OVO diturunkan dari /developer: OVO tampil lagi");
  await admin(L, { aksi: "atur", metode: { QRIS: { aktif: true, tetap: 560, persen: 0, min: 20000 }, EMONEY_OVO: { aktif: false }, EMONEY_DANA: { aktif: false } } });
  sama((await (await L.panggil("/api/info")).json()).metode.length, 0, "total di bawah semua minimum: daftar kosong");
});

await uji("M2: API menolak bayar dengan metode yang minimumnya tidak terpenuhi (pesanan & perpanjangan)", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", metode: BUKA_EW });
  await admin(L, { aksi: "promo_simpan", kode: "SETENGAH", jenis: "persen", nilai: 50 });
  const d = await buatDrafDengan(L, { promo: "SETENGAH" });
  sama(d.jumlah, 7500, "harga promo");
  const r = await L.panggil("/api/bayar", POSJ({ kode: d.kode, metode: "EMONEY_OVO" }));
  sama(r.status, 400, "OVO ditolak");
  const j = await r.json();
  harus(/minimum OVO/.test(j.pesan) && /Rp10\.000/.test(j.pesan) && !/nggak|gak\b/.test(j.pesan), "pesan jelas: " + j.pesan);
  sama(L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").length, 0, "tidak ada panggilan DOKU");
  const ok = await (await L.panggil("/api/bayar", POSJ({ kode: d.kode, metode: "QRIS" }))).json();
  harus(!!ok.order_id, "QRIS tetap bisa");
  /* perpanjangan Rp5.000 + biaya: hanya QRIS */
  const p = await lunaskan(L);
  const info = await (await L.panggil("/api/perpanjang/info?token=" + p.token)).json();
  sama(info.metode.map(m => m.kode).join(), "QRIS", "perpanjangan hanya QRIS");
  sama((await L.panggil("/api/perpanjang", POSJ({ token: p.token, metode: "EMONEY_DANA" }))).status, 400, "DANA ditolak untuk perpanjangan");
  harus(!!(await (await L.panggil("/api/perpanjang", POSJ({ token: p.token }))).json()).order_id, "tanpa pilihan: QRIS");
});

await uji("B2: biaya 0 → total = harga persis di info, promo, bayar, perpanjangan, dan formulir", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", metode: { QRIS: { aktif: true, tetap: 0, persen: 0 }, EMONEY_DANA: { aktif: true, tetap: 0, persen: 0 } } });
  const i = await (await L.panggil("/api/info")).json();
  harus(i.biaya === 0 && i.metode.every(m => m.biaya === 0), "info: " + JSON.stringify(i.metode));
  await admin(L, { aksi: "promo_simpan", kode: "SEPULUH", jenis: "persen", nilai: 10 });
  const pr = await (await L.panggil("/api/promo", POSJ({ kode: "SEPULUH" }))).json();
  harus(pr.total === 13500 && pr.biaya === 0, "promo: " + JSON.stringify(pr));
  const d = await buatDrafDengan(L, {});
  await L.panggil("/api/bayar", POSJ({ kode: d.kode, metode: "EMONEY_DANA" }));
  const c = L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").pop();
  harus(c.badan.order.amount === 15000 && c.badan.order.line_items.length === 1, "DANA: " + JSON.stringify(c.badan.order));
  const p = await lunaskan(L);
  const pi = await (await L.panggil("/api/perpanjang/info?token=" + p.token)).json();
  sama(pi.biaya, 0, "biaya perpanjangan");
  await L.panggil("/api/perpanjang", POSJ({ token: p.token }));
  const cp = L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").pop();
  harus(cp.badan.order.amount === pi.harga && cp.badan.order.line_items.length === 1, "perpanjangan: " + JSON.stringify(cp.badan.order));
  const h = await readFile("pesan.html", "utf8");
  harus(/BIAYA_KINI = 0,/.test(h) && /id="rpTotal">Rp15\.000</.test(h), "formulir awal Rp15.000 tanpa biaya");
  harus(/parentNode\.hidden = gratis \|\| !biayaKini\(\)/.test(h) && /id="termasuk"/.test(h), "baris biaya disembunyikan kalau 0, keterangan 'sudah termasuk' tampil");
  harus(/parentNode\.hidden = HARGA <= 0 \|\| !b;/.test(await readFile("perpanjang.html", "utf8")), "perpanjangan: baris biaya disembunyikan kalau 0");
});

await uji("B3: teks publik tidak lagi menyebut biaya dibebankan ke pembeli; Rp15.000 sudah termasuk semua biaya", async () => {
  for (const f of ["index.html", "syarat-ketentuan.html", "pesan.html", "perpanjang.html", "functions/api/[[jalur]].js"]) {
    const t = await readFile(f, "utf8");
    harus(!/belum termasuk biaya|ada (tambahan )?biaya transaksi|ada tambahan <strong>biaya|bukan biaya transaksi|ditagihkan ke pembeli/i.test(t), f + " masih menyebut biaya untuk pembeli");
  }
  harus(/sudah termasuk semua biaya/.test(await readFile("index.html", "utf8")), "beranda");
  harus(/sudah termasuk semua biaya/.test(await readFile("syarat-ketentuan.html", "utf8")), "syarat & ketentuan");
});

await uji("B4: QRIS di urutan pertama dan terpilih otomatis, e-wallet sesudahnya, VA paling akhir", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", metode: { VIRTUAL_ACCOUNT_BRI: { aktif: true }, EMONEY_LINKAJA: { aktif: true }, EMONEY_OVO: { aktif: true }, EMONEY_DANA: { aktif: true }, QRIS: { aktif: true } } });
  const k = (await (await L.panggil("/api/info")).json()).metode.map(m => m.kode);
  sama(k.join(), "QRIS,EMONEY_DANA,EMONEY_OVO,EMONEY_LINKAJA,VIRTUAL_ACCOUNT_BRI", "urutan");
  const d = await buatDrafDengan(L, {});
  await L.panggil("/api/bayar", POSJ({ kode: d.kode }));
  const c = L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").pop();
  sama(JSON.stringify(c.badan.payment.payment_method_types), '["QRIS"]', "tanpa pilihan → QRIS");
  harus(/METODE_PILIH = METODE\[0\] \|\| null/.test(await readFile("pesan.html", "utf8")), "formulir memilih metode pertama");
});

await uji("W1: perpanjangan di bawah minimum tidak menyuruh mengganti kode promo", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await admin(L, { aksi: "atur", metode: { QRIS: { aktif: true, tetap: 0, persen: 0, min: 20000 } } });
  for (const badanP of [{ token: p.token }, { token: p.token, metode: "QRIS" }]) {
    const r = await L.panggil("/api/perpanjang", POSJ(badanP));
    sama(r.status, 400, "ditolak");
    const j = await r.json();
    harus(!/promo/i.test(j.pesan) && /WhatsApp 0895-1238-5393/.test(j.pesan), "pesan: " + j.pesan);
  }
});

await uji("W2: semua metode mati → 503 'Pembayaran sedang tidak tersedia' (pesanan & perpanjangan)", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const d = await buatDrafDengan(L, {});
  /* /developer menolak menyimpan tanpa metode, jadi keadaan ini dibuat langsung di D1 (mis. pengaturan lama/rusak) */
  await L.env.DB.prepare("INSERT OR REPLACE INTO pengaturan(kunci,nilai) VALUES('metode',?)").bind(JSON.stringify({ QRIS: { aktif: false } })).run();
  for (const [alamat, isi] of [["/api/bayar", { kode: d.kode }], ["/api/bayar", { kode: d.kode, metode: "QRIS" }], ["/api/perpanjang", { token: p.token }]]) {
    const r = await L.panggil(alamat, POSJ(isi));
    sama(r.status, 503, alamat + " status");
    const j = await r.json();
    harus(/Pembayaran sedang tidak tersedia/.test(j.pesan) && !/promo/i.test(j.pesan), "pesan: " + j.pesan);
  }
});

await uji("M3: promo 100% gratis tanpa DOKU; promo persen mengikuti persentasenya tanpa batas bawah", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "PENUH", jenis: "persen", nilai: 100 });
  await admin(L, { aksi: "promo_simpan", kode: "HAMPIR", jenis: "persen", nilai: 95 });
  sama((await (await L.panggil("/api/promo", POSJ({ kode: "HAMPIR" }))).json()).harga, 750, "95%: Rp750, tidak dinaikkan ke Rp1.000");
  const d = await buatDrafDengan(L, { promo: "PENUH" });
  sama(d.jumlah, 0, "gratis");
  const b = await (await L.panggil("/api/bayar", POSJ({ kode: d.kode, metode: "EMONEY_OVO" }))).json();
  harus(b.gratis && b.sudah, "langsung jadi");
  sama(L.catatan.panggilan.filter(x => x.jalur === "/checkout/v1/payment").length, 0, "tanpa DOKU");
});

await uji("M4: formulir menyaring metode sesuai total dan memberi pesan kalau tidak ada yang tersisa", async () => {
  const h = await readFile("pesan.html", "utf8");
  harus(/function saringMetode\(\)/.test(h) && /m\.min/.test(h), "penyaringan di formulir");
  harus(/di bawah batas minimum semua metode/.test(h), "pesan saat kosong");
  const pj = await readFile("perpanjang.html", "utf8");
  harus(/kurang_min/.test(pj), "pesan di halaman perpanjangan");
  harus(/class="isian rp mMin"/.test(await readFile("developer.html", "utf8")), "kolom minimum di /developer");
});

await uji("kreator: kode referral tanpa potongan + komisi 20%, saldo berkurang setelah dicatat dibayar", async () => {
  const L = await buatLingkungan();
  harus(!(await admin(L, { aksi: "promo_simpan", kode: "TANPA", jenis: "rupiah", nilai: 0 })).ok, "nilai 0 tanpa kreator ditolak");
  harus((await admin(L, { aksi: "promo_simpan", kode: "ADRIEL", jenis: "rupiah", nilai: 0, kreator: "@adriel.kreator", komisi: 20 })).ok, "referral");
  const d = await buatDrafDengan(L, { promo: "ADRIEL" });
  sama(d.jumlah, 15000, "harga biasa");
  const b = await bayarDraf(L, d.kode);
  await L.notifikasi(notifSukses(b.order_id, 15000)); await L.tunggu();
  let p = (await admin(L, { aksi: "promo_daftar" })).promo[0];
  harus(p.komisi_total === 3000 && p.komisi_sisa === 3000, JSON.stringify(p));
  await admin(L, { aksi: "komisi_bayar", kode: "ADRIEL", jumlah: 3000 });
  p = (await admin(L, { aksi: "promo_daftar" })).promo[0];
  sama(p.komisi_sisa, 0, "lunas");
});

await uji("gratis: harga Rp0 / promo 100% langsung lunas tanpa DOKU; perpanjangan Rp0 langsung bertambah", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "GRATIS100", jenis: "persen", nilai: 100, kreator: "@kreator.uji", komisi: 10 });
  const d = await buatDrafDengan(L, { promo: "GRATIS100" });
  sama(d.jumlah, 0, "harga jadi 0");
  const nDoku = L.catatan.panggilan.length;
  const b = await bayarDraf(L, d.kode);
  harus(b.ok && b.sudah && b.gratis, JSON.stringify(b));
  sama(L.catatan.panggilan.length, nDoku, "tidak memanggil DOKU");
  const row = await L.env.DB.prepare("SELECT status,total,metode,token FROM pesanan WHERE kode=?").bind(d.kode).first();
  harus(row.status === "lunas" && row.total === 0 && row.metode === "GRATIS", JSON.stringify(row));
  sama((await admin(L, { aksi: "promo_daftar" })).promo[0].komisi_total, 0, "komisi 0 untuk surat gratis");
  harus((await admin(L, { aksi: "atur", harga: 0, harga_perpanjang: 0 })).harga === 0, "harga 0 boleh");
  harus(!(await admin(L, { aksi: "atur", harga: 500 })).ok, "Rp500 ditolak");
  sama((await (await L.panggil("/api/info")).json()).biaya, 0, "biaya 0 saat gratis");
  const s0 = row && (await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(d.kode).first()).simpan_sampai;
  const pj = await (await L.panggil("/api/perpanjang", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: row.token }) })).json();
  harus(pj.ok && pj.gratis, JSON.stringify(pj));
  harus((await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(d.kode).first()).simpan_sampai > s0, "bertambah");
});

await uji("halaman momen untuk Google: teks lengkap dari server, FAQ terstruktur, tema mati disembunyikan, sitemap", async () => {
  const L = await buatLingkungan();
  const r = await L.panggil("/ulang-tahun");
  sama(r.status, 200, "ada");
  const h = await r.text();
  harus(h.includes("Kado ulang tahun yang bisa dia mainkan") && h.includes('"@type":"FAQPage"') && h.includes('rel="canonical" href="https://foreverse.id/ulang-tahun"'), "isi");
  harus(h.includes("Kado Riang") && !/noindex/.test(r.headers.get("x-robots-tag") || ""), "terindeks");
  await admin(L, { aksi: "atur", tema_mati: ["kado-riang"] });
  harus(!(await (await L.panggil("/ulang-tahun")).text()).includes("Kado Riang"), "tema mati hilang");
  for (const s of ["anniversary", "ldr", "wisuda", "surat-cinta", "ajak-kencan", "nyatakan-perasaan", "cepat-sembuh", "lamaran"])
    sama((await L.panggil("/" + s)).status, 200, s);
  const sm = await readFile(new URL("./sitemap.xml", import.meta.url), "utf8");
  harus(sm.includes("https://foreverse.id/lamaran"), "sitemap");
});

await uji("tata letak: /tema/<id> disajikan, katalog & halaman tema ada, formulir 5 langkah", async () => {
  const L = await buatLingkungan();
  const idx = await readFile(new URL("./index.html", import.meta.url), "utf8");
  harus(/data-hal="tema"/.test(idx) && /id="tmPakai"/.test(idx) && /id="momenGrid"/.test(idx), "bagian beranda & tema");
  harus(!/class="strip"|class="why"/.test(idx), "bagian ganda sudah dihapus");
  const sm = await readFile(new URL("./sitemap.xml", import.meta.url), "utf8");
  harus(sm.includes("https://foreverse.id/tema/kado-riang") && sm.includes("https://foreverse.id/tema/pemutaran-perdana"), "sitemap tema");
  const ps = await readFile(new URL("./pesan.html", import.meta.url), "utf8");
  harus(/id="wizard"/.test(ps) && (ps.match(/data-ke="[1-5]"><span class="wn">/g) || []).length === 5, "5 langkah");
  harus(!/buka-pv|bukaPv/.test(ps), "tombol pratinjau mengambang sudah dihapus");
  harus(/#form\[data-langkah="5"\] ~ \.sisi\{display:block/.test(ps), "layar sempit: pratinjau hanya di langkah terakhir");
  harus(!/scrollIntoView\(\{ behavior:"smooth", block:"start" \}\)/.test(ps) && /window\.scrollTo\(0, Math\.max\(0, y\)\)/.test(ps), "pindah langkah selalu mulai dari atas");
  harus(/\.hal-tema \.phone\{width:clamp\(/.test(idx), "ponsel contoh mengikuti tinggi layar");
  harus(/keLangkahDari\(pertama\)/.test(ps), "galat membuka langkahnya");
  sama((await L.panggil("/tema/kado-riang")).status, 200, "/tema/<id> disajikan");
  sama((await L.panggil("/template")).status, 200, "/template");
  const mo = await (await L.panggil("/ulang-tahun")).text();
  harus(mo.includes('class="nav"') && mo.includes('href="/tema/kado-riang"') && mo.includes("/bantuan.js"), "halaman momen pakai menu yang sama");
});

/* ═══════════ uji coba HP 15-11-2026: suara, seretan, zoom, email ═══════════ */
judul("Dasar tema, musik, dan email surat jadi");

const MESIN_TEMA = ["surat", "kado-riang", "langit-harapan", "kapal-botol", "zona-waktu", "loker-terakhir", "confess-kunang",
  "getwell-365", "pasar-malam", "lewat-duluan", "kasus-pengirim", "rekonstruksi", "rumah-contoh", "kotak-musik", "garis-finis",
  "stasiun-terakhir", "rumah-menyala", "hitung-mundur", "pabrik-cokelat", "malam-takbiran", "herbarium", "celengan", "koper", "gembok", "toko-bunga", "kalender-kita", "buku-kita", "kapsul-waktu", "balon-huruf", "rekap-umurmu", "mesin-capit", "bangku-belakang", "komputer-lama", "sampai-ketemu", "selamanya", "episode-kita", "lukis", "seserahan", "kunci-cadangan", "pesawat", "jemuran", "bekal", "cangkir", "tanaman", "titipan", "bubur", "pengumuman", "tumpeng", "payung", "meja-dua", "prosesi", "edisi-kamu", "studio", "persembahan", "radio", "sulam", "pemutaran-perdana"];
const berkasTema = m => [m + ".html", (m === "surat" ? "bait" : m) + "-demo.html"];

await uji("semua tema (mesin & demo) memuat tema-dasar.js sebelum skripnya sendiri, layar terkunci dari zoom", async () => {
  for (const m of MESIN_TEMA) for (const b of berkasTema(m)) {
    const h = await readFile(new URL("./" + b, import.meta.url), "utf8");
    const dasar = h.indexOf('<script src="/tema-dasar.js'), skrip = h.indexOf("<script>");
    harus(dasar > -1 && dasar < skrip, b + ": tema-dasar.js harus dimuat sebelum skrip tema");
    harus(/<meta name="viewport" content="[^"]*maximum-scale=1, user-scalable=no[^"]*">/.test(h), b + ": viewport belum terkunci");
    harus(!/AC\.state\s*===\s*'suspended'\)\s*AC\.resume/.test(h), b + ": ac() menghidupkan suara walau sedang dibisukan");
  }
  const d = await readFile(new URL("./tema-dasar.js", import.meta.url), "utf8");
  harus(/touch-action:pan-x pan-y/.test(d) && /NotAllowedError/.test(d) && /pointercancel/.test(d) && /visibilitychange/.test(d), "tema-dasar.js: zoom, suara, seretan, jeda");
});

await uji("tidak ada tema yang diam: setiap mesin memulai musiknya, dan punya kotak musik bawaan", async () => {
  for (const m of MESIN_TEMA) for (const b of berkasTema(m)) {
    const h = await readFile(new URL("./" + b, import.meta.url), "utf8");
    harus(/\b(MU\.play|MU\.main|F\.music\.play)\(\)/.test(h), b + ": musik tidak pernah dimulai");
    harus(/function (musicBox|kotakMusik)\(/.test(h), b + ": tidak ada kotak musik bawaan");
  }
});

await uji("Bait: benda yang dipindah ke <body> saat diseret menangkap pointer lagi", async () => {
  for (const b of ["surat.html", "bait-demo.html"]) {
    const h = await readFile(new URL("./" + b, import.meta.url), "utf8");
    harus(/document\.body\.appendChild\(x\); try\{ x\.setPointerCapture\(e\.pointerId\)/.test(h), b + ": timbangan");
    harus(/document\.body\.appendChild\(p\); try\{ p\.setPointerCapture\(e\.pointerId\)/.test(h), b + ": perangko");
  }
});

await uji("formulir: contoh musik bawaan memakai nada & tempo yang sama dengan mesin tiap tema", async () => {
  const ps = await readFile(new URL("./pesan.html", import.meta.url), "utf8");
  const blok = ps.slice(ps.indexOf("var KOTAK_MUSIK = {"), ps.indexOf("};", ps.indexOf("var KOTAK_MUSIK = {")) + 1).replace("var KOTAK_MUSIK = ", "");
  const K = new Function("return " + blok)();
  const angka = s => s.split(",").map(x => +x.trim());
  for (const m of MESIN_TEMA) {
    const id = m === "surat" ? "bait" : m, h = await readFile(new URL("./" + m + ".html", import.meta.url), "utf8");
    const f = h.slice(h.search(/function (musicBox|kotakMusik)\(/)); const k = K[id] || K._;
    let nada, jeda;
    const pola = f.match(/pola = \[([-\d, ]+)\]/);
    if (pola) { const dasar = +f.match(/ping\((\d+) \+ pola/)[1]; nada = angka(pola[1]).map(x => x + dasar); jeda = +f.match(/tNext \+= ([.\d]+)/)[1]; }
    else { nada = angka(f.match(/(?:notes|not) ?= ?\[([\d, ]+)\]/)[1]); jeda = +f.match(/\b(?:step|st) ?= ?([.\d]+)/)[1]; }
    sama(JSON.stringify(k.nada), JSON.stringify(nada), id + ": nada");
    sama(k.jeda, jeda, id + ": tempo");
  }
  harus(/id="cobaMusik"/.test(ps), "tombol dengarkan musik bawaan");
});

await uji("email surat jadi: kode QR disorot dulu, empat tautan berlabel (untuk dia / hanya untuk kamu), tanggal, dan versi teks", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const e = L.catatan.email[0];
  const b = { token: p.token };
  for (const u of ["/s/" + p.kode, "/selesai?kode=" + p.kode + "#qr", "/edit/" + b.token, "/perpanjang/" + b.token])
    harus(e.html.includes(u) && e.text.includes(u), "tautan " + u);
  harus((e.html.match(/· Untuk dikirim ke /g) || []).length === 2 && (e.html.match(/Hanya untuk kamu/g) || []).length === 2, "label tiap tautan");
  harus(e.html.indexOf("#qr") < e.html.indexOf("/s/" + p.kode) && e.text.indexOf("#qr") < e.text.indexOf("/s/" + p.kode), "kode QR berbentuk hati disorot lebih dulu");
  harus(e.html.indexOf("/s/" + p.kode) < e.html.indexOf("/edit/" + b.token), "tautan surat lebih dulu daripada tautan edit");
  harus(/sampai <strong>\d+ \w+ \d{4}<\/strong>/.test(e.html), "tanggal batas tertulis");
  harus(!/—|nggak|\bgak\b/.test(e.html + e.text), "aturan teks Foreverse");
});

await uji("pembayaran berhasil: pemilik dapat satu email (nominal, tema, faktur), walau notifikasi DOKU dobel", async () => {
  const L = await buatLingkungan({ EMAIL_PEMILIK: "pemilik@foreverse.id" });
  const p = await buatPesanan(L);
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  await L.notifikasi(notifSukses(p.faktur)); await L.tunggu();
  const ke = L.catatan.kasir;
  sama(ke.length, 1, "email ke pemilik");
  sama(ke[0].to[0], "pemilik@foreverse.id", "alamat pemilik");
  harus(/^Pembayaran masuk Rp/.test(ke[0].subject), "subjek: " + ke[0].subject);
  harus(ke[0].html.includes(p.kode) && ke[0].html.includes(p.faktur) && /Pembayaran berhasil/.test(ke[0].html), "isi");
  harus(!ke[0].html.includes("pembeli@contoh.id") && !ke[0].text.includes("pembeli@contoh.id"), "tidak memuat email pembeli");
  sama(L.catatan.email.length, 1, "email surat jadi ke pembeli tetap satu");
});

await uji("perpanjangan berhasil juga dikabarkan ke pemilik, sekali", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const r = await (await L.panggil("/api/perpanjang", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: p.token }) })).json();
  harus(r.ok && r.order_id.startsWith("FP-"), "perpanjang: " + JSON.stringify(r).slice(0, 120));
  const pj = await L.env.DB.prepare("SELECT total FROM perpanjangan WHERE order_id=?").bind(r.order_id).first();
  await L.notifikasi(notifSukses(r.order_id, pj.total)); await L.tunggu();
  await L.notifikasi(notifSukses(r.order_id, pj.total)); await L.tunggu();
  sama(L.catatan.kasir.length, 2, "satu untuk surat, satu untuk perpanjangan");
  harus(/Perpanjangan masa simpan/.test(L.catatan.kasir[1].subject), "subjek perpanjangan");
});

await uji("situs seragam: semua halaman memuat huruf yang sama dan tanda merek resmi (logo + foreverse)", async () => {
  const STD = "family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;1,9..144,400&family=Plus+Jakarta+Sans:wght@400;500;600;700";
  for (const f of ["index.html", "pesan.html", "selesai.html", "perpanjang.html", "developer.html", "kreator.html", "syarat-ketentuan.html", "kebijakan-privasi.html", "functions/momen.js"]) {
    const h = await readFile(new URL("./" + f, import.meta.url), "utf8");
    harus(h.includes(STD), f + ": set huruf berbeda");
    if (!f.startsWith("functions")) harus(/foreverse-logo\.png/.test(h), f + ": logo resmi tidak dipakai");
    harus(!/M32 30c-5-5-11-8-11-14/.test(h), f + ": masih memakai tanda lama berhati coral");
  }
});

/* ═══════════ audit keamanan pra-Production (03-11-2026) ═══════════ */
judul("Audit keamanan");

await uji("C1: cadangan database di R2 tidak bisa dibuka lewat /f/, foto pesanan tetap bisa", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await admin(L, { aksi: "cadangan_sekarang" });
  const daftar = (await admin(L, { aksi: "cadangan_daftar" })).daftar || [];
  harus(daftar.length > 0, "cadangan tidak terbuat");
  for (const c of daftar) sama((await L.panggil("/f/" + c.nama)).status, 404, c.nama);
  sama((await L.panggil("/f/cadangan/../cadangan/x.json")).status, 404, "jalan memutar");
  const isi = (await (await L.panggil("/api/surat?kode=" + p.kode)).json()).isi;
  sama((await L.panggil(isi.foto[0].src)).status, 200, "foto pesanan");
});

await uji("M1: tebakan kunci dibatasi per surat walau IP berganti-ganti", async () => {
  const L = await buatLingkungan();
  const kode = await lunasBerkunci(L, { jenis: "pin", pin: "2410" });
  const coba = (jawab, i) => L.panggil("/api/buka", { method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "10.0.0." + i },
    body: JSON.stringify({ kode, jawab }) });
  for (let i = 0; i < 10; i++) sama((await coba(String(1000 + i), i)).status, 401, "tebakan salah ke-" + (i + 1));
  sama((await coba("2410", 99)).status, 429, "PIN benar pun ditahan setelah 10 salah, dari IP baru");
  await L.env.DB.prepare("UPDATE laju SET sampai=0 WHERE kunci=?").bind("salahkunci:" + kode).run();
  sama((await coba("2410", 100)).status, 200, "terbuka lagi setelah satu jam");
});

await uji("M2: menebak kode surat dihentikan setelah 20 kali meleset, penerima sungguhan tidak tertahan", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const ip = { headers: { "cf-connecting-ip": "10.9.9.9" } };
  for (let i = 0; i < 20; i++) sama((await L.panggil("/s/zzzz" + (2000 + i), ip)).status, 404, "meleset ke-" + (i + 1));
  sama((await L.panggil("/s/" + p.kode, ip)).status, 429, "/s/ ditahan");
  sama((await L.panggil("/api/surat?kode=" + p.kode, ip)).status, 429, "/api/surat ditahan");
  sama((await L.panggil("/api/status?kode=" + p.kode, ip)).status, 429, "/api/status ditahan");
  const lain = { headers: { "cf-connecting-ip": "10.1.1.1" } };
  for (let i = 0; i < 40; i++) sama((await L.panggil("/s/" + p.kode, lain)).status, 200, "buka ke-" + (i + 1));
});

await uji("login /developer: 5 kali salah dari satu IP dikunci 15 menit, IP lain tetap bisa", async () => {
  const L = await buatLingkungan();
  const masuk = (sandi, ip) => L.panggil("/api/developer", { method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify({ sandi, aksi: "periksa" }) });
  for (let i = 0; i < 5; i++) sama((await masuk("tebak" + i, "10.7.7.7")).status, 401, "salah ke-" + (i + 1));
  const r = await masuk(KUNCI.ADMIN_PASSWORD, "10.7.7.7");
  sama(r.status, 429, "password benar pun ditahan selama terkunci");
  harus(/menit lagi/.test((await r.json()).pesan || ""), "pesan menyebut berapa menit");
  sama((await masuk(KUNCI.ADMIN_PASSWORD, "10.7.7.8")).status, 200, "IP lain tidak ikut terkunci");
  await L.env.DB.prepare("UPDATE laju SET sampai=0 WHERE kunci LIKE 'admin:%'").run();
  sama((await masuk(KUNCI.ADMIN_PASSWORD, "10.7.7.7")).status, 200, "terbuka lagi setelah 15 menit");
  const sisa = await L.env.DB.prepare("SELECT kunci FROM laju WHERE kunci LIKE 'admin:%' AND sampai>0").all();
  sama(sisa.results.length, 0, "berhasil masuk menghapus hitungan");
});

await uji("L1: notifikasi DOKU serentak hanya melunasi sekali — satu email, promo terpakai sekali", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "SERENTAK", jenis: "rupiah", nilai: 1000, kuota: 5 });
  const d = await buatDrafDengan(L, { promo: "SERENTAK" });
  const b = await bayarDraf(L, d.kode);
  /* tiru balapan: permintaan kedua & ketiga membaca baris SEBELUM yang pertama
     menulis "lunas" — pembacaan awal selalu melihat status draf */
  const asli = L.env.DB.prepare.bind(L.env.DB);
  L.env.DB.prepare = (sql) => {
    const st = asli(sql);
    if (sql === "SELECT * FROM pesanan WHERE kode=?") {
      const bind = st.bind.bind(st);
      st.bind = (...a) => { const x = bind(...a); const first = x.first.bind(x);
        x.first = async () => { const r = await first(); return r && { ...r, status: "draf" }; }; return x; };
    }
    return st;
  };
  for (let i = 0; i < 3; i++) { await L.notifikasi(notifSukses(b.order_id, d.jumlah)); await L.tunggu(); }
  sama(L.catatan.email.filter(e => /sudah jadi/.test(e.subject)).length, 1, "email surat jadi");
  sama((await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "SERENTAK").terpakai, 1, "terpakai");
});

await uji("P2: kuota promo dipesan atomik saat bayar, pembayaran kedua tidak bisa melewati kuota", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "promo_simpan", kode: "SATU", jenis: "rupiah", nilai: 2000, kuota: 1 });
  const d1 = await buatDrafDengan(L, { promo: "SATU" }), d2 = await buatDrafDengan(L, { promo: "SATU" });
  harus(d1.ok && d2.ok, "dua draf sama-sama dapat harga promo sebelum bayar");
  const terpakai = async () => (await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "SATU").terpakai;
  const [b1, b2] = await Promise.all([bayarDraf(L, d1.kode), bayarDraf(L, d2.kode)]);
  harus(!!b1.order_id !== !!b2.order_id, "tepat satu pembayaran lolos: " + JSON.stringify([b1, b2]));
  const kalah = b1.order_id ? b2 : b1, menang = b1.order_id ? b1 : b2, kodeMenang = b1.order_id ? d1.kode : d2.kode;
  harus(!kalah.ok && /promo/i.test(kalah.pesan || ""), "yang kalah diminta mengisi ulang tanpa promo");
  sama(await terpakai(), 1, "jatah dipesan saat bayar");
  await bayarDraf(L, kodeMenang); sama(await terpakai(), 1, "bayar diulang tidak memesan jatah lagi");
  await L.notifikasi(notifSukses(menang.order_id, d1.jumlah)); await L.tunggu();
  sama(await terpakai(), 1, "lunas tidak menambah lagi");
  /* jatah draf yang tidak pernah dibayar dilepas saat drafnya dibersihkan */
  await admin(L, { aksi: "promo_simpan", kode: "DUA", jenis: "rupiah", nilai: 2000, kuota: 1 });
  const d3 = await buatDrafDengan(L, { promo: "DUA" }); await bayarDraf(L, d3.kode);
  sama((await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "DUA").terpakai, 1, "DUA dipesan");
  await L.env.DB.prepare("UPDATE pesanan SET dibuat=0 WHERE kode=?").bind(d3.kode).run();
  await rawatHarian(L.env);
  sama((await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "DUA").terpakai, 0, "jatah dilepas");
});

await uji("Q1: jatah promo tidak tertahan kalau metode ditolak atau DOKU galat", async () => {
  const L = await buatLingkungan();
  await admin(L, { aksi: "atur", metode: { EMONEY_OVO: { aktif: true, tetap: 0, persen: 1.5 } } });
  await admin(L, { aksi: "promo_simpan", kode: "TIGA", jenis: "persen", nilai: 50, kuota: 3 });
  const terpakai = async () => (await admin(L, { aksi: "promo_daftar" })).promo.find(x => x.kode === "TIGA").terpakai;
  const d = await buatDrafDengan(L, { promo: "TIGA" });
  const r = await L.panggil("/api/bayar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: d.kode, metode: "EMONEY_OVO" }) });
  sama(r.status, 400, "OVO di bawah minimum ditolak");
  sama(await terpakai(), 0, "metode ditolak: jatah tidak terpakai");
  const fAsli = globalThis.fetch;
  globalThis.fetch = async (u, o) => /checkout/.test(String(u)) ? new Response("{}", { status: 500 }) : fAsli(u, o);
  try { harus(!(await bayarDraf(L, d.kode)).ok, "DOKU galat"); } finally { globalThis.fetch = fAsli; }
  sama(await terpakai(), 0, "DOKU galat: jatah dikembalikan");
  harus(!!(await bayarDraf(L, d.kode)).order_id, "bayar ulang berhasil");
  sama(await terpakai(), 1, "jatah dipesan sekali");
});

/* Keputusan Morfhi 3 Des: melodi tidak wajib unik, satu pola melodi paling banyak dipakai 2 tema
   (pola = jarak antar nada, jadi melodi yang ditransposisi dihitung sama). */
function polaMelodiLebihDari2(h) {
  const blok = h.slice(h.indexOf("KOTAK_MUSIK"));
  const pakai = {};
  for (const [, t, n] of blok.matchAll(/"([a-z0-9-]+)":\s*\{\s*nada:\[([\d,\s]+)\]/g)) {
    const a = n.split(",").map(Number), k = a.slice(1).map((x, i) => x - a[i]).join(",");
    (pakai[k] = pakai[k] || []).push(t);
  }
  return { jumlahTema: Object.values(pakai).flat().length, lebih: Object.values(pakai).filter(x => x.length > 2) };
}
await uji("M5: tidak ada pola melodi bawaan yang dipakai lebih dari 2 tema", async () => {
  const h = await readFile("pesan.html", "utf8");
  const { jumlahTema, lebih } = polaMelodiLebihDari2(h);
  harus(jumlahTema >= 30, "melodi terbaca: " + jumlahTema);
  /* temuan audit M6 (4 Des): tema yang tidak tercantum di KOTAK_MUSIK memutar melodi "_".
     Hitung juga mereka, karena itu melodi yang benar-benar diputar. */
  const tercantum = new Set([...h.matchAll(/"([a-z0-9-]+)":\s*\{\s*nada:/g)].map(x => x[1]));
  const pakaiBawaan = MESIN_TEMA.map(m => m === "surat" ? "bait" : m).filter(id => !tercantum.has(id));
  harus(pakaiBawaan.length <= 2, "melodi bawaan \"_\" diputar " + pakaiBawaan.length + " tema (maks. 2): " + pakaiBawaan.join(", "));
  harus(!lebih.length, "pola dipakai > 2 tema: " + lebih.map(x => x.join("+")).join("; "));
  /* penjaga: tiga tema dengan pola yang sama harus tertangkap */
  const uji3 = 'KOTAK_MUSIK = { "a": { nada:[60,62,64] }, "b": { nada:[65,67,69] }, "c": { nada:[50,52,54] }, "d": { nada:[60,59,57] } }';
  sama(polaMelodiLebihDari2(uji3).lebih.length, 1, "tiga tema sepola tertangkap");
});

await uji("X2: berkas unggahan /f/ tetap ber-CSP sandbox + nosniff lewat worker", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const isi = (await (await L.panggil("/api/surat?kode=" + p.kode)).json()).isi;
  const r = await L.panggil(isi.foto[0].src);
  sama(r.status, 200, "foto terbuka");
  sama(r.headers.get("content-security-policy"), "default-src 'none'; sandbox", "CSP sandbox tidak ditimpa");
  sama(r.headers.get("x-content-type-options"), "nosniff", "nosniff");
  const umum = (await L.panggil("/")).headers.get("content-security-policy") || "";
  harus(/script-src 'self'/.test(umum) && !/sandbox/.test(umum), "CSP halaman biasa tetap yang umum");
});

await uji("L3: teks pembeli berisi tag skrip tidak bisa keluar dari blok data tema", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kado-riang");
  d.isi.surat[0] = "<!--<script>alert(1)</script>";
  d.isi.pengirim = "Adriel</script><b>";
  const r = await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) });
  const j = await r.json(); harus(j.ok, JSON.stringify(j));
  const b = await bayarDraf(L, j.kode);
  await L.notifikasi(notifSukses(b.order_id)); await L.tunggu();
  const h = await (await L.panggil("/s/" + j.kode)).text();
  const blok = h.match(/<script id="foreverse-data" type="application\/json">\n([\s\S]*?)\n<\/script>/);
  harus(blok, "blok data hilang");
  harus(!blok[1].includes("<"), "ada '<' mentah di blok data");
  sama(JSON.parse(blok[1]).surat[0], "<!--<script>alert(1)</script>", "teks tetap persis apa adanya");
});

await uji("L2: galat internal & jawaban mentah DOKU tidak sampai ke klien, pesan validasi tetap", async () => {
  const L = await buatLingkungan();
  const d = isiDraf(); d.isi.penerima = "";
  sama((await (await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) })).json()).pesan,
    "Nama penerima belum diisi.", "pesan validasi");
  const asli = L.env.DB.prepare.bind(L.env.DB);
  L.env.DB.prepare = (sql) => { if (/FROM pesanan WHERE kode=\?/.test(sql) && /tema,isi,status,aktif FROM/.test(sql)) throw new Error("D1_ERROR: no such column: rahasia_internal"); return asli(sql); };
  const r = await L.panggil("/api/surat?kode=abcdefghjk");
  const t = await r.text();
  sama(r.status, 500, "status");
  harus(!/D1_ERROR|rahasia_internal/.test(t), "galat internal bocor: " + t);
  L.env.DB.prepare = asli;
  const fAsli = globalThis.fetch;
  globalThis.fetch = async (u, o) => /checkout/.test(String(u))
    ? new Response(JSON.stringify({ error_messages: ["INTERNAL-DETAIL-XYZ"] }), { status: 400 }) : fAsli(u, o);
  try {
    const dr = await buatDrafDengan(L, {});
    const b = await bayarDraf(L, dr.kode);
    harus(!b.ok && !JSON.stringify(b).includes("INTERNAL-DETAIL-XYZ"), "jawaban DOKU bocor: " + JSON.stringify(b));
  } finally { globalThis.fetch = fAsli; }
});

await uji("L5: permintaan raksasa ditolak 413 sebelum diproses; draf ukuran wajar tetap diterima", async () => {
  const L = await buatLingkungan();
  const d = isiDraf();
  d.foto = [{ data: "data:image/jpeg;base64," + "A".repeat(33 * 1024 * 1024), mime: "image/jpeg" }];
  const r = await L.panggil("/api/draf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) });
  sama(r.status, 413, "badan 33 MB");
  const n = (await L.env.DB.prepare("SELECT COUNT(*) n FROM pesanan").first()).n;
  sama(n, 0, "tidak ada draf tersimpan");
  harus((await buatDrafDengan(L, {})).ok, "draf biasa");
});

await uji("L6a: password /developer dibandingkan waktu-konstan (samaAman), salah tetap 401", async () => {
  const src = await readFile(new URL("./functions/api/[[jalur]].js", import.meta.url), "utf8");
  harus(/samaAman\(teks\(badan\.sandi, 200\), env\.ADMIN_PASSWORD\)/.test(src) && !/badan\.sandi, 200\) !==/.test(src), "masih memakai !==");
  const L = await buatLingkungan();
  const r = await L.panggil("/api/developer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sandi: KUNCI.ADMIN_PASSWORD + "x", aksi: "periksa" }) });
  sama(r.status, 401, "salah");
  harus((await admin(L, { aksi: "periksa" })).ok, "benar");
});

await uji("L6b: CSP melarang skrip & koneksi ke situs luar", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  for (const a of ["/", "/s/" + p.kode, "/api/info"]) {
    const c = (await L.panggil(a)).headers.get("content-security-policy") || "";
    harus(/script-src 'self' 'unsafe-inline' https:\/\/static\.cloudflareinsights\.com(;|$)/.test(c), a + ": " + c);
    harus(/connect-src 'self' https:\/\/cloudflareinsights\.com(;|$)/.test(c), a + ": " + c);
    harus(!/unsafe-eval|\*|https?:(?!\/\/(static\.)?cloudflareinsights\.com)/.test(c), a + " terlalu longgar: " + c);
  }
});

await uji("L1 (pengaman): perpanjang berkali-kali tetap bisa — dua pembayaran terpisah = +4 bulan", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  const awal = (await L.env.DB.prepare("SELECT simpan_sampai FROM pesanan WHERE kode=?").bind(p.kode).first()).simpan_sampai;
  for (let i = 0; i < 2; i++) {
    const r = await (await L.panggil("/api/perpanjang", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: p.token }) })).json();
    harus(r.ok, "tagihan ke-" + (i + 1));
    sama((await L.notifikasi(notifSukses(r.order_id, 5000))).status, 200, "bayar ke-" + (i + 1));
    await L.notifikasi(notifSukses(r.order_id, 5000));   // notifikasi ulang tidak menambah apa-apa
  }
  const b = await L.env.DB.prepare("SELECT simpan_sampai,n_panjang FROM pesanan WHERE kode=?").bind(p.kode).first();
  const hari = (b.simpan_sampai - awal) / 86400000;
  harus(hari > 118 && hari < 125, "bertambah ±4 bulan: " + hari);
  sama(b.n_panjang, 2, "dua kali perpanjang");
});

async function cadanganBerisi(L, kode) {
  const keluar = [];
  for (const k of L.env.FOTO._isi.keys()) if (k.startsWith("cadangan/")) {
    const d = JSON.parse(await (await L.env.FOTO.get(k)).text());
    const r = (d.pesanan || []).find(x => x.kode === kode);
    keluar.push({ nama: k, ada: !!r, pribadi: !!(r && (r.isi !== "{}" || r.email || r.whatsapp || r.token)),
      pengingat: (d.pengingat || []).some(x => x.kode === kode) });
  }
  return keluar;
}

await uji("M3: masa simpan habis → data hilang juga dari SEMUA cadangan R2, email Pasal 45 terkirim", async () => {
  const L = await buatLingkungan();
  const p = await lunaskan(L);
  await L.panggil("/api/ingat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: p.kode, token: p.token }) });
  await admin(L, { aksi: "cadangan_sekarang" });
  await L.env.FOTO.put("cadangan/" + new Date(Date.now() - 86400000).toISOString().slice(0, 10) + ".json", JSON.stringify({ pesanan: [await L.env.DB.prepare("SELECT * FROM pesanan WHERE kode=?").bind(p.kode).first()], pengingat: [] }));
  harus((await cadanganBerisi(L, p.kode)).every(c => c.pribadi), "sebelum: cadangan memuat data pribadi");
  await L.env.DB.prepare("UPDATE pesanan SET simpan_sampai=? WHERE kode=?").bind(Date.now() - 1000, p.kode).run();
  const awal = L.catatan.email.length;
  await rawatHarian(L.env);
  const c = await cadanganBerisi(L, p.kode);
  harus(c.length >= 2, "jumlah cadangan " + c.length);
  for (const x of c) { harus(!x.pribadi, x.nama + " masih memuat data pribadi"); harus(!x.pengingat, x.nama + " masih memuat pengingat"); }
  harus(c.every(x => x.ada), "catatan transaksi tetap ada");
  const e = L.catatan.email.slice(awal).filter(x => /sudah kami hapus/.test(x.subject));
  sama(e.length, 1, "email pemberitahuan penghapusan");
  sama(e[0].to[0], "pembeli@contoh.id", "ke pembeli");
  harus(/Amira/.test(e[0].subject), "subjek menyebut penerima");
});

await uji("M3: permintaan hapus (anonimkan) & hapus penuh membersihkan cadangan; pemulihan tidak menghidupkannya lagi", async () => {
  const L = await buatLingkungan();
  const a = await lunaskan(L), b = await lunaskan(L);
  const lama = (await admin(L, { aksi: "cadangan" })).data;   // berkas yang pernah diunduh ke perangkat
  await admin(L, { aksi: "cadangan_sekarang" });
  const nEmail = L.catatan.email.length;
  harus((await admin(L, { aksi: "anonimkan", kode: a.kode })).ok, "anonimkan");
  harus((await admin(L, { aksi: "hapus", kode: b.kode })).ok, "hapus");
  sama(L.catatan.email.slice(nEmail).filter(x => /sudah kami hapus/.test(x.subject)).length, 2, "dua email Pasal 45");
  for (const x of await cadanganBerisi(L, a.kode)) { harus(x.ada && !x.pribadi, "anonimkan: " + x.nama); }
  for (const x of await cadanganBerisi(L, b.kode)) harus(!x.ada, "hapus penuh: " + x.nama);
  const lap = (await admin(L, { aksi: "pulihkan", mode: "timpa", data: lama })).laporan;
  harus(lap._terhapus_dilewati >= 2, "dilewati: " + JSON.stringify(lap));
  const ra = await L.env.DB.prepare("SELECT isi,email,token,aktif FROM pesanan WHERE kode=?").bind(a.kode).first();
  harus(ra && ra.isi === "{}" && !ra.email && !ra.token && !ra.aktif, "anonimkan tetap kosong setelah pulih: " + JSON.stringify(ra));
  sama(await L.env.DB.prepare("SELECT kode FROM pesanan WHERE kode=?").bind(b.kode).first(), null, "hapus penuh tidak kembali");
  sama((await L.panggil("/s/" + a.kode)).status, 404, "tautan tetap mati");
});

/* ═══════════ tiga tema baru: Apology, Congrats, Parting Ways ═══════════ */
for (const [tema, momen, kosongkan, pesan] of [
  ["kotak-musik", "apology", d => { d.isi.sadar[2] = ""; }, "sadari"],
  ["garis-finis", "congrats", d => { d.isi.pencapaian = ""; }, "Pencapaian"],
  ["stasiun-terakhir", "parting", d => { d.isi.stasiun[1].kenangan = ""; }, "stasiun"],
  ["rumah-menyala", "spesial", d => { d.isi.harapan[0] = ""; }, "harapan"],
  ["hitung-mundur", "spesial", d => { d.isi.janji[1] = ""; }, "rencana"],
  ["pabrik-cokelat", "spesial", d => { d.isi.alasan[2] = ""; }, "alasan"],
  ["malam-takbiran", "spesial", d => { d.isi.maaf[1] = ""; }, "maaf"],
  ["herbarium", "spesial", d => { d.isi.kagum[0] = ""; }, "kagumi"],
  ["celengan", "ldr", d => { d.isi.rencana[2] = ""; }, "rencana"],
  ["koper", "ldr", d => { d.isi.barang[1] = ""; }, "barang"],
  ["pemutaran-perdana", "anniversary", d => { d.isi.lokasi[2] = ""; }, "lokasi"]]) {
  await uji(tema + " · pesanan lengkap diterima dengan momen " + momen + ", isian khas tersimpan", async () => {
    const L = await buatLingkungan();
    const j = await draf(L, isiDrafTema(tema));
    harus(j.ok, "draf gagal: " + JSON.stringify(j));
    const b = await L.env.DB.prepare("SELECT tema,isi FROM pesanan WHERE kode=?").bind(j.kode).first();
    sama(b.tema, tema, "tema");
    const isi = JSON.parse(b.isi);
    harus(tema !== "kotak-musik" || isi.sadar.length === 3, "sadar");
    harus(tema !== "garis-finis" || (isi.pencapaian && isi.sorakan.length === 3), "pencapaian/sorakan");
    harus(tema !== "stasiun-terakhir" || isi.stasiun.every(x => x.nama && x.kenangan), "stasiun");
    harus(tema !== "hitung-mundur" || isi.janji.length === 3, "janji tahun baru");
    harus(tema !== "pabrik-cokelat" || isi.alasan.length === 3, "alasan valentine");
    harus(tema !== "herbarium" || (isi.kagum.length === 3 && isi.kagum[1] === "Kagum dua."), "hal yang dikagumi");
    harus(tema !== "celengan" || (isi.rencana.length === 3 && isi.kotaPengirim === "jakarta"), "rencana & kota celengan");
    harus(tema !== "koper" || (isi.barang.length === 3 && isi.kotaPenerima === "tokyo"), "barang & kota koper");
    harus(tema !== "malam-takbiran" || (isi.ucapan === "minal" && isi.maaf.length === 3), "ucapan/maaf lebaran");
    harus(tema !== "pemutaran-perdana" || (isi.judulFilm === "Dua Kopi, Satu Meja" && isi.lokasi.length === 3), "judul/lokasi film");
    harus(tema !== "rumah-menyala" || (isi.ucapan === "merry" && isi.harapan.length === 4), "ucapan/harapan natal");
  });
  await uji(tema + " · isian khas kosong ditolak", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema(tema); kosongkan(d);
    const j = await draf(L, d);
    harus(!j.ok && new RegExp(pesan, "i").test(j.pesan || ""), "harus ditolak: " + JSON.stringify(j));
  });
}

/* ═══════════ isian tambahan (Standar Tema v1) ═══════════ */
for (const [tema, tb] of Object.entries(TAMBAHAN_UJI)) {
  await uji(tema + " · isian tambahan '" + tb.kunci + "' tersimpan lengkap dan dipotong sesuai batas", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema(tema); d.isi[tb.kunci][0] = "x".repeat(tb.batas + 30);
    const j = await draf(L, d);
    harus(j.ok, "draf gagal: " + JSON.stringify(j));
    const isi = JSON.parse((await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j.kode).first()).isi);
    sama(isi[tb.kunci].length, tb.n, "jumlah");
    sama(isi[tb.kunci][0].length, tb.batas, "dipotong");
    sama(isi[tb.kunci][tb.n - 1], "Tambahan " + tb.n + ".", "isi terakhir");
  });
  await uji(tema + " · isian tambahan '" + tb.kunci + "' yang kosong ditolak", async () => {
    const L = await buatLingkungan();
    const d = isiDrafTema(tema); d.isi[tb.kunci][tb.n - 1] = " ";
    const j = await draf(L, d);
    harus(!j.ok, "harus ditolak");
  });
  await uji(tema + " · isian tambahan sama di formulir, mesin, dan demo", async () => {
    const ps = await readFile("./pesan.html", "utf8"), m = await readFile("./" + (tema === "bait" ? "surat" : tema) + ".html", "utf8"), dm = await readFile("./" + tema + "-demo.html", "utf8");
    const f = ps.match(new RegExp('"' + tema + '": \\{ kunci:"' + tb.kunci + '", id:"\\w+", n:(\\d+), batas:(\\d+)'));
    harus(f && +f[1] === tb.n && +f[2] === tb.batas, "formulir");
    harus(m.includes("D." + tb.kunci), "mesin membaca D." + tb.kunci);
    const data = JSON.parse(dm.match(/<script id="foreverse-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
    harus(Array.isArray(data[tb.kunci]) && data[tb.kunci].length === tb.n && data[tb.kunci].every(x => x && x.length <= tb.batas), "demo terisi " + tb.n);
  });
}

/* ═══════════ momen Hari Spesial: rangka tanpa isian dasar ═══════════ */
await uji("momen spesial terpasang di katalog, formulir, API, dan dasbor", async () => {
  const idx = await readFile("./index.html", "utf8"), ps = await readFile("./pesan.html", "utf8");
  const api = await readFile("./functions/api/[[jalur]].js", "utf8"), dev = await readFile("./developer.html", "utf8");
  harus(/nama:"Hari Spesial"/.test(idx), "katalog");
  harus(/momen === "spesial"/.test(ps) && /MOMEN_GRUP === "spesial" \? "Hari spesial"/.test(ps), "formulir");
  harus(/skema\.momen === "spesial"/.test(api), "API");
  harus(/spesial:"Hari Spesial"/.test(dev), "dasbor");
  const katalog = idx.slice(idx.indexOf("momen: ["));
  const tempat = (katalog.match(/"rumah-menyala"/g) || []).length;
  harus(tempat >= 1 && tempat <= 2, "tema hari besar tampil di 1–2 momen saja (kebijakan tumpang tindih), dapat " + tempat);
  const { halamanMomen } = await import("./functions/momen.js");
  harus(halamanMomen("natal", []).includes("tema=rumah-menyala"), "halaman /natal menawarkan temanya");
  harus(halamanMomen("tahun-baru", []).includes("tema=hitung-mundur"), "halaman /tahun-baru menawarkan temanya");
  harus(halamanMomen("valentine", []).includes("tema=pabrik-cokelat"), "halaman /valentine menawarkan temanya");
  const tempatV = (katalog.match(/"pabrik-cokelat"/g) || []).length;
  harus(tempatV >= 1 && tempatV <= 2, "Valentine tampil di 1–2 momen, dapat " + tempatV);
  harus(halamanMomen("lebaran", []).includes("tema=malam-takbiran"), "halaman /lebaran menawarkan temanya");
  const tempatL = (katalog.match(/"malam-takbiran"/g) || []).length;
  harus(tempatL >= 1 && tempatL <= 2, "Lebaran tampil di 1–2 momen, dapat " + tempatL);
  harus(halamanMomen("hari-perempuan", []).includes("tema=herbarium"), "halaman /hari-perempuan menawarkan temanya");
  const tempatP = (katalog.match(/"herbarium"/g) || []).length;
  harus(tempatP >= 1 && tempatP <= 2, "Hari Perempuan tampil di 1–2 momen, dapat " + tempatP);
});

/* ═══════════ halaman momen: semua tema dimatikan → "Segera hadir" ═══════════ */
await uji("halaman momen tanpa tema aktif menampilkan Segera hadir", async () => {
  const { halamanMomen } = await import("./functions/momen.js");
  const hidup = halamanMomen("ldr", []);
  harus(!hidup.includes("Segera hadir") && hidup.includes("/pesan?tema=zona-waktu"), "tema hidup tampil biasa");
  const kosong = halamanMomen("ldr", ["sampai-ketemu", "zona-waktu", "celengan", "koper", "radio", "sulam"]);
  harus(kosong.includes("Segera hadir"), "label segera hadir");
  harus(!kosong.includes("/pesan?tema="), "tidak ada tautan pesan ke tema mati");
  harus(!kosong.includes("Dua jendela"), "teks tema yang mati tidak ikut tampil");
  const sebagian = halamanMomen("anniversary", ["kapal-botol"]);
  harus(!sebagian.includes("Segera hadir") && sebagian.includes("tema=rekonstruksi") && !sebagian.includes("tema=kapal-botol"), "sebagian mati");
});

/* ═══════════ audit pra-publik 29 Nov 2026: feedback A1–A7 + XSS nama ═══════════ */
judul("Audit pra-publik");
const { readdir: bacaDir } = await import("node:fs/promises");
const semuaTemaHtml = (await bacaDir(".")).filter(f => /-demo\.html$/.test(f)).map(f => f.replace("-demo.html", ""));
const mesinDari = t => t === "bait" ? "surat.html" : t + ".html";
await uji("A1 contoh tema dikosongkan saat halamannya ditinggal (musik berhenti)", async () => {
  const idx = await readFile("index.html", "utf8"), ps = await readFile("pesan.html", "utf8");
  harus(/hal!=="tema" && temaAktif\)\{ \$\("tmFrame"\)\.src="about:blank"/.test(idx), "iframe halaman tema dikosongkan");
  harus(/hal!=="beranda" && current\)\{[^}]*\$\("pvFrame"\)\.src="about:blank"/.test(idx), "iframe contoh beranda dikosongkan");
  harus(ps.includes('$("pvFrame").src = "about:blank"'), "pratinjau formulir dikosongkan saat langkah 5 ditinggal");
  const td = await readFile("tema-dasar.js", "utf8");
  harus(td.includes("visibilitychange"), "suara berhenti saat tab/layar ditinggal");
});
await uji("A2 segel penutup Kado Riang terlihat sebelum ditarik, layar penutup bisa digulir", async () => {
  for (const f of ["kado-riang.html", "kado-riang-demo.html"]){
    const h = await readFile(f, "utf8");
    harus(h.includes('class="wax-cap"'), f + ": tutup segel ada");
    harus(!/\n\.wax-cap\{[^}]*opacity:0/.test(h), f + ": tutup segel tidak transparan");
    harus(/\.cr-end\{[^}]*overflow-y:auto/.test(h), f + ": layar penutup bisa digulir");
  }
});
await uji("A3 kotak surat tidak pernah melompat ke paling bawah; adegan baru mulai dari atas", async () => {
  const td = await readFile("tema-dasar.js", "utf8");
  harus(td.includes("W.fvIkuti") && td.includes("function baruMuncul"), "pembantu gulir ada di tema-dasar.js");
  for (const t of semuaTemaHtml) for (const f of [mesinDari(t), t + "-demo.html"]){
    const h = await readFile(f, "utf8");
    const lompat = (h.match(/\b(\w+)\.scrollTop\s*=\s*\1\.scrollHeight/g) || []).filter(x => !/^ns\./.test(x));
    harus(!lompat.length, f + ": masih melompat ke bawah: " + lompat[0]);
    harus(h.includes("tema-dasar.js?v=11"), f + ": memuat tema-dasar.js versi terbaru");
  }
});
await uji("A4 ukuran ponsel contoh tidak ikut bilah alamat peramban", async () => {
  const idx = await readFile("index.html", "utf8");
  const aturan = idx.match(/\.hal-tema \.phone\{[^}]*\}/g) || [];
  harus(aturan.length >= 2 && aturan.every(a => a.includes("var(--vh-tetap") && !/100vh/.test(a)), "semua aturan ukuran memakai tinggi terkunci");
  harus(/innerWidth===lebarAcuan\) return/.test(idx), "tinggi acuan hanya diperbarui kalau lebar layar berubah");
});
await uji("A5 Dua Jendela menuliskan selisih jam dengan contoh", async () => {
  const h = await readFile("zona-waktu.html", "utf8");
  harus(h.includes("jam lebih ' + (d > 0 ? 'cepat' : 'lambat')") && h.includes("Contoh: kalau di"), "selisih + contoh");
  harus(h.includes("kali lagi."), "petunjuk arah saat belum pas");
});
await uji("A6 teks contoh tidak menggambarkan pria bergantung pada uang pasangan", async () => {
  for (const t of semuaTemaHtml){
    const h = await readFile(t + "-demo.html", "utf8"), m = h.match(/<script id="foreverse-data"[^>]*>([\s\S]*?)\n<\/script>/);
    const d = m ? m[1] : "";
    harus(!/gaji|gajian|kamu yang traktir|dibayarin|bayarin aku|uangmu/i.test(d), t + ": teks contoh bermasalah");
  }
});
await uji("A7 Garis Finis: pilihan pelari tanpa kata jenis kelamin, nama hanya dari data", async () => {
  const h = await readFile("garis-finis.html", "utf8"), d = await readFile("garis-finis-demo.html", "utf8");
  harus(!/>Perempuan<|>Laki-laki<|Amira|Adriel/.test(h.replace(/<script id="foreverse-data"[\s\S]*?\n<\/script>/, "")), "mesin tanpa label jenis kelamin/nama tertulis mati");
  harus(h.includes("'Pilih pelarimu, '+PENERIMA"), "judul memakai nama penerima");
  harus(d.includes('"labelPelari"'), "nama contoh hanya di data demo");
  const { TEMA_SKEMA } = await import("./functions/api/[[jalur]].js").catch(() => ({}));
  harus(!/labelPelari/.test(await readFile("functions/api/[[jalur]].js", "utf8")), "API tidak pernah menerima labelPelari dari pembeli");
});
await uji("Kode QR di halaman selesai: pustaka dari situs sendiri (lolos CSP), langsung tampil, disorot sebelum tautan", async () => {
  const h = await readFile("selesai.html", "utf8"), w = await readFile("worker.js", "utf8");
  harus(!/src\s*=\s*["']https?:\/\//.test(h), "tidak ada skrip dari domain luar (CSP hanya mengizinkan 'self')");
  harus(h.includes('"/qrcode.min.js"') && (await readFile("qrcode.min.js", "utf8")).includes("MIT license"), "pustaka QR lokal + lisensi");
  harus(/script-src 'self'/.test(w), "CSP tetap ketat");
  harus(!/<div id="qr" hidden/.test(h) && !h.includes("qrBuka"), "QR tidak lagi disembunyikan di balik tombol");
  harus(h.indexOf('class="kartu kartu-qr"') < h.indexOf('id="tautanTeks"'), "kartu QR sebelum tautan");
  const i = await readFile("index.html", "utf8");
  harus(i.includes("/qr-contoh-hati.webp") && i.includes("Salah ketik? Ubah sendiri."), "beranda menyorot QR dan ubah sendiri");
});
await uji("Teks metode bayar tidak ketinggalan: beranda & syarat menyebut QRIS dan e-wallet (VA dimatikan sejak 3 Des), bukan daftar lama", async () => {
  for (const f of ["index.html", "syarat-ketentuan.html"]) {
    const h = await readFile(f, "utf8");
    harus(!/QRIS, OVO,? (atau|dan) LinkAja/.test(h), f + ": daftar lama QRIS/OVO/LinkAja");
    harus(/DANA, OVO,? (atau |dan )?LinkAja/.test(h) && !/virtual account bank/.test(h), f + ": QRIS + e-wallet, tanpa virtual account");
  }
});
await uji("Header keamanan juga terpasang di berkas statis (_headers sama dengan KEAMANAN di worker.js)", async () => {
  const w = await readFile("worker.js", "utf8"), h = await readFile("_headers", "utf8");
  const blok = w.slice(w.indexOf("const KEAMANAN = {"), w.indexOf("};", w.indexOf("const KEAMANAN = {")));
  const pasang = [...blok.matchAll(/"([a-z-]+)":\s*"([^"]+)"/g)];
  harus(pasang.length >= 6, "KEAMANAN terbaca");
  for (const [, k, v] of pasang) harus(h.includes("  " + k + ": " + v + "\n"), "_headers memuat " + k);
  harus(h.startsWith("#") && /\n\/\*\n/.test(h), "aturan untuk semua jalur");
  harus(!/(^|\n)_headers/.test(await readFile(".assetsignore", "utf8")), "_headers ikut terunggah");
});
await uji("Isian pembeli sepanjang batas tidak terpotong atau membuat tema buntu (temuan uji varian 29 Nov)", async () => {
  for (const f of ["stasiun-terakhir.html", "stasiun-terakhir-demo.html"]) {
    const h = await readFile(f, "utf8");
    harus(h.includes("function pasLabel(") && h.includes("pasLabel(lbl,"), f + ": nama stasiun dipas ke peta");
    harus(/berhenti=Math\.max\(3\.4,1\.6\+\(ST\[k\]\.nama\+ST\[k\]\.kenangan\)\.length\/15\)/.test(h), f + ": kartu kenangan tampil sesuai panjang teks");
    harus(/\.pengumuman\{[^}]*overflow-y:auto/.test(h) && h.includes("#s3 .papan{max-height:100%"), f + ": pengumuman panjang bisa digulir, pengeras suara terjangkau");
  }
  for (const f of ["malam-takbiran.html", "malam-takbiran-demo.html"])
    harus((await readFile(f, "utf8")).includes("function pesanTinggi()"), f + ": kartu surat memesan tinggi, bedug tidak bergeser");
  for (const f of ["pasar-malam.html", "pasar-malam-demo.html"]) {
    const h = await readFile(f, "utf8");
    harus(!/-webkit-line-clamp/.test(h) && h.includes("kabinCap[atas]"), f + ": keterangan foto ditulis utuh, tidak dipotong di kabin");
  }
  for (const f of ["selamanya.html", "selamanya-demo.html"])
    harus((await readFile(f, "utf8")).includes("W.length<2?'Suratnya untukmu'"), f + ": judul lipatan mengikuti jumlah paragraf");
  for (const f of ["kotak-musik.html", "kotak-musik-demo.html"])
    harus((await readFile(f, "utf8")).includes("function bisaDibacaUlang()"), f + ": catatan servis bisa digulir ulang setelah tercetak");
  for (const f of ["hitung-mundur.html", "hitung-mundur-demo.html"])
    harus(/\.surat\{[^}]*max-height:100%;overflow-y:auto/.test(await readFile(f, "utf8")), f + ": surat panjang bisa digulir di layar mendatar");
  harus((await readFile("rekam/varian.mjs", "utf8")).includes("rapikanIsi"), "data uji pembeli dibuat lewat aturan API yang sama");
});
await uji("Video konten: musik latar ada (lagu video atau musik asli tema) dan tidak sama dengan video sebelumnya", async () => {
  const W = {}; new Function("window", await readFile("video/lagu.js", "utf8"))(W);
  const daftar = (await readdir("video/konten")).filter(f => f.endsWith(".json")).sort();
  let lalu = null;
  for (const f of daftar){
    const k = JSON.parse(await readFile("video/konten/" + f, "utf8"));
    /* gaya F: musik.tema = kotak musik asli tema itu sendiri, jadi "lagunya" = nama temanya */
    const lagu = k.musik && k.musik.tema ? "tema:" + k.tema : k.lagu || (k.musik && k.musik.lagu);
    harus(k.musik && k.musik.tema || W.FvLagu.daftar[lagu], f + ": lagu tidak dikenal: " + lagu);
    harus(lagu !== lalu, f + ": lagunya sama dengan video sebelumnya (" + lagu + ")");
    lalu = lagu;
  }
});
await uji("Nama pembeli tidak bisa menyisipkan HTML ke halaman surat", async () => {
  const api = await import("./functions/api/[[jalur]].js");
  harus(api.namaAman("<img src=x onerror=1>Amira") === "img src=x onerror=1Amira", "API membuang < >");
  const s = api.isiUntukPenerima({ penerima: "<b>Adriel</b>", pengirim: "Amira<svg>", kunci: { pin: "1234" } });
  harus(!/[<>]/.test(s.penerima + s.pengirim) && !s.kunci, "surat lama dibersihkan saat ditayangkan");
  for (const t of semuaTemaHtml) for (const f of [mesinDari(t), t + "-demo.html"]){
    const h = await readFile(f, "utf8");
    const mentah = h.match(/petunjuk\([^;]*'\s*\+\s*(PENGIRIM|PENERIMA|NAMA_A|NAMA_B)\s*\+/g) || [];
    harus(!mentah.length, f + ": nama masuk petunjuk tanpa fvEsc: " + (mentah[0] || "").slice(0, 80));
  }
});

/* ── kartu kenangan (3 Des): kartu.js, kalimat pembeli, kaitan di penutup tema ── */
async function muatKartuJs() {
  const vm = await import("node:vm");
  const ctx = { window: {}, document: {} };
  vm.runInNewContext(await readFile("kartu.js", "utf8"), ctx);
  return ctx.window.fvKartu;
}
await uji("K1: kalimat kartu disimpan (maks. 100 huruf) dan surat sungguhan membawa tema + kalimatnya", async () => {
  const L = await buatLingkungan();
  const d = isiDrafTema("kado-riang");
  d.isi.kartu = "  Panjang umur ya, sayang.  ";
  const j = await (await L.panggil("/api/draf", POSJ(d))).json();
  harus(j.ok, JSON.stringify(j));
  const b = await bayarDraf(L, j.kode);
  await L.notifikasi(notifSukses(b.order_id)); await L.tunggu();
  const h = await (await L.panggil("/s/" + j.kode)).text();
  const data = JSON.parse(h.match(/<script id="foreverse-data" type="application\/json">\n([\s\S]*?)\n<\/script>/)[1]);
  sama(data.tema, "kado-riang", "tema ikut ke halaman surat");
  sama(data.kartu, "Panjang umur ya, sayang.", "kalimat kartu");
  const d2 = isiDrafTema("kado-riang"); d2.isi.kartu = "x".repeat(150);
  const j2 = await (await L.panggil("/api/draf", POSJ(d2))).json();
  const r2 = await L.env.DB.prepare("SELECT isi FROM pesanan WHERE kode=?").bind(j2.kode).first();
  sama(JSON.parse(r2.isi).kartu.length, 100, "dipotong 100 huruf");
});
await uji("K2: kalimat bawaan kartu: 3 per momen, maks. 100 huruf, sesuai aturan teks; tema berkartu punya visual & momen yang benar", async () => {
  const K = await muatKartuJs();
  const api = await readFile("functions/api/[[jalur]].js", "utf8");
  const skema = Object.fromEntries([...api.match(/const TEMA_SKEMA = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s*"([\w-]+)":\s*\{[^}]*momen:\s*"(\w+)"/gm)].map(m => [m[1], m[2]]));
  const momen = new Set(Object.values(skema));
  harus(momen.size >= 13, "momen terbaca: " + momen.size);
  for (const m of momen) {
    const k = K.KALIMAT[m];
    harus(k && k.length === 3, m + ": 3 kalimat");
    for (const t of k) harus(t.length <= 100 && !/nggak|\bgak\b|—|pelan-pelan|\bAI\b/i.test(t), m + ": " + t);
    harus(K.JUDUL[m], m + ": judul kartu");
  }
  sama(K.kalimatUntuk("birthday", "  "), K.KALIMAT.birthday[0], "kosong → pilihan 1");
  sama(K.kalimatUntuk("birthday", "Halo  kamu"), "Halo kamu", "isian pembeli dipakai");
  for (const [t, v] of Object.entries(K.TEMA)) {
    sama(v.momen, skema[t], t + ": momen sama dengan TEMA_SKEMA");
    const isi = await readFile("kartu/" + t + ".webp").catch(() => null);
    harus(isi && isi.length > 5000, t + ": visual kartu ada");
  }
});
await uji("K4: semua tema punya kartu kenangan (visual + warna), tema lama ikut lewat alias", async () => {
  const K = await muatKartuJs();
  const api = await readFile("functions/api/[[jalur]].js", "utf8");
  const semua = [...api.match(/const TEMA_SKEMA = \{([\s\S]*?)\n\};/)[1].matchAll(/^\s*"([\w-]+)":/gm)].map(m => m[1]);
  harus(semua.length >= 52, "tema terbaca: " + semua.length);
  const kurang = semua.filter(t => !K.TEMA[t]);
  harus(!kurang.length, "tema tanpa kartu: " + kurang.join(", "));
  for (const t of Object.keys(K.TEMA)) harus(/^#[0-9A-F]{6}$/i.test(K.TEMA[t].aksen) && K.TEMA[t].nama, t + ": warna & nama");
  const k = await readFile("kartu.js", "utf8");
  harus(/"peta-perjalanan": "kapal-botol"/.test(k) && /"graduation-benih": "loker-terakhir"/.test(k), "alias tema lama");
  harus(/\/api\/surat\?kode=/.test(k), "Bait sungguhan mengambil data lewat /api/surat");
  const kodeSaja = k.split("\n").filter(l => !/^\s*(\/\*|\*)/.test(l)).join("\n");
  harus(![...kodeSaja].some(c => c.charCodeAt(0) > 127 && !"═─".includes(c)), "kode kartu.js hanya ASCII (aman tanpa charset)");
});
await uji("K3: penutup tema memasang panel kartu lewat fvBalas; formulir punya kolom kalimat + 3 pilihan", async () => {
  const td = await readFile("tema-dasar.js", "utf8");
  harus(/function kaitKartu/.test(td) && /defineProperty\(W, 'fvBalas'/.test(td) && /\/kartu\.js\?v=/.test(td), "tema-dasar mengait fvBalas");
  harus(/a\[href\^="https:\/\/wa\.me\/"\]/.test(td) && /__fvkMinta/.test(td), "cadangan lewat tautan WhatsApp penutup, dimuat sekali");
  const k = await readFile("kartu.js", "utf8");
  harus(/navigator\.canShare/.test(k) && /a\.download = nama/.test(k), "bagikan berkas gambar, cadangan unduh");
  harus(!/surat\b[^"]*\.join|D\.surat|data\.surat/.test(k), "isi surat tidak dipakai di kartu");
  const h = await readFile("pesan.html", "utf8");
  harus(/id="kartuKalimat" maxlength="100"/.test(h) && /id="pilKartu"/.test(h) && /<script src="\/kartu\.js\?v=7" charset="utf-8"><\/script>/.test(h), "kolom & pilihan");
  harus((h.match(/kartu: \$\("kartuKalimat"\)\.value\.trim\(\)/g) || []).length === 2, "dikirim ke server & ke pratinjau");
});

await uji("Folder .git dan alat kerja tidak ikut terunggah sebagai aset publik (build gagal + repo terbuka, 4 Des)", async () => {
  const a = (await readFile(".assetsignore", "utf8")).split("\n").map(x => x.trim());
  for (const x of [".git", ".gitignore", "node_modules", "_maks"]) harus(a.includes(x), ".assetsignore memuat " + x);
  /* berkas rahasia lokal wrangler (temuan audit G1, 4 Des) */
  for (const x of [".dev.vars*", ".env*", ".wrangler"]) harus(a.includes(x), ".assetsignore memuat " + x);
  const g = (await readFile(".gitignore", "utf8")).split("\n").map(x => x.trim());
  for (const x of [".dev.vars*", ".env*", ".wrangler/"]) harus(g.includes(x), ".gitignore memuat " + x);
});
await uji("Penutup di layar mendatar: panel balasan bisa digulir, tidak terpotong di atas (PERIKSA 900x450, 4 Des)", async () => {
  const d = await readFile("tema-dasar.js", "utf8");
  harus(/min-aspect-ratio:1\/1\)\{\.sc:has\(\.akhir\.tampil\),\.sc:has\(\.balas\.tampil\)\{overflow-y:auto/.test(d), "aturan gulir penutup ada di tema-dasar.js (juga tema tanpa .akhir)");
  for (const f of ["loker-terakhir.html", "loker-terakhir-demo.html"]) harus((await readFile(f, "utf8")).includes(".akhir{width:min(64vw,calc(var(--u)*110));margin:auto 0}"), "Loker Terakhir: penutup mendatar mulai dari atas kalau tidak muat");
  harus(d.includes("justify-content:safe center") && d.includes("align-items:safe center"), "isi mulai dari atas kalau tidak muat");
});
/* ═══════════ hasil ═══════════ */
console.log("\n" + "─".repeat(58));
console.log(gagal === 0
  ? `SEMUA LULUS — ${lulus} uji.`
  : `${lulus} lulus, ${gagal} GAGAL:\n  - ` + kegagalan.join("\n  - "));
console.log("─".repeat(58));
process.exit(gagal === 0 ? 0 : 1);

