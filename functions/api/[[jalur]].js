/* ══════════════════════════════════════════════════════════════════
   FOREVERSE · API sistem pesanan
   Satu file ini menangani semua alamat /api/...
   Berjalan di Cloudflare Pages Functions.

   Sambungan yang harus ada di Cloudflare (Settings → Bindings):
     DB    → D1 database  foreverse-db      (wajib)
     FOTO  → R2 bucket    foreverse-foto    (opsional; kalau tidak ada,
                                             foto disimpan di D1)

   Kunci rahasia (Settings → Variables and Secrets):
     DOKU_CLIENT_ID, DOKU_SECRET_KEY, DOKU_MODE,
     RESEND_API_KEY, ADMIN_PASSWORD, EMAIL_PENGIRIM
   ══════════════════════════════════════════════════════════════════ */

const HARGA = 15000;                 // rupiah, bersih yang masuk ke Foreverse
/* Sejak 3 Des 2026 biaya transaksi DOKU ditanggung Foreverse: harga yang
   tampil = yang dibayar pembeli. Biaya per metode tetap bisa diisi di
   /developer (bawaan 0). BIAYA_LAMA hanya untuk pesanan lama yang dibuat
   sebelum ada kolom total (dulu QRIS Rp560 dibebankan ke pembeli).     */
const BIAYA_LAMA = 560;
const HARI_EDIT = 3;                 // masa berlaku tautan edit
const JAM_DRAF = 24;
const BULAN_SIMPAN = 2;               // surat & foto disimpan sekian bulan sejak dibayar
const HARI_PENGINGAT = 14;            // email pengingat sekian hari sebelum masa simpan habis
const PANJANG_KODE = 10;             // kode surat baru (/s/<kode>); kode lama 6 huruf tetap berlaku
/* Batas laju per alamat IP: [maks permintaan, jendela detik].
   Alamat IP tidak disimpan mentah - hanya sidik SHA-256 pendeknya. */
const LAJU = {
  draf: [12, 600], simpan: [30, 600], bayar: [20, 600], catat: [80, 600],
  status: [150, 600], surat: [150, 600], dibuka: [40, 600], balas: [6, 600], developer: [25, 600],
  buka: [12, 600], ingat: [10, 600], promo: [20, 600], perpanjang: [20, 600]
};                 // draf belum dibayar dihapus setelah ini
const MAKS_FOTO = 3 * 1024 * 1024;   // batas satu foto setelah dikecilkan
const MAKS_LAGU = 10 * 1024 * 1024;  // batas file lagu yang diunggah
const MAKS_BADAN = 32 * 1024 * 1024; // batas satu permintaan POST ke /api

/* ── batas karakter; dijaga di server juga, bukan cuma di formulir ──
   Isian dasar sama untuk semua tema Birthday (lihat claude/bait-
   birthday-panduan.md untuk Bait). Isian khas tema (rahasia / kupon /
   kuis+harapan) beda per tema - lihat TEMA_SKEMA di bawah.            */
const BATAS = {
  penerima: 20, pengirim: 20, kartu: 100,
  surat: 220, caption: 40, rahasia: 120,
  kupon: 50, harapan: 90, kuisTanya: 70, kuisPilihan: 30,
  dosis: 90, aturanDosis: 40, enakan: 60, airPesan: 80,
  kegiatan: 24, alasan: 90, titikTemu: 40, catatanTunda: 90,
  kebiasaan: 90, kangen: 70, barang: 24, penutup: 120,
  catatan: 90, pesanan: 40, tahu: 90,
  kunangKu: 70, sejak: 50, janji: 90,
  tempatKj: 24, ceritaKj: 90,
  kegiatanRut: 50, oleh: 50,
  harapanNatal: 70, janjiTahun: 60, alasanSayang: 60, kagum: 60, rencanaKetemu: 50, barangBawa: 50, maafLebaran: 70, sadar: 90, judulFilm: 40, lokasiFilm: 30, pencapaian: 60, sorakan: 60, namaStasiun: 24, kenangan: 90,
  email: 120, whatsapp: 24, judulLagu: 80, artisLagu: 80
};

const UCAPAN_SAH = ["selamat", "barakallah", "happy"];
const JENIS_HARI_SAH = ["pacaran", "tunangan", "menikah"];
const JENJANG_SAH = ["sma", "d3", "s1", "s2", "s3"];
/* Tampilan tokoh yang mewakili penerima di tema dunia-dijalani. */
const KARAKTER_SAH = ["perempuan", "laki"];

/* Kota yang bisa dipilih untuk momen LDR (tema Zona Waktu). Zona IANA
   dipakai di mesin tema untuk menghitung jam & selisihnya secara hidup
   (tahan DST) - bukan angka GMT tetap. Daftar ini harus sama dengan
   KOTA di zona-waktu.html dan di pesan.html. */
const KOTA_SAH = [
  "jakarta","medan","surabaya","denpasar","makassar","manado","jayapura",
  "kualalumpur","singapura","bangkok","manila","hongkong","taipei","tokyo",
  "seoul","shanghai","dubai","doha","riyadh","istanbul","kairo","london",
  "amsterdam","paris","berlin","roma","sydney","melbourne","perth","auckland",
  "newyork","losangeles","toronto","vancouver"
];

/* Tema yang bisa dipesan, jumlah foto wajibnya, dan momen dasarnya.
   `momen` menentukan isian DASAR yang dipakai (lihat rapikanIsi()):
     "birthday"    → ucapan, tanggalLahir, sembunyikanUmur
     "anniversary" → jenisHariJadi, tanggalMulai, sembunyikanTahun
   Tema baru = tambah satu baris di sini, lalu tangani isian khasnya
   (kalau ada, di luar isian dasar momennya) di rapikanIsi(). */
const TEMA_SKEMA = {
  "bait":              { nfoto: 4, foto: "TTRR", momen: "birthday" },
  "kapsul-waktu": { nfoto: 4, foto: "RTTR", momen: "birthday" },
  "rekap-umurmu": { nfoto: 4, foto: "TRTT", momen: "birthday" },
  "balon-huruf": { nfoto: 4, foto: "TRTR", momen: "birthday" },
  "kado-riang":        { nfoto: 5, foto: "TTTTR", momen: "birthday" },
  "langit-harapan":    { nfoto: 4, foto: "TTTR", momen: "birthday" },
  "kapal-botol":       { nfoto: 4, foto: "RTRT", momen: "anniversary" },
  "buku-kita": { nfoto: 4, foto: "TRRT", momen: "anniversary" },
  "kalender-kita": { nfoto: 4, foto: "TRRT", momen: "anniversary" },
  "mesin-capit": { nfoto: 4, foto: "RRTT", momen: "anniversary" },
  "zona-waktu":        { nfoto: 4, foto: "TTRR", momen: "ldr" },
  "celengan":          { nfoto: 4, foto: "TTRR", momen: "ldr" },
  "koper":             { nfoto: 4, foto: "TRRT", momen: "ldr" },
  "sulam":             { nfoto: 4, foto: "TRTR", momen: "ldr" },
  "sampai-ketemu": { nfoto: 4, foto: "RTRT", momen: "ldr" },
  "radio":             { nfoto: 4, foto: "RTTR", momen: "ldr" },
  "loker-terakhir":    { nfoto: 4, foto: "TRTR", momen: "graduation" },
  "edisi-kamu": { nfoto: 4, foto: "TRTT", momen: "graduation" },
  "prosesi": { nfoto: 4, foto: "TRRT", momen: "graduation" },
  "studio": { nfoto: 4, foto: "TTRR", momen: "graduation" },
  "persembahan": { nfoto: 4, foto: "RTTR", momen: "graduation" },
  "confess-kunang":    { nfoto: 4, foto: "TTRR", momen: "confess" },
  "komputer-lama": { nfoto: 4, foto: "RTRT", momen: "confess" },
  "bangku-belakang": { nfoto: 4, foto: "RTRT", momen: "confess" },
  "getwell-365":       { nfoto: 4, foto: "TTRR", momen: "getwell" },
  "titipan": { nfoto: 4, foto: "TRRT", momen: "getwell" },
  "bubur": { nfoto: 4, foto: "RTTR", momen: "getwell" },
  "pasar-malam":       { nfoto: 4, foto: "TRTR", momen: "askout" },
  "payung": { nfoto: 4, foto: "RTTR", momen: "askout" },
  "meja-dua": { nfoto: 4, foto: "TRRT", momen: "askout" },
  "lewat-duluan":      { nfoto: 4, foto: "TTRR", momen: "lovenote" },
  "episode-kita": { nfoto: 4, foto: "TRRT", momen: "lovenote" },
  "selamanya": { nfoto: 4, foto: "TRTR", momen: "lovenote" },
  "jemuran": { nfoto: 4, foto: "TRRT", momen: "lovenote" },
  "bekal": { nfoto: 4, foto: "TRTR", momen: "lovenote" },
  "kasus-pengirim":    { nfoto: 4, foto: "TTRR", momen: "confess" },
  "rekonstruksi":      { nfoto: 4, foto: "TRTR", momen: "anniversary" },
  "rumah-contoh":      { nfoto: 4, foto: "TRTR", momen: "proposal" },
  "lukis": { nfoto: 4, foto: "TRRT", momen: "proposal" },
  "seserahan": { nfoto: 4, foto: "TRRT", momen: "proposal" },
  "kotak-musik":       { nfoto: 4, foto: "TTRR", momen: "apology" },
  "cangkir": { nfoto: 4, foto: "RTRT", momen: "apology" },
  "tanaman": { nfoto: 4, foto: "TRTR", momen: "apology" },
  "garis-finis":       { nfoto: 4, foto: "TRRR", momen: "congrats" },
  "pengumuman": { nfoto: 4, foto: "RTTR", momen: "congrats" },
  "tumpeng": { nfoto: 4, foto: "TRRT", momen: "congrats" },
  "stasiun-terakhir":  { nfoto: 4, foto: "RRTT", momen: "parting" },
  "kunci-cadangan": { nfoto: 4, foto: "RTTR", momen: "parting" },
  "pesawat": { nfoto: 4, foto: "RTTR", momen: "parting" },
  "rumah-menyala":     { nfoto: 4, foto: "TTTR", momen: "spesial" },
  "hitung-mundur":     { nfoto: 4, foto: "TRTR", momen: "spesial" },
  "pabrik-cokelat":    { nfoto: 4, foto: "TTTR", momen: "spesial" },
  "gembok": { nfoto: 4, foto: "RTTR", momen: "spesial" },
  "toko-bunga": { nfoto: 4, foto: "TRTR", momen: "spesial" },
  "malam-takbiran":    { nfoto: 4, foto: "TTRR", momen: "spesial" },
  "herbarium":         { nfoto: 4, foto: "TRTR", momen: "spesial" },
  "pemutaran-perdana": { nfoto: 5, foto: "TRTRT", momen: "anniversary" }
};
/* Isian tambahan per tema (Standar Tema v1): daftar teks wajib berbatas
   di luar isian khas lama tema. Harus sama dengan TAMBAHAN di pesan.html. */
const TAMBAHAN = {
  "loker-terakhir": { kunci: "bangga", n: 4, batas: 60, galat: "Keempat hal yang bikin kamu bangga belum diisi." },
  "garis-finis": { kunci: "perjuangan", n: 3, batas: 70, galat: "Ketiga momen perjuangannya belum diisi." },
  "koper": { kunci: "siapkan", n: 3, batas: 70, galat: "Ketiga hal yang sudah kamu siapkan belum diisi." },
  "herbarium": { kunci: "terimakasih", n: 3, batas: 70, galat: "Ketiga ucapan terima kasihnya belum diisi." },
  "hitung-mundur": { kunci: "syukur", n: 3, batas: 70, galat: "Ketiga hal yang kamu syukuri belum diisi." },
  "kapal-botol": { kunci: "pelayaran", n: 3, batas: 80, galat: "Ketiga catatan pelayaran belum diisi." },
  "malam-takbiran": { kunci: "amplop", n: 3, batas: 70, galat: "Ketiga harapan di amplop belum diisi." },
  "celengan": { kunci: "rindu", n: 3, batas: 60, galat: "Ketiga hal yang paling kamu rindukan belum diisi." },
  "pabrik-cokelat": { kunci: "manis", n: 3, batas: 70, galat: "Ketiga momen termanis belum diisi." },
  "bait": { kunci: "telegram", n: 3, batas: 70, galat: "Ketiga harapan di telegram belum diisi." },
  "pemutaran-perdana": { kunci: "dialog", n: 3, batas: 70, galat: "Ketiga dialog belum diisi." },
  "radio": { kunci: "salam", n: 3, batas: 80, galat: "Ketiga salam belum diisi." },
  "sulam": { kunci: "jahitan", n: 3, batas: 70, galat: "Ketiga hal yang bikin kamu kuat belum diisi." },
  "persembahan": { kunci: "saksi", n: 3, batas: 80, galat: "Ketiga hal yang kamu lihat selama dia berjuang belum diisi." },
  "studio": { kunci: "aba", n: 3, batas: 70, galat: "Ketiga aba-aba fotografernya belum diisi." },
  "edisi-kamu": { kunci: "sorotan", n: 3, batas: 70, galat: "Ketiga sorotan belum diisi." },
  "prosesi": { kunci: "harapan", n: 3, batas: 70, galat: "Ketiga harapan untuk langkah berikutnya belum diisi." },
  "meja-dua": { kunci: "menu", n: 3, batas: 60, galat: "Ketiga menu untuk malam itu belum diisi." },
  "payung": { kunci: "embun", n: 3, batas: 70, galat: "Ketiga kalimat di kaca berembun belum diisi." },
  "tumpeng": { kunci: "lauk", n: 3, batas: 70, galat: "Ketiga alasan bangga belum diisi." },
  "pengumuman": { kunci: "catatan", n: 3, batas: 70, galat: "Ketiga catatan kecil belum diisi." },
  "bubur": { kunci: "semangat", n: 3, batas: 70, galat: "Ketiga pesan penyemangat belum diisi." },
  "titipan": { kunci: "titipan", n: 3, batas: 70, galat: "Ketiga pesan di titipan belum diisi." },
  "tanaman": { kunci: "janji", n: 3, batas: 70, galat: "Ketiga janji belum diisi." },
  "cangkir": { kunci: "sadar", n: 3, batas: 70, galat: "Ketiga hal yang kamu sadari belum diisi." },
  "bekal": { kunci: "bendera", n: 3, batas: 60, galat: "Ketiga pesan di bendera belum diisi." },
  "jemuran": { kunci: "jemur", n: 3, batas: 70, galat: "Ketiga catatan kecil belum diisi." },
  "pesawat": { kunci: "lipat", n: 3, batas: 70, galat: "Ketiga ucapan terima kasih belum diisi." },
  "kunci-cadangan": { kunci: "gantungan", n: 3, batas: 70, galat: "Ketiga ucapan di label kunci belum diisi." },
  "seserahan": { kunci: "hantaran", n: 3, batas: 70, galat: "Ketiga janji di baki belum diisi." },
  "lukis": { kunci: "warna", n: 3, batas: 70, galat: "Ketiga alasan belum diisi." },
  "episode-kita": { kunci: "adegan", n: 3, batas: 70, galat: "Ketiga dialog adegan belum diisi." },
  "selamanya": { kunci: "bait", n: 4, batas: 60, galat: "Keempat bait belum diisi." },
  "sampai-ketemu": { kunci: "dekat", n: 3, batas: 70, galat: "Ketiga hal yang bikin dekat belum diisi." },
  "komputer-lama": { kunci: "draf", n: 3, batas: 70, galat: "Ketiga draf pesan belum diisi." },
  "bangku-belakang": { kunci: "oper", n: 3, batas: 70, galat: "Ketiga tulisan di lipatan kertas belum diisi." },
  "mesin-capit": { kunci: "kapsul", n: 3, batas: 70, galat: "Ketiga kenangan di kapsul belum diisi." },
  "rekap-umurmu": { kunci: "putar", n: 3, batas: 70, galat: "Ketiga hal yang paling sering diputar belum diisi." },
  "balon-huruf": { kunci: "pita", n: 3, batas: 70, galat: "Ketiga kartu harapan di balon belum diisi." },
  "kapsul-waktu": { kunci: "temuan", n: 3, batas: 70, galat: "Ketiga catatan yang terkubur belum diisi." },
  "buku-kita": { kunci: "kecil", n: 3, batas: 70, galat: "Ketiga hal kecil belum diisi." },
  "kalender-kita": { kunci: "catatan", n: 3, batas: 70, galat: "Ketiga catatan kecil di kalender belum diisi." },
  "toko-bunga": { kunci: "arti", n: 3, batas: 70, galat: "Ketiga arti bunga di buket belum diisi." },
  "gembok": { kunci: "janji", n: 3, batas: 70, galat: "Ketiga janji di gembok belum diisi." }
};
function temaSah(t){ return TEMA_SKEMA[t] ? t : "bait"; }

/* ══════════════════ alat bantu ══════════════════ */

const ABJAD = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa i l o 0 1, biar tidak salah baca

function acak(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < n; i++) s += ABJAD[b[i] % ABJAD.length];
  return s;
}

function jwb(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function salah(pesan, status = 400) { return jwb({ ok: false, pesan }, status); }

function teks(v, maks) {
  if (v == null) return "";
  let s = String(v).replace(/\r\n/g, "\n").trim();
  if (maks && s.length > maks) s = s.slice(0, maks);
  return s;
}

function tanggalSah(v) {
  const s = teks(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

/* Jam ajakan (momen Ask Out) - "HH:MM" 24 jam. Dipakai mesin tema untuk
   jarum jam menara di puncak bianglala, jadi harus benar-benar jam. */
function jamSah(v) {
  const s = teks(v, 5);
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "";
  const j = +m[1], n = +m[2];
  if (j > 23 || n > 59) return "";
  return ("0" + j).slice(-2) + ":" + m[2];
}

/* ══════════════════ DOKU ══════════════════
   Semua yang mungkin perlu disesuaikan ada di sini, di satu tempat.
   Jangan menyebar nilai-nilai ini ke bawah.                        */

const DOKU = {
  /* Metode pembayaran yang BISA dipakai. Mana yang dibuka dan berapa
     biayanya diatur dari /developer → Produk (tanpa deploy), karena
     persetujuan DOKU datang satu per satu dan QRIS pernah maintenance.
     Pembeli memilih metode di /pesan; halaman DOKU hanya menampilkan
     metode itu, jadi biaya yang tampil selalu sama dengan yang ditagih.
     Kode sesuai daftar resmi DOKU Checkout (developers.doku.com →
     Supported Payment Methods, dicek 5 Nov 2026). Selain QRIS, belum ada
     yang diuji ke DOKU sungguhan - uji satu transaksi tiap metode
     setelah dibuka. */
  metodeTersedia: [
    { kode: "QRIS", nama: "QRIS", ket: "GoPay, OVO, DANA, ShopeePay, m-banking", tetap: 0, persen: 0, min: 1, aktif: true },
    { kode: "EMONEY_DANA", nama: "DANA", ket: "aplikasi DANA", tetap: 0, persen: 0, min: 10000, aktif: false },
    { kode: "EMONEY_OVO", nama: "OVO", ket: "aplikasi OVO", tetap: 0, persen: 0, min: 10000, aktif: false },
    { kode: "EMONEY_SHOPEE_PAY", nama: "ShopeePay", ket: "aplikasi Shopee", tetap: 0, persen: 0, min: 10000, aktif: false },
    { kode: "EMONEY_LINKAJA", nama: "LinkAja", ket: "aplikasi LinkAja", tetap: 0, persen: 0, min: 10000, aktif: false },
    { kode: "EMONEY_DOKU", nama: "DOKU e-Wallet", ket: "aplikasi DOKU", tetap: 0, persen: 0, min: 10000, aktif: false },
    /* Virtual Account: cadangan saat QRIS/e-wallet gangguan. Biayanya biasanya
       Rp tetap per transaksi - isi sesuai tarif DOKU di /developer. Kode dari
       developers.doku.com → DOKU Checkout → Supported Payment Methods. */
    /* min = total minimum per transaksi (harga + biaya), dari docs.doku.com →
       Accept Payments → Requirements and Limitations (dicek 1 Des 2026): QRIS Rp1,
       e-wallet Rp10.000, VA BRI/BNI/BSI/Permata Rp1, VA CIMB Rp10.000. "VA bank lain"
       diisi Rp10.000 (docs: "Other banks" Rp10.000; VA DOKU sendiri Rp1) - belum
       terbukti dengan transaksi sungguhan. Bisa diubah di /developer. */
    { kode: "VIRTUAL_ACCOUNT_BRI", nama: "VA BRI", ket: "transfer ke Virtual Account BRI", tetap: 0, persen: 0, min: 1, aktif: false },
    { kode: "VIRTUAL_ACCOUNT_BNI", nama: "VA BNI", ket: "transfer ke Virtual Account BNI", tetap: 0, persen: 0, min: 1, aktif: false },
    { kode: "VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI", nama: "VA BSI", ket: "transfer ke Virtual Account BSI", tetap: 0, persen: 0, min: 1, aktif: false },
    { kode: "VIRTUAL_ACCOUNT_BANK_PERMATA", nama: "VA Permata", ket: "transfer ke Virtual Account Permata", tetap: 0, persen: 0, min: 1, aktif: false },
    { kode: "VIRTUAL_ACCOUNT_BANK_CIMB", nama: "VA CIMB Niaga", ket: "transfer ke Virtual Account CIMB Niaga", tetap: 0, persen: 0, min: 10000, aktif: false },
    { kode: "VIRTUAL_ACCOUNT_DOKU", nama: "VA bank lain", ket: "transfer dari bank mana pun ke Virtual Account DOKU", tetap: 0, persen: 0, min: 10000, aktif: false }
  ],

  jatuhTempoMenit: 60,                    // umur halaman pembayaran
  jalurCheckout: "/checkout/v1/payment",
  jalurStatus: "/orders/v1/status/",
  jalurNotifikasi: "/api/notifikasi-doku", // harus sama dengan yang diisi di Back Office

  /* Batas umur notifikasi yang masih diterima. Sengaja longgar:
     DOKU mencoba ulang pada menit ke-30, jam ke-6, dan jam ke-12
     kalau balasan kita gagal. Jendela sempit justru akan menolak
     percobaan ulang yang sah. Perlindungan dari pengiriman ulang
     datang dari idempotensi di bawah, bukan dari jendela waktu ini. */
  maksUsiaJam: 25
};

/* Mode ditentukan oleh DOKU_MODE, tidak pernah ditebak dari kuncinya.
   Kunci DOKU tidak punya awalan yang bisa dipercaya. Kalau DOKU_MODE
   belum diisi, kita jatuh ke Sandbox - bukan Production. Salah ke
   Sandbox hanya membuat pembayaran gagal dan ketahuan langsung;
   salah ke Production membuat uji coba memotong uang sungguhan.     */
function modeSandbox(env) {
  if (env.STAGING) return true;          // staging tidak pernah menagih uang sungguhan
  const m = String(env.DOKU_MODE || "").trim().toLowerCase();
  if (["production", "produksi", "live", "sungguhan"].includes(m)) return false;
  return true;
}

function modeDitegaskan(env) {
  const m = String(env.DOKU_MODE || "").trim().toLowerCase();
  return ["sandbox","uji","ujicoba","uji coba","test","production","produksi","live","sungguhan"].includes(m);
}

function basisDoku(env) {
  return modeSandbox(env) ? "https://api-sandbox.doku.com" : "https://api.doku.com";
}

/* ── tanda tangan DOKU ──
   Susunannya: Client-Id, Request-Id, Request-Timestamp, Request-Target,
   lalu Digest khusus POST. Digabung dengan \n, TANPA newline di akhir.
   Hasilnya "HMACSHA256=" + base64. Rumus ini sama untuk permintaan
   yang kita kirim maupun notifikasi yang kita terima.               */

function keBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

async function digestDoku(badanMentah) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(badanMentah || ""));
  return keBase64(new Uint8Array(h));
}

async function hmacDoku(rahasia, pesan) {
  const kunci = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(rahasia),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const t = await crypto.subtle.sign("HMAC", kunci, new TextEncoder().encode(pesan));
  return "HMACSHA256=" + keBase64(new Uint8Array(t));
}

function rangkaiTandaTangan(clientId, requestId, stempel, sasaran, digest) {
  const baris = [
    "Client-Id:" + clientId,
    "Request-Id:" + requestId,
    "Request-Timestamp:" + stempel,
    "Request-Target:" + sasaran
  ];
  if (digest) baris.push("Digest:" + digest);
  return baris.join("\n");
}

/* ISO8601 UTC tanpa milidetik, persis seperti contoh DOKU. */
function stempelUtc() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

/* Perbandingan waktu-konstan: lamanya tidak bergantung pada isi, jadi
   tidak bocor berapa karakter awal yang kebetulan sudah benar.      */
function samaAman(a, b) {
  const x = new TextEncoder().encode(String(a == null ? "" : a));
  const y = new TextEncoder().encode(String(b == null ? "" : b));
  if (x.length !== y.length) return false;
  let beda = 0;
  for (let i = 0; i < x.length; i++) beda |= x[i] ^ y[i];
  return beda === 0;
}

/* Satu pintu untuk semua panggilan ke DOKU. Secret Key tidak pernah
   ikut keluar dari fungsi ini - tidak ke log, tidak ke respons.     */
async function panggilDoku(env, pilihan) {
  const metode = pilihan.metode, sasaran = pilihan.sasaran;
  const clientId = env.DOKU_CLIENT_ID;
  const requestId = crypto.randomUUID();
  const stempel = stempelUtc();
  const mentah = pilihan.badan ? JSON.stringify(pilihan.badan) : "";
  const digest = metode === "POST" ? await digestDoku(mentah) : "";
  const tanda = await hmacDoku(env.DOKU_SECRET_KEY,
    rangkaiTandaTangan(clientId, requestId, stempel, sasaran, digest));

  const kepala = {
    "Client-Id": clientId,
    "Request-Id": requestId,
    "Request-Timestamp": stempel,
    "Signature": tanda,
    accept: "application/json"
  };
  if (metode === "POST") kepala["content-type"] = "application/json";

  const r = await fetch(basisDoku(env) + sasaran, {
    method: metode,
    headers: kepala,
    body: metode === "POST" ? mentah : undefined
  });
  const hasil = await r.json().catch(() => ({}));
  /* DOKU membungkus jawabannya di "response" pada sebagian endpoint
     dan tidak pada sebagian lain. Terima dua-duanya.                */
  return { ok: r.ok, isi: (hasil && hasil.response) || hasil, asli: hasil };
}

/* ══════════════════ database ══════════════════ */

let tabelSiap = false;

async function siapkan(db) {
  if (tabelSiap) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS pesanan(
      kode TEXT PRIMARY KEY, token TEXT, tema TEXT, momen TEXT,
      email TEXT, whatsapp TEXT, isi TEXT,
      status TEXT DEFAULT 'draf', order_id TEXT, jumlah INTEGER,
      dibuat INTEGER, dibayar INTEGER, batas_edit INTEGER,
      aktif INTEGER DEFAULT 1, email_terkirim INTEGER DEFAULT 0,
      dibuka INTEGER, n_buka INTEGER DEFAULT 0, simpan_sampai INTEGER, pengingat INTEGER,
      promo TEXT, potongan INTEGER DEFAULT 0, n_panjang INTEGER DEFAULT 0, n_balas INTEGER DEFAULT 0, metode TEXT, total INTEGER, sumber TEXT, sumber_rinci TEXT, promo_kunci INTEGER DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS i_order ON pesanan(order_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS i_token ON pesanan(token)`),
    /* hitungan kunjungan per tema per hari: "demo" = contohnya dibuka di
       beranda, "form" = formulir pesan untuk tema itu dibuka */
    db.prepare(`CREATE TABLE IF NOT EXISTS kunjungan(
      hari TEXT, tema TEXT, jenis TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(hari,tema,jenis))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS foto(
      kunci TEXT PRIMARY KEY, kode TEXT, mime TEXT, isi BLOB, dibuat INTEGER)`),
    /* hitungan batas laju per sidik IP per jendela waktu */
    db.prepare(`CREATE TABLE IF NOT EXISTS laju(
      kunci TEXT PRIMARY KEY, sampai INTEGER, n INTEGER)`),
    /* catatan kegagalan untuk tab Sistem di /developer */
    /* "Ingetin aku": hanya tanggal & bulan, nama panggilan penerima, email pembeli.
       Terpisah dari isi surat; dihapus begitu pengingatnya terkirim. */
    db.prepare(`CREATE TABLE IF NOT EXISTS pengingat(
      id TEXT PRIMARY KEY, kode TEXT UNIQUE, email TEXT, nama TEXT, jenis TEXT, bulan INTEGER, hari INTEGER, dibuat INTEGER)`),
    /* pengaturan yang bisa diubah dari /developer tanpa deploy ulang */
    db.prepare(`CREATE TABLE IF NOT EXISTS pengaturan(kunci TEXT PRIMARY KEY, nilai TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS promo(
      kode TEXT PRIMARY KEY, jenis TEXT, nilai INTEGER, kuota INTEGER, terpakai INTEGER DEFAULT 0,
      sampai INTEGER, aktif INTEGER DEFAULT 1, dibuat INTEGER, kreator TEXT, komisi INTEGER DEFAULT 0)`),
    /* pembayaran perpanjangan masa simpan (faktur berawalan FP-) */
    db.prepare(`CREATE TABLE IF NOT EXISTS perpanjangan(
      order_id TEXT PRIMARY KEY, kode TEXT, jumlah INTEGER, status TEXT, dibuat INTEGER, dibayar INTEGER, metode TEXT, total INTEGER)`),
    /* pembayaran komisi ke kreator (catatan manual dari /developer) */
    db.prepare(`CREATE TABLE IF NOT EXISTS komisi_bayar(
      id INTEGER PRIMARY KEY AUTOINCREMENT, promo TEXT, jumlah INTEGER, waktu INTEGER, catatan TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS pakai(hari TEXT, jenis TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(hari,jenis))`),
    db.prepare(`CREATE INDEX IF NOT EXISTS i_status_dibuat ON pesanan(status,dibuat)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS i_dibayar ON pesanan(dibayar)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS kejadian(
      id INTEGER PRIMARY KEY AUTOINCREMENT, waktu INTEGER, jenis TEXT, pesan TEXT, kode TEXT)`),
    /* kode pesanan yang datanya sudah dihapus (tanpa data pribadi apa pun) -
       dipakai supaya pemulihan cadangan tidak pernah menghidupkannya lagi */
    db.prepare(`CREATE TABLE IF NOT EXISTS terhapus(kode TEXT PRIMARY KEY, waktu INTEGER, alasan TEXT)`)
  ]);
  /* tabel pesanan yang sudah ada di produksi dibuat sebelum kolom ini ada */
  for (const kolom of ["dibuka INTEGER", "n_buka INTEGER DEFAULT 0", "simpan_sampai INTEGER", "pengingat INTEGER",
                       "promo TEXT", "potongan INTEGER DEFAULT 0", "n_panjang INTEGER DEFAULT 0", "n_balas INTEGER DEFAULT 0", "metode TEXT", "total INTEGER", "sumber TEXT", "sumber_rinci TEXT", "promo_kunci INTEGER DEFAULT 0"]) {
    try { await db.prepare("ALTER TABLE pesanan ADD COLUMN " + kolom).run(); } catch (_) { /* sudah ada */ }
  }
  for (const [t, kolom] of [["promo", "kreator TEXT"], ["promo", "komisi INTEGER DEFAULT 0"],
                            ["perpanjangan", "metode TEXT"], ["perpanjangan", "total INTEGER"]]) {
    try { await db.prepare("ALTER TABLE " + t + " ADD COLUMN " + kolom).run(); } catch (_) { /* sudah ada */ }
  }
  tabelSiap = true;
}

/* draf yang tidak dibayar dibersihkan sendiri */
async function bersihkan(db, env) {
  const batas = Date.now() - JAM_DRAF * 3600 * 1000;
  const lama = await db.prepare(
    `SELECT kode,promo,promo_kunci FROM pesanan WHERE status='draf' AND dibuat < ?`).bind(batas).all();
  for (const r of (lama.results || [])) { await hapusFoto(env, db, r.kode); await lepasPromo(db, r); }
  await db.prepare(`DELETE FROM pesanan WHERE status='draf' AND dibuat < ?`).bind(batas).run();
}

/* ══════════════════ pintu tunggal email ══════════════════
   Semua email lewat sini: dihitung per hari (untuk memantau kuota Resend),
   dan di staging dialihkan seluruhnya ke email pemilik supaya pembeli
   sungguhan tidak pernah menerima email uji. */
const BATAS_EMAIL_BAWAAN = 100;      // kuota harian Resend paket gratis (cek dashboard Resend)
async function kirimResend(env, opsi) {
  if (env.STAGING) {
    try {
      const d = JSON.parse(opsi.body);
      d.to = [env.EMAIL_PEMILIK || env.EMAIL_PENGIRIM || "halo@foreverse.id"];
      d.subject = "[STAGING] " + d.subject;
      opsi = Object.assign({}, opsi, { body: JSON.stringify(d) });
    } catch (_) {}
  }
  const r = await fetch("https://api.resend.com/emails", opsi);
  try {
    if (env.DB && r.ok) {
      const hari = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      await env.DB.prepare(`INSERT INTO pakai(hari,jenis,n) VALUES(?, 'email', 1)
        ON CONFLICT(hari,jenis) DO UPDATE SET n=n+1`).bind(hari).run();
      const batas = Number(env.BATAS_EMAIL_HARIAN) || BATAS_EMAIL_BAWAAN;
      const b = await env.DB.prepare(`SELECT n FROM pakai WHERE hari=? AND jenis='email'`).bind(hari).first();
      if (b && b.n === Math.ceil(batas * 0.8))
        await catatKejadian(env, env.DB, "kuota email hampir habis", "Hari ini sudah " + b.n + " dari " + batas + " email. Pertimbangkan naik paket Resend.", "");
    }
  } catch (_) {}
  return r;
}

/* ══════════════════ batas laju ══════════════════
   Di Cloudflare, header cf-connecting-ip selalu ada. Tanpa header itu
   (simulator lokal) pembatasan dilewati. */
/* asal pengunjung dari sumber.js: hanya jenis yang dikenal + rincian pendek */
const JENIS_SUMBER = ["instagram", "tiktok", "whatsapp", "facebook", "google", "x", "yt",
  "threads", "pinterest", "kreator", "surat", "email", "lain", "langsung"];
function sumberSah(s) {
  s = s && typeof s === "object" ? s : {};
  if (!s.s) return [null, null];
  const jenis = JENIS_SUMBER.includes(s.s) ? s.s : "lain";
  const rinci = String(s.r || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40);
  return [jenis, rinci || null];
}

async function sidikIp(request) {
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) return null;
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fv|" + ip)));
  return Array.from(h.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
}

async function lewatBatas(db, request, nama) {
  const aturan = LAJU[nama];
  const sidik = aturan && await sidikIp(request);
  if (!sidik) return false;
  const [maks, detik] = aturan;
  const skr = Date.now(), kunci = nama + ":" + sidik;
  const b = await db.prepare(`SELECT sampai,n FROM laju WHERE kunci=?`).bind(kunci).first();
  if (!b || b.sampai < skr) {
    await db.prepare(`INSERT OR REPLACE INTO laju(kunci,sampai,n) VALUES(?,?,1)`).bind(kunci, skr + detik * 1000).run();
    if (Math.random() < 0.02) await db.prepare(`DELETE FROM laju WHERE sampai < ?`).bind(skr).run();
    return false;
  }
  if (b.n >= maks) return true;
  await db.prepare(`UPDATE laju SET n=n+1 WHERE kunci=?`).bind(kunci).run();
  return false;
}

/* Tebakan kode surat (/s/<kode>): hanya kode yang TIDAK ditemukan yang
   dihitung, jadi penerima sungguhan tidak pernah tertahan. 20 kode meleset
   per IP per 10 menit → berhenti. Kode lama 6 huruf yang ruangnya kecil
   jadi tidak bisa disapu bot. */
const MAKS_KODE_MELESET = 20;
const MAKS_SALAH_ADMIN = 5, KUNCI_ADMIN_MS = 15 * 60000;   // login /developer
export async function kodeDitahan(env, request, catatMeleset) {
  if (!env.DB) return false;
  const sidik = await sidikIp(request);
  if (!sidik) return false;
  await siapkan(env.DB);
  const kunci = "meleset:" + sidik, skr = Date.now();
  const b = await env.DB.prepare(`SELECT sampai,n FROM laju WHERE kunci=?`).bind(kunci).first();
  const aktif = b && b.sampai > skr;
  if (!catatMeleset) return !!(aktif && b.n >= MAKS_KODE_MELESET);
  if (aktif) await env.DB.prepare(`UPDATE laju SET n=n+1 WHERE kunci=?`).bind(kunci).run();
  else await env.DB.prepare(`INSERT OR REPLACE INTO laju(kunci,sampai,n) VALUES(?,?,1)`).bind(kunci, skr + 600000).run();
  return false;
}

/* ══════════════════ catatan kegagalan ══════════════════
   Disimpan untuk tab Sistem, dan dikabarkan ke email pemilik - paling
   sering satu email per jenis kegagalan per jam, supaya tidak banjir. */
async function catatKejadian(env, db, jenis, pesan, kode) {
  try {
    const skr = Date.now();
    const terakhir = await db.prepare(
      `SELECT waktu FROM kejadian WHERE jenis=? ORDER BY waktu DESC LIMIT 1`).bind(jenis).first();
    await db.prepare(`INSERT INTO kejadian(waktu,jenis,pesan,kode) VALUES(?,?,?,?)`)
      .bind(skr, jenis, String(pesan || "").slice(0, 300), kode || "").run();
    await db.prepare(`DELETE FROM kejadian WHERE waktu < ?`).bind(skr - 60 * 86400000).run();
    const tujuan = env.EMAIL_PEMILIK || env.EMAIL_PENGIRIM || "halo@foreverse.id";
    if (env.RESEND_API_KEY && (!terakhir || skr - terakhir.waktu > 3600000)) {
      await kirimResend(env, {
        method: "POST",
        headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
          from: "Foreverse Sistem <" + (env.EMAIL_PENGIRIM || "halo@foreverse.id") + ">",
          to: [tujuan],
          subject: "[Foreverse] Ada kegagalan: " + jenis,
          text: "Jenis: " + jenis + "\nKode pesanan: " + (kode || "-") + "\nKeterangan: " + pesan +
                "\n\nRinciannya ada di /developer → tab Sistem. Email jenis ini paling sering dikirim sekali per jam."
        })
      });
    }
  } catch (_) { /* pencatatan tidak boleh menggagalkan alur pembeli */ }
}

/* ══════════════════ foto ══════════════════ */

function dariBase64(s) {
  const murni = String(s).replace(/^data:[^,]*,/, "");
  const bin = atob(murni);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

async function simpanFoto(env, kode, urutan, dataUrl, mime) {
  const bytes = dariBase64(dataUrl);
  if (bytes.length > MAKS_FOTO) throw new Error("Foto " + urutan + " terlalu besar.");
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const kunci = kode + "/" + urutan + "-" + acak(6) + "." + ext;

  if (env.FOTO) {
    await env.FOTO.put(kunci, bytes, { httpMetadata: { contentType: mime } });
  } else {
    await env.DB.prepare(`INSERT OR REPLACE INTO foto(kunci,kode,mime,isi,dibuat) VALUES(?,?,?,?,?)`)
      .bind(kunci, kode, mime, bytes, Date.now()).run();
  }
  return "/f/" + kunci;
}

async function hapusFoto(env, db, kode) {
  if (env.FOTO) {
    const daftar = await env.FOTO.list({ prefix: kode + "/" });
    for (const o of daftar.objects) await env.FOTO.delete(o.key);
  }
  await db.prepare(`DELETE FROM foto WHERE kode=?`).bind(kode).run();
}

/* ══════════════════ isi surat ══════════════════ */

/* ══════════════════ lagu ══════════════════
   Dua kemungkinan saja, tidak lebih:
     1. Pembeli tidak mengunggah apa pun → surat memakai kotak musik
        bawaan Foreverse, yang dibangkitkan browser sendiri tanpa
        berkas. Tidak ada lisensi yang bisa bermasalah, tidak ada
        berkas yang bisa hilang, dan halamannya tidak bertambah berat.
     2. Pembeli mengunggah MP3/M4A miliknya → disimpan di R2.
   Mulai/Selesai = potongan lagu yang diputar berulang, dalam detik. */

const JENIS_LAGU = {
  "audio/mpeg": ["mp3", "audio/mpeg"], "audio/mp3": ["mp3", "audio/mpeg"],
  "audio/mp4": ["m4a", "audio/mp4"], "audio/x-m4a": ["m4a", "audio/mp4"], "audio/m4a": ["m4a", "audio/mp4"],
  "audio/aac": ["aac", "audio/aac"]
};

async function hapusUnggahanLama(env, kode, lama) {
  var jalurLama = lama && (lama.src || lama.file);
  if (env.FOTO && typeof jalurLama === "string" && jalurLama.startsWith("/f/" + kode + "/")) {
    try { await env.FOTO.delete(jalurLama.slice(3)); } catch (_) {}
  }
}

/* Skema lagu: {src, judul, artis, mulai, selesai} - src kosong berarti
   kotak musik bawaan. Semua mesin tema (surat.html, kado-riang.html,
   langit-harapan.html) membaca field ini. */
async function rapikanLagu(env, kode, masuk, lama) {
  const m = masuk || {};
  const detik = v => { const n = Math.round((+v || 0) * 10) / 10; return n > 0 && n < 3600 ? n : 0; };
  const mulai = detik(m.mulai);
  let selesai = detik(m.selesai);
  if (selesai && selesai < mulai + 3) selesai = 0;   // potongan terlalu pendek → putar sampai habis
  const artis = teks(m.artis, BATAS.artisLagu);
  const kosong = { src: "", judul: "", artis: "", mulai: 0, selesai: 0 };

  /* berkas baru diunggah */
  if (m.data && String(m.data).length > 32) {
    if (!env.FOTO) throw new Error("Unggah lagu sedang tidak bisa dipakai. Kosongkan saja, suratnya tetap ada musik bawaannya.");
    const jenis = JENIS_LAGU[String(m.mime || "").toLowerCase()];
    if (!jenis) throw new Error("Format lagu harus MP3 atau M4A.");
    const bytes = dariBase64(m.data);
    if (bytes.length > MAKS_LAGU) throw new Error("File lagu terlalu besar. Maksimal 10 MB.");
    const kunci = kode + "/lagu-" + acak(6) + "." + jenis[0];
    await env.FOTO.put(kunci, bytes, { httpMetadata: { contentType: jenis[1] } });
    await hapusUnggahanLama(env, kode, lama);
    return { judul: teks(m.judul, BATAS.judulLagu), artis, src: "/f/" + kunci, mulai, selesai };
  }

  /* mengedit tanpa mengganti berkas: lagu yang lama dipertahankan */
  var srcLama = lama && (lama.src || lama.file);
  if (m.pakaiLama && srcLama)
    return { judul: (lama && lama.judul) || "", artis: (lama && lama.artis) || artis, src: srcLama, mulai, selesai };

  await hapusUnggahanLama(env, kode, lama);
  return kosong;
}

/* ══════════════════ kunci pembuka ══════════════════
   jenis: "pin" (4-6 angka) · "tanya" (pertanyaan + jawaban) · "tanggal"
   (YYYY-MM-DD), ditambah opsional "buka" = waktu paling cepat surat bisa
   dibuka (milidetik). Kunci TIDAK PERNAH dikirim ke penerima: worker.js
   menyajikan halaman gerbang, dan isi surat baru dikirim setelah kuncinya
   benar (cookie berisi tiket acak per surat).                              */
const JENIS_KUNCI = ["pin", "tanya", "tanggal"];
const MAKS_SALAH_KUNCI = 10;           // tebakan salah per surat per jam
function normalJawab(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}
function rapikanKunci(masuk, lama) {
  const k = masuk || {};
  const hasil = {};
  const jenis = JENIS_KUNCI.includes(k.jenis) ? k.jenis : "";
  if (jenis === "pin") {
    const pin = String(k.pin || "").replace(/\D/g, "");
    if (pin.length < 4 || pin.length > 6) throw new Error("PIN kunci harus 4 sampai 6 angka.");
    hasil.jenis = "pin"; hasil.pin = pin;
  } else if (jenis === "tanya") {
    const tanya = teks(k.tanya, 120), jawab = teks(k.jawab, 60);
    if (!tanya || !normalJawab(jawab)) throw new Error("Pertanyaan rahasia dan jawabannya belum lengkap.");
    hasil.jenis = "tanya"; hasil.tanya = tanya; hasil.jawab = jawab;
  } else if (jenis === "tanggal") {
    const tgl = tanggalSah(k.tanggal);
    if (!tgl) throw new Error("Tanggal kunci belum diisi.");
    hasil.jenis = "tanggal"; hasil.tanggal = tgl;
  }
  if (hasil.jenis) hasil.petunjuk = teks(k.petunjuk, 90);
  const buka = Number(k.buka) || 0;
  if (buka) {
    if (buka > Date.now() + 366 * 86400000) throw new Error("Waktu buka paling lambat satu tahun dari sekarang.");
    hasil.buka = buka;
  }
  if (!hasil.jenis && !hasil.buka) return null;
  hasil.tiket = (lama && lama.tiket) || acak(24);
  return hasil;
}
/* isi surat yang aman dikirim ke penerima: tanpa kunci */
export function isiUntukPenerima(isi) {
  const salin = Object.assign({}, isi || {});
  delete salin.kunci;
  /* surat lama yang dibuat sebelum nama disaring tetap aman saat ditayangkan */
  if (typeof salin.penerima === "string") salin.penerima = namaAman(salin.penerima);
  if (typeof salin.pengirim === "string") salin.pengirim = namaAman(salin.pengirim);
  return salin;
}
export function namaAman(s) { return String(s || "").replace(/[<>]/g, "").trim(); }
export function cocokKunci(kunci, jawab) {
  if (!kunci || !kunci.jenis) return true;
  if (kunci.jenis === "pin") return String(jawab || "").replace(/\D/g, "") === kunci.pin;
  if (kunci.jenis === "tanggal") return tanggalSah(jawab) === kunci.tanggal;
  return normalJawab(jawab) === normalJawab(kunci.jawab);
}
/* gerbang perlu ditampilkan? null = tidak; selain itu info aman untuk gerbang */
export function infoGerbang(isi, cookie, kode) {
  const k = isi && isi.kunci;
  if (!k) return null;
  const terbuka = !k.jenis || bacaCookie(cookie, "fvk_" + kode) === k.tiket;
  const tunggu = k.buka && Date.now() < k.buka;
  if (terbuka && !tunggu) return null;
  return {
    jenis: terbuka ? "" : k.jenis, tanya: k.tanya || "", petunjuk: k.petunjuk || "",
    panjangPin: k.pin ? k.pin.length : 0, buka: tunggu ? k.buka : 0, penerima: (isi && isi.penerima) || ""
  };
}
function bacaCookie(cookie, nama) {
  const m = String(cookie || "").match(new RegExp("(?:^|;\\s*)" + nama + "=([^;]+)"));
  return m ? m[1] : "";
}

/* diekspor juga untuk rekam/varian.mjs: data uji dibuat lewat aturan yang sama dengan pesanan sungguhan */
export async function rapikanIsi(env, kode, badan, lamaIsi, tema) {
  const p = badan.isi || {};
  const skema = TEMA_SKEMA[tema] || TEMA_SKEMA.bait;
  const isi = {
    /* nama tampil di petunjuk & judul tiap tema: tanda < dan > tidak pernah ada di nama
       orang, dan dibuang supaya tidak bisa dipakai menyisipkan HTML ke halaman surat */
    penerima: namaAman(teks(p.penerima, BATAS.penerima)),
    pengirim: namaAman(teks(p.pengirim, BATAS.pengirim)),
    surat: [0, 1, 2].map(i => teks((p.surat || [])[i], BATAS.surat)),
    /* kalimat di kartu kenangan (kartu.js); kosong = kalimat bawaan momen */
    kartu: teks(p.kartu, BATAS.kartu),
    lagu: null,
    foto: []
  };

  if (!isi.penerima) throw new Error("Nama penerima belum diisi.");
  if (!isi.pengirim) throw new Error("Nama pengirim belum diisi.");
  if (!isi.surat[0]) throw new Error("Surat bagian 1 belum diisi.");

  /* ── isian DASAR, beda per momen ──
     Birthday: ucapan + tanggal lahir + sembunyikan umur.
     Anniversary: jenis hari jadi + tanggal mulai + sembunyikan tahun.
     LDR: kota pengirim + kota penerima (dipakai tema Zona Waktu untuk
     menghitung jam & jarak live - tidak ada angka berulang di sini,
     beda struktur dari birthday/anniversary dengan sengaja).
     Graduation: jenjang + tanggal wisuda + sembunyikan tahun. */
  if (skema.momen === "anniversary") {
    isi.jenisHariJadi = JENIS_HARI_SAH.includes(p.jenisHariJadi) ? p.jenisHariJadi : "pacaran";
    isi.tanggalMulai = tanggalSah(p.tanggalMulai);
    isi.sembunyikanTahun = !!p.sembunyikanTahun;
    if (!isi.tanggalMulai) throw new Error("Tanggal mulai belum diisi.");
  } else if (skema.momen === "ldr") {
    isi.kotaPengirim = KOTA_SAH.includes(p.kotaPengirim) ? p.kotaPengirim : "";
    isi.kotaPenerima = KOTA_SAH.includes(p.kotaPenerima) ? p.kotaPenerima : "";
    if (!isi.kotaPengirim) throw new Error("Kota kamu belum dipilih.");
    if (!isi.kotaPenerima) throw new Error("Kota dianya belum dipilih.");
  } else if (skema.momen === "graduation") {
    isi.jenjang = JENJANG_SAH.includes(p.jenjang) ? p.jenjang : "s1";
    isi.tanggalWisuda = tanggalSah(p.tanggalWisuda);
    isi.sembunyikanTahun = !!p.sembunyikanTahun;
    if (!isi.tanggalWisuda) throw new Error("Tanggal wisuda belum diisi.");
  } else if (skema.momen === "getwell") {
    /* Get Well Soon: tanggal mulai sakit dipakai mesin tema untuk
       menghitung "hari ke-N" secara hidup - bukan angka tahunan yang
       berulang seperti birthday/anniversary/graduation. */
    isi.tanggalSakit = tanggalSah(p.tanggalSakit);
    isi.sembunyikanHari = !!p.sembunyikanHari;
    if (!isi.tanggalSakit) throw new Error("Tanggal mulai sakit belum diisi.");
  } else if (skema.momen === "askout") {
    /* Ask Out: tidak ada angka berulang (bukan umur/tahun jadian).
       Angka pribadinya justru tanggal & jam ajakan itu sendiri -
       dipakai mesin tema untuk jam menara dan tiga pilihan malam.
       Titik temu opsional: tidak semua ajakan punya tempat jemput. */
    isi.tanggalAjak = tanggalSah(p.tanggalAjak);
    isi.jamAjak = jamSah(p.jamAjak);
    isi.titikTemu = teks(p.titikTemu, BATAS.titikTemu);
    if (!isi.tanggalAjak) throw new Error("Tanggal ajakannya belum diisi.");
    if (!isi.jamAjak) throw new Error("Jam ajakannya belum diisi.");
  } else if (skema.momen === "lovenote" || skema.momen === "proposal" ||
             skema.momen === "apology" || skema.momen === "congrats" || skema.momen === "parting" ||
             skema.momen === "spesial") {
    /* Love Note: tidak butuh tanggal atau angka apa pun - surat sayang
       yang bisa dikirim hari apa saja. Hanya nama, foto, surat, dan isian
       khas temanya. */
  } else if (skema.momen === "confess") {
    /* Confess sengaja TIDAK punya isian dasar tambahan - tidak ada
       tanggal atau angka berulang yang masuk akal untuk satu
       pengakuan (beda dari birthday/anniversary/graduation yang
       semuanya berulang tahunan). Hanya nama, foto, surat, dan pesan
       rahasia di bawah. */
  } else {
    isi.ucapan = UCAPAN_SAH.includes(p.ucapan) ? p.ucapan : "selamat";
    isi.tanggalLahir = tanggalSah(p.tanggalLahir);
    isi.sembunyikanUmur = !!p.sembunyikanUmur;
    if (!isi.tanggalLahir) throw new Error("Tanggal lahir belum diisi.");
  }

  /* ── isian khas tema ──
     waPengirim dipakai semua tema untuk tombol balas WhatsApp
     penerima di penutup. Diisi dari nomor WA pembeli (kolom
     "whatsapp" di pesanan) - pembeli hampir selalu juga pengirimnya
     sendiri. */
  if (tema === "kado-riang") {
    isi.kupon = [0, 1, 2].map(i => teks((p.kupon || [])[i], BATAS.kupon));
    if (!isi.kupon[0] || !isi.kupon[1] || !isi.kupon[2]) throw new Error("Ketiga kupon belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "langit-harapan") {
    isi.kuis = [0, 1, 2].map(i => {
      const q = (p.kuis || [])[i] || {};
      return {
        tanya: teks(q.tanya, BATAS.kuisTanya),
        pilihan: [0, 1, 2].map(j => teks((q.pilihan || [])[j], BATAS.kuisPilihan)),
        benar: [0, 1, 2].includes(+q.benar) ? +q.benar : 0
      };
    });
    if (isi.kuis.some(q => !q.tanya || !q.pilihan[0] || !q.pilihan[1] || !q.pilihan[2]))
      throw new Error("Kuisnya belum lengkap. Tiap soal perlu pertanyaan dan 3 pilihan.");
    isi.harapan = [0, 1, 2].map(i => teks((p.harapan || [])[i], BATAS.harapan));
    if (!isi.harapan[0] || !isi.harapan[1] || !isi.harapan[2]) throw new Error("Ketiga harapan belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "getwell-365") {
    /* "36,5": tiap dosis punya teks + aturan pakainya, dibuka dari sekat
       kotak obat. `enakan` = 3 hal yang bikin penerima enakan, disusun
       jadi rutinitas malam. `airPesan` = tulisan di dasar gelas.
       `rahasia` = notifikasi di ponsel saat lampunya dimatikan. */
    isi.dosis = [0, 1, 2].map(i => {
      const d = (p.dosis || [])[i] || {};
      return {
        teks: teks(d.teks, BATAS.dosis),
        aturan: teks(d.aturan, BATAS.aturanDosis)
      };
    });
    if (isi.dosis.some(d => !d.teks)) throw new Error("Ketiga dosisnya belum diisi.");
    isi.enakan = [0, 1, 2].map(i => teks((p.enakan || [])[i], BATAS.enakan));
    if (isi.enakan.some(x => !x)) throw new Error("Ketiga hal yang bikin enakan belum diisi.");
    isi.airPesan = teks(p.airPesan, BATAS.airPesan);
    isi.rahasia = teks(p.rahasia, BATAS.rahasia);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "pasar-malam") {
    /* "Pasar Malam": `kegiatan` jadi label di leher empat botol lempar
       gelang (yang meleset berdiri lagi di kios pancing), `alasan` jadi
       tiga lapis gula kapas, `catatanTunda` jadi kalimat untuk pilihan
       "kapan pun kamu siap" di papan lampu. */
    isi.kegiatan = [0, 1, 2, 3].map(i => teks((p.kegiatan || [])[i], BATAS.kegiatan));
    if (isi.kegiatan.some(k => !k)) throw new Error("Keempat rencana di botolnya belum diisi.");
    isi.alasan = [0, 1, 2].map(i => teks((p.alasan || [])[i], BATAS.alasan));
    if (isi.alasan.some(a => !a)) throw new Error("Ketiga alasannya belum diisi.");
    isi.catatanTunda = teks(p.catatanTunda, BATAS.catatanTunda);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "zona-waktu") {
    /* "Dua Jendela" (menggantikan Zona Waktu lama, id tetap): `rutinitas`
       = 3 kebiasaan harian pengirim dengan jam di KOTANYA - dipakai kuis
       "jam segini aku lagi apa" & game samakan jadwal, jadi jamnya wajib
       jam sungguhan. `oleh` = isi paket 3 lapis. `tanggalKetemu`
       opsional (hitung mundur di penutup). */
    isi.rutinitas = [0, 1, 2].map(i => {
      const r = (p.rutinitas || [])[i] || {};
      return { jam: jamSah(r.jam), kegiatan: teks(r.kegiatan, BATAS.kegiatanRut) };
    });
    isi.rutinitas.forEach((r, i) => {
      if (!r.jam) throw new Error("Jam rutinitas " + (i + 1) + " belum diisi.");
      if (!r.kegiatan) throw new Error("Kegiatan rutinitas " + (i + 1) + " belum diisi.");
    });
    isi.oleh = [0, 1, 2].map(i => teks((p.oleh || [])[i], BATAS.oleh));
    if (isi.oleh.some(o => !o)) throw new Error("Ketiga isi paketnya belum diisi.");
    isi.tanggalKetemu = tanggalSah(p.tanggalKetemu);
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "rekonstruksi") {
    /* "Rekonstruksi Hari Pertama": empat kejadian di hari pertama -
       tempat (jadi nama bangunan di sketsa), jam (jadi jawaban game garis
       waktu & urutan pemutaran ulang, jadi WAJIB jam sungguhan), dan
       cerita singkat. `karakterPenerima`/`karakterPengirim` = tampilan
       dua sosok "dulu"; nilai asing jatuh ke bawaan. */
    isi.karakterPenerima = KARAKTER_SAH.includes(p.karakterPenerima) ? p.karakterPenerima : "perempuan";
    isi.karakterPengirim = KARAKTER_SAH.includes(p.karakterPengirim) ? p.karakterPengirim : "laki";
    isi.kejadian = [0, 1, 2, 3].map(i => {
      const k = (p.kejadian || [])[i] || {};
      return { tempat: teks(k.tempat, BATAS.tempatKj), jam: jamSah(k.jam), cerita: teks(k.cerita, BATAS.ceritaKj) };
    });
    isi.kejadian.forEach((k, i) => {
      if (!k.tempat) throw new Error("Tempat kejadian " + (i + 1) + " belum diisi.");
      if (!k.jam) throw new Error("Jam kejadian " + (i + 1) + " belum diisi.");
      if (!k.cerita) throw new Error("Cerita kejadian " + (i + 1) + " belum diisi.");
    });
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "rumah-contoh") {
    /* "Rumah Contoh": `janji` = satu janji per ruangan (teras, ruang tamu,
       dapur, halaman belakang); kamar membawa surat & kotak cincin.
       `penutup` = kalimat di bawah pertanyaan lamaran, opsional. */
    isi.janji = [0, 1, 2, 3].map(i => teks((p.janji || [])[i], BATAS.janji));
    if (isi.janji.some(j => !j)) throw new Error("Keempat janji untuk tiap ruangan belum diisi.");
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "kotak-musik") {
    /* "Kotak Musik Diservis" (Apology): `sadar` = tiga hal yang pengirim
       sadari, satu per roda gigi yang dipasang penerima. */
    isi.sadar = [0, 1, 2].map(i => teks((p.sadar || [])[i], BATAS.sadar));
    if (isi.sadar.some(x => !x)) throw new Error("Ketiga hal yang kamu sadari belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "garis-finis") {
    /* "Garis Finis" (Congrats): `pencapaian` = ukiran di medali;
       `sorakan` = tiga spanduk penonton selama 100 meter terakhir. */
    isi.pencapaian = teks(p.pencapaian, BATAS.pencapaian);
    if (!isi.pencapaian) throw new Error("Pencapaiannya belum diisi.");
    isi.sorakan = [0, 1, 2].map(i => teks((p.sorakan || [])[i], BATAS.sorakan));
    if (isi.sorakan.some(x => !x)) throw new Error("Ketiga sorakan penonton belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "pabrik-cokelat") {
    /* "Cokelat Buatan Sendiri" (Hari Spesial · Valentine): `alasan` = tiga
       alasan aku sayang kamu, ditulis di atas tiap cokelat yang dituang pas. */
    isi.alasan = [0, 1, 2].map(i => teks((p.alasan || [])[i], BATAS.alasanSayang));
    if (isi.alasan.some(x => !x)) throw new Error("Ketiga alasan kamu sayang dia belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "malam-takbiran") {
    /* "Malam Takbiran" (Hari Spesial · Idulfitri): `ucapan` = ucapan
       Lebaran pilihan pembeli; `maaf` = tiga maaf kecil, satu per baris
       anyaman ketupat yang rapi. */
    isi.ucapan = ["idulfitri", "maaf", "minal"].includes(p.ucapan) ? p.ucapan : "idulfitri";
    isi.maaf = [0, 1, 2].map(i => teks((p.maaf || [])[i], BATAS.maafLebaran));
    if (isi.maaf.some(x => !x)) throw new Error("Ketiga maaf kecil belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "pemutaran-perdana") {
    /* "Pemutaran Perdana" (Anniversary): `judulFilm` tercetak di tiket,
       papan lampu, dan kredit; `lokasi` = tiga lokasi syuting di kredit. */
    isi.judulFilm = teks(p.judulFilm, BATAS.judulFilm);
    if (!isi.judulFilm) throw new Error("Judul filmnya belum diisi.");
    isi.lokasi = [0, 1, 2].map(i => teks((p.lokasi || [])[i], BATAS.lokasiFilm));
    if (isi.lokasi.some(x => !x)) throw new Error("Ketiga lokasi syuting belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "celengan") {
    /* "Celengan Rindu" (LDR): `rencana` = tiga hal yang mau dilakukan
       waktu ketemu; tiap rencana jadi satu koin terakhir di celengan. */
    isi.rencana = [0, 1, 2].map(i => teks((p.rencana || [])[i], BATAS.rencanaKetemu));
    if (isi.rencana.some(x => !x)) throw new Error("Ketiga rencana waktu ketemu belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "koper") {
    /* "Koper ke Kotamu" (LDR): `barang` = tiga barang yang wajib dibawa
       penerima saat terbang ke kota pengirim. */
    isi.barang = [0, 1, 2].map(i => teks((p.barang || [])[i], BATAS.barangBawa));
    if (isi.barang.some(x => !x)) throw new Error("Ketiga barang yang wajib dibawa belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "radio") {
    /* "Radio Tengah Malam" (LDR): isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "sulam") {
    /* "Sulaman Dua Kota" (LDR): isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "persembahan") {
    /* "Halaman Persembahan": isian khasnya lewat TAMBAHAN. */
    if (isi.jenjang === "sma") throw new Error("Tema Halaman Persembahan untuk wisuda D3 sampai S3. Untuk SMA/SMK, pilih tema Graduation yang lain, ya.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "studio") {
    /* "Studio Foto Wisuda": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "edisi-kamu") {
    /* "Edisi Kamu": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "prosesi") {
    /* "Prosesi Wisuda": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "meja-dua") {
    /* "Makan Malam Pertama": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "payung") {
    /* "Payung Berdua": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "tumpeng") {
    /* "Tumpeng Syukuran": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "pengumuman") {
    /* "Papan Pengumuman": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "bubur") {
    /* "Semangkuk Bubur": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "titipan") {
    /* "Paket Titipan": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "tanaman") {
    /* "Tanaman yang Layu": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "cangkir") {
    /* "Cangkir yang Retak": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "bekal") {
    /* "Bekal Makan Siang": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "jemuran") {
    /* "Tali Jemuran": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "pesawat") {
    /* "Pesawat Kertas": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "kunci-cadangan") {
    /* "Kunci Cadangan": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "seserahan") {
    /* "Seserahan": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "lukis") {
    /* "Melukis Bersama": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "episode-kita") {
    /* "Episode Kita": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "selamanya") {
    /* "Selamanya": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "sampai-ketemu") {
    /* "Sampai Ketemu": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "komputer-lama") {
    /* "Komputer Lama": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "bangku-belakang") {
    /* "Kertas dari Bangku Belakang": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "mesin-capit") {
    /* "Mesin Capit": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "rekap-umurmu") {
    /* "Rekap Umurmu": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "balon-huruf") {
    /* "Balon Huruf": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "kapsul-waktu") {
    /* "Kapsul Waktu": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "buku-kita") {
    /* "Buku Kita": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "kalender-kita") {
    /* "Kalender Meja Kita": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "toko-bunga") {
    /* "Toko Bunga Kecil": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "gembok") {
    /* "Gembok di Jembatan": isian khasnya lewat TAMBAHAN. */
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "herbarium") {
    /* "Herbarium Kecil" (Hari Spesial · Hari Perempuan): `kagum` = tiga hal
       yang dikagumi pengirim, terbuka saat tiap bunga kering dicocokkan. */
    isi.kagum = [0, 1, 2].map(i => teks((p.kagum || [])[i], BATAS.kagum));
    if (isi.kagum.some(x => !x)) throw new Error("Ketiga hal yang kamu kagumi belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "hitung-mundur") {
    /* "Hitung Mundur di Atap" (Hari Spesial · Tahun Baru): `janji` = tiga
       rencana bersama untuk tahun depan, muncul saat tahunnya berganti. */
    isi.janji = [0, 1, 2].map(i => teks((p.janji || [])[i], BATAS.janjiTahun));
    if (isi.janji.some(x => !x)) throw new Error("Ketiga rencana tahun depan belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "rumah-menyala") {
    /* "Rumah yang Menyala" (Hari Spesial · Natal): `ucapan` = ucapan
       pembuka pilihan pembeli; `harapan` = tiga ornamen di pohon yang
       menyala setelah kabel lampunya dirangkai. */
    isi.ucapan = ["selamat", "merry"].includes(p.ucapan) ? p.ucapan : "selamat";
    isi.harapan = [0, 1, 2, 3].map(i => teks((p.harapan || [])[i], BATAS.harapanNatal));
    if (isi.harapan.some(x => !x)) throw new Error("Keempat harapan untuk ornamen pohonnya belum diisi.");
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "stasiun-terakhir") {
    /* "Stasiun Terakhir" (Parting Ways): `stasiun` = tiga tempat kenangan
       (nama + satu kalimat) yang disinggahi kereta lewat permainan wesel;
       `penutup` = kalimat perpisahan, opsional. */
    isi.stasiun = [0, 1, 2].map(i => {
      const x = (p.stasiun || [])[i] || {};
      return { nama: teks(x.nama, BATAS.namaStasiun), kenangan: teks(x.kenangan, BATAS.kenangan) };
    });
    if (isi.stasiun.some(x => !x.nama || !x.kenangan)) throw new Error("Ketiga stasiun kenangan (nama dan ceritanya) belum diisi.");
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "confess-kunang") {
    /* "Toples Kunang-Kunang": `kunang` = tiga hal kecil yang pengirim
       simpan tentang penerima, satu per kunang-kunang yang ditampung
       (game 1); `sejak` = sejak kapan suka, tersusun dari pasangan nyala
       (game 2); `rahasia` = kalimat penutup, opsional. */
    isi.kunang = [0, 1, 2].map(i => teks((p.kunang || [])[i], BATAS.kunangKu));
    if (isi.kunang.some(k => !k)) throw new Error("Ketiga hal kecil untuk kunang-kunangnya belum diisi.");
    isi.sejak = teks(p.sejak, BATAS.sejak);
    if (!isi.sejak) throw new Error("Sejak kapan kamu suka dia belum diisi.");
    isi.rahasia = teks(p.rahasia, BATAS.rahasia);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "kasus-pengirim") {
    /* "Kasus Pengirim Tanpa Nama": `catatan` = kertas tanpa nama di meja
       langganan (bukti 1), `pesanan` = kebiasaan pesanan si pengirim yang
       diceritakan barista (bukti 2), `tahu` = tulisan di balik foto, satu
       hal yang cuma pengirim tahu tentang penerima (bukti penentu).
       `karakter` = tampilan detektifnya; di luar daftar jatuh ke
       perempuan. Inisial di kertas dihitung mesin tema dari nama
       pengirim, jadi tidak perlu diisi. */
    isi.karakter = KARAKTER_SAH.includes(p.karakter) ? p.karakter : "perempuan";
    isi.catatan = teks(p.catatan, BATAS.catatan);
    if (!isi.catatan) throw new Error("Isi kertas tanpa namanya belum diisi.");
    isi.pesanan = teks(p.pesanan, BATAS.pesanan);
    if (!isi.pesanan) throw new Error("Pesanan langgananmu belum diisi.");
    isi.tahu = teks(p.tahu, BATAS.tahu);
    if (!isi.tahu) throw new Error("Hal kecil yang cuma kamu tahu belum diisi.");
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else if (tema === "lewat-duluan") {
    /* "Dia Lewat Sini Duluan": `kebiasaan` = tulisan di rak mug dapur,
       `kangen` = tiga kertas di tas yang menyisakan kursi halte,
       `barang` = tiga barang kesukaan penerima di rak minimarket (game),
       `penutup` = kalimat terakhir saat lampu jalan menyala. */
    isi.kebiasaan = teks(p.kebiasaan, BATAS.kebiasaan);
    if (!isi.kebiasaan) throw new Error("Kebiasaan kecilnya belum diisi.");
    isi.kangen = [0, 1, 2].map(i => teks((p.kangen || [])[i], BATAS.kangen));
    if (isi.kangen.some(k => !k)) throw new Error("Ketiga hal yang kamu kangenin belum diisi.");
    isi.barang = [0, 1, 2].map(i => teks((p.barang || [])[i], BATAS.barang));
    if (isi.barang.some(b => !b)) throw new Error("Ketiga barang kesukaannya belum diisi.");
    isi.penutup = teks(p.penutup, BATAS.penutup);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  } else {
    /* bait, kapal-botol & loker-terakhir: satu pesan rahasia,
       diungkap di balik lapisan interaktif tema masing-masing. */
    isi.rahasia = teks(p.rahasia, BATAS.rahasia);
    isi.waPengirim = teks(badan.whatsapp, BATAS.whatsapp);
  }
  const tb = TAMBAHAN[tema];
  if (tb) {
    isi[tb.kunci] = Array.from({ length: tb.n }, (_, i) => teks((p[tb.kunci] || [])[i], tb.batas));
    if (isi[tb.kunci].some(x => !x)) throw new Error(tb.galat);
  }

  /* Standar foto: skema.foto = urutan slot, "T" tegak 3:4 / "R" mendatar
     4:3. Tema lama tanpa skema.foto = nfoto slot tegak. Tiap foto
     menyimpan bentuk, titik fokus (fx/fy, 0–100) dan nomor slotnya. */
  const slot = (skema.foto || "T".repeat(skema.nfoto)).split("");
  const nfoto = slot.length;
  const fokus = v => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 50; };
  const fotoLama = (lamaIsi && lamaIsi.foto) || [];
  const masuk = Array.isArray(badan.foto) ? badan.foto : [];

  for (let i = 0; i < nfoto; i++) {
    const f = masuk[i] || {};
    const caption = teks(f.caption, BATAS.caption);
    if (f.data && String(f.data).length > 32) {
      const mime = /^image\/(png|webp|jpeg)$/.test(f.mime || "") ? f.mime : "image/jpeg";
      isi.foto.push({ src: await simpanFoto(env, kode, i + 1, f.data, mime), caption, bentuk: slot[i], fx: fokus(f.fx), fy: fokus(f.fy), slot: i });
    } else {
      const lama = fotoLama.find(x => x && x.slot === i) || (fotoLama.every(x => !x || x.slot == null) ? fotoLama[i] : null);
      if (lama && lama.src) isi.foto.push({ src: lama.src, caption, bentuk: slot[i], fx: fokus(f.fx != null ? f.fx : lama.fx), fy: fokus(f.fy != null ? f.fy : lama.fy), slot: i });
    }
  }
  if (isi.foto.length < nfoto) throw new Error(isi.foto.length ? "Masih ada " + (nfoto - isi.foto.length) + " foto yang belum diunggah. Semua " + nfoto + " foto wajib diisi." : "Semua " + nfoto + " foto wajib diunggah.");
  isi.lagu = await rapikanLagu(env, kode, p.lagu, lamaIsi && lamaIsi.lagu);
  const kunci = rapikanKunci(p.kunci, lamaIsi && lamaIsi.kunci);
  if (kunci) isi.kunci = kunci;
  return isi;
}

/* ══════════════════ email ══════════════════ */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* Email "surat jadi". Empat tautan di dalamnya punya tujuan berbeda, jadi tiap
   tautan diberi kotak sendiri dengan label: mana yang dikirim ke penerima, mana
   yang hanya untuk pembeli. Urutannya mengikuti yang paling dulu dibutuhkan. */
function tautanEmail(o) {
  return {
    surat: o.asal + "/s/" + o.kode,
    qr: o.asal + "/selesai?kode=" + o.kode + "#qr",
    edit: o.asal + "/edit/" + o.token,
    perpanjang: o.asal + "/perpanjang/" + o.token
  };
}
function kotakEmail(k) {
  return `<div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:22px 24px;margin-top:14px">
    <div style="font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:${k.warna};margin-bottom:6px">${k.label}</div>
    <h2 style="margin:0 0 6px;font-size:17px;font-weight:600;line-height:1.35;color:#1B1B2F">${k.judul}</h2>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#4E4A5E">${k.isi}</p>
    <a href="${esc(k.url)}" style="display:block;background:${k.utama ? "#E8734A" : "#FFFDF8"};color:${k.utama ? "#ffffff" : "#3B3168"};border:1.5px solid ${k.utama ? "#E8734A" : "#3B3168"};text-decoration:none;text-align:center;padding:12px 18px;border-radius:12px;font-weight:600;font-size:15px">${k.tombol}</a>
    ${k.tampilUrl ? `<p style="margin:10px 0 0;font-size:12.5px;line-height:1.6;color:#8A8598;word-break:break-all">${esc(k.url)}</p>` : ""}
  </div>`;
}
function badanEmail(o) {
  const t = tautanEmail(o), dia = esc(o.penerima || "dia");
  const sampai = o.simpanSampai ? "sampai <strong>" + tglPanjang(o.simpanSampai) + "</strong>" : "selama " + BULAN_SIMPAN + " bulan";
  const batasEdit = o.batasEdit ? "sampai <strong>" + tglPanjang(o.batasEdit) + "</strong>" : "selama " + HARI_EDIT + " hari";
  return `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 6px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;line-height:1.3">Suratmu untuk ${dia} sudah jadi.</h1>
  <p style="margin:0 0 6px;font-size:15px;line-height:1.6;color:#4E4A5E">Ada empat kotak di email ini. Dua yang pertama untuk dikirim ke ${dia}, sisanya untukmu sendiri.</p>
  ${kotakEmail({ warna: "#C95A33", label: "1 · Untuk dikirim ke " + dia, judul: "Kode QR untuk " + dia, utama: true,
    isi: "Cara paling manis mengirim suratnya. Pilih bentuknya (hati, amplop, atau sederhana), simpan gambarnya, lalu kirim lewat chat atau cetak dan selipkan di kado. " + dia + " cukup memindainya dengan kamera HP.", url: t.qr, tombol: "Ambil kode QR" })}
  ${kotakEmail({ warna: "#C95A33", label: "2 · Untuk dikirim ke " + dia, judul: "Tautan surat", tampilUrl: true,
    isi: "Lebih praktis? Salin tautannya atau teruskan lewat chat ke " + dia + ". Isinya sama dengan kode QR di atas.", url: t.surat, tombol: "Buka suratnya" })}
  ${kotakEmail({ warna: "#3B3168", label: "3 · Hanya untuk kamu", judul: "Ubah isi surat sendiri",
    isi: "Salah ketik atau mau ganti foto? Ubah sendiri lewat tautan ini, tanpa perlu menghubungi kami. Bisa dipakai berkali-kali " + batasEdit + ", juga setelah suratnya kamu kirim. Tautan dan kode QR-nya tetap sama. Jangan dikirim ke " + dia + ", ya.", url: t.edit, tombol: "Ubah isi surat" })}
  ${kotakEmail({ warna: "#3B3168", label: "4 · Hanya untuk kamu", judul: "Masa simpan",
    isi: "Suratnya bisa dibuka " + sampai + ". Kami kirim pengingat " + HARI_PENGINGAT + " hari sebelum masanya habis, dan kamu bisa menambah masa simpannya kapan saja.", url: t.perpanjang, tombol: "Perpanjang masa simpan" })}
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">
    Kode pesanan <strong>${esc(o.kode)}</strong>. Ada kendala? Balas email ini atau hubungi kami lewat WhatsApp.
  </p>
</div></body></html>`;
}
/* versi teks polos: dipakai aplikasi email yang tidak menampilkan HTML, dan membantu email tidak dianggap spam */
function teksEmail(o) {
  const t = tautanEmail(o), dia = o.penerima || "dia";
  return [
    "Hai, Forevers!", "", "Suratmu untuk " + dia + " sudah jadi.", "",
    "1. KODE QR, pilih bentuk hati, amplop, atau sederhana (untuk dikirim ke " + dia + ")", t.qr, "",
    "2. TAUTAN SURAT (untuk dikirim ke " + dia + ", isinya sama)", t.surat, "",
    "3. UBAH ISI SURAT SENDIRI (hanya untuk kamu, berlaku " + HARI_EDIT + " hari, jangan dikirim ke " + dia + ")", t.edit, "",
    "4. MASA SIMPAN (hanya untuk kamu): surat bisa dibuka " + (o.simpanSampai ? "sampai " + tglPanjang(o.simpanSampai) : "selama " + BULAN_SIMPAN + " bulan") + ". Perpanjang di sini:", t.perpanjang, "",
    "Kode pesanan " + o.kode + ". Ada kendala? Balas email ini."
  ].join("\n");
}

async function kirimEmail(env, o) {
  if (!env.RESEND_API_KEY || !o.email) return { ok: false, pesan: "Email tidak dikirim." };
  const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
  const r = await kirimResend(env, {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: "Foreverse <" + dari + ">",
      to: [o.email],
      reply_to: dari,
      subject: "Suratmu untuk " + o.penerima + " sudah jadi",
      html: badanEmail(o),
      text: teksEmail(o)
    })
  });
  if (!r.ok) return { ok: false, pesan: "Resend menolak: " + (await r.text()).slice(0, 200) };
  return { ok: true };
}

async function kirimEmailKode(env, db, kode, asal) {
  const b = await db.prepare(`SELECT * FROM pesanan WHERE kode=?`).bind(kode).first();
  if (!b) return { ok: false, pesan: "Pesanan tidak ditemukan." };
  const isi = JSON.parse(b.isi || "{}");
  const hasil = await kirimEmail(env, {
    email: b.email, kode: b.kode, token: b.token, penerima: isi.penerima || "", asal,
    batasEdit: b.batas_edit, simpanSampai: b.simpan_sampai
  });
  if (hasil.ok) await db.prepare(`UPDATE pesanan SET email_terkirim=1 WHERE kode=?`).bind(kode).run();
  else if (b.email) await catatKejadian(env, db, "email gagal", hasil.pesan, kode);
  return hasil;
}

/* Kabar ke pembeli saat suratnya pertama kali dibuka - dikirim sekali saja. */
async function kirimEmailDibuka(env, b, asal) {
  if (!env.RESEND_API_KEY || !b.email) return;
  const isi = JSON.parse(b.isi || "{}");
  const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
  await kirimResend(env, {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: "Foreverse <" + dari + ">", to: [b.email], reply_to: dari,
      subject: "Suratmu untuk " + (isi.penerima || "dia") + " sudah dibuka",
      html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.35">Suratmu sudah sampai.</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4E4A5E">
      Surat untuk <strong>${esc(isi.penerima || "")}</strong> baru saja dibuka untuk pertama kalinya. Sekarang tinggal tunggu reaksinya.
    </p>
    <p style="margin:12px 0 0;font-size:14px;line-height:1.65;color:#8A8598">Kalau dia menulis balasan di akhir surat, balasannya langsung masuk ke email ini.</p>
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Kode pesanan <strong>${esc(b.kode)}</strong>.</p>
</div></body></html>`
    })
  }).catch(() => {});
}

/* ══════════════════ balasan dari penerima ══════════════════
   Penerima menulis balasan di penutup surat; isinya TIDAK disimpan di
   database - langsung dikirim ke email pembeli. Yang dicatat hanya
   jumlahnya (n_balas), supaya batasnya bisa dijaga. */
const MAKS_BALAS = 3, PANJANG_BALAS = 600;
async function kirimEmailBalasan(env, b, isiBalas) {
  if (!env.RESEND_API_KEY || !b.email) return { ok: false };
  const isi = JSON.parse(b.isi || "{}");
  const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
  const r = await kirimResend(env, {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: "Foreverse <" + dari + ">", to: [b.email], reply_to: dari,
      subject: (isi.penerima || "Dia") + " membalas suratmu",
      html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E"><strong>${esc(isi.penerima || "Dia")}</strong> menulis balasan untukmu:</p>
    <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:19px;line-height:1.6;white-space:pre-wrap">${esc(isiBalas)}</p>
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Balasan ini hanya dikirim ke emailmu dan tidak kami simpan. Kode pesanan <strong>${esc(b.kode)}</strong>.</p>
</div></body></html>`
    })
  }).catch(() => null);
  return { ok: !!(r && r.ok) };
}

/* ══════════════════ pelunasan ══════════════════ */

async function lunasi(env, db, kode, asal) {
  const b = await db.prepare(`SELECT * FROM pesanan WHERE kode=?`).bind(kode).first();
  if (!b || b.status === "lunas") return;
  const skr = Date.now();
  /* atomik: hanya satu dari beberapa notifikasi serentak yang lolos syarat
     status!='lunas' - sisanya berhenti di sini (tanpa email & promo dobel) */
  const u = await db.prepare(`UPDATE pesanan SET status='lunas', dibayar=?, batas_edit=?, simpan_sampai=? WHERE kode=? AND status!='lunas'`)
    .bind(skr, skr + HARI_EDIT * 86400000, tambahBulan(skr, BULAN_SIMPAN), kode).run();
  if (!u || !u.meta || !u.meta.changes) return;
  /* jatah promo sudah dipesan atomik di /api/bayar (promo_kunci); pesanan lama
     yang dibayar sebelum aturan itu ada dihitung di sini */
  if (b.promo && !b.promo_kunci) await db.prepare(`UPDATE promo SET terpakai=terpakai+1 WHERE kode=?`).bind(b.promo).run();
  await kirimEmailKode(env, db, kode, asal);
  const isi = (() => { try { return JSON.parse(b.isi || "{}"); } catch (_) { return {}; } })();
  await kabarPemilik(env, { jenis: "surat", kode, tema: b.tema, total: b.total, harga: b.jumlah, metode: b.metode,
    promo: b.promo, potongan: b.potongan, faktur: b.order_id, waktu: skr, penerima: isi.penerima, pengirim: isi.pengirim });
}

/* Email ke pemilik setiap kali ada pembayaran masuk (surat baru atau perpanjangan).
   Sekali per pembayaran: dipanggil hanya oleh pemanggil yang lolos UPDATE atomik
   status!='lunas', jadi notifikasi DOKU dobel dan cek ulang 15 menit tidak
   membuat email kedua. Tidak memuat isi surat, email, atau nomor pembeli. */
const NAMA_TEMA = {
  "bait": "Bait", "kado-riang": "Kado Riang", "langit-harapan": "Langit Harapan", "kapal-botol": "Kapal dalam Botol",
  "rekonstruksi": "Rekonstruksi Hari Pertama", "pemutaran-perdana": "Pemutaran Perdana", "zona-waktu": "Dua Jendela",
  "loker-terakhir": "Loker Terakhir", "kotak-musik": "Kotak Musik Diservis", "lewat-duluan": "Dia Lewat Sini Duluan",
  "garis-finis": "Garis Finis", "pasar-malam": "Pasar Malam", "confess-kunang": "Toples Kunang-Kunang",
  "kasus-pengirim": "Kasus Pengirim Tanpa Nama", "getwell-365": "36,5", "stasiun-terakhir": "Stasiun Terakhir",
  "rumah-contoh": "Rumah Contoh", "rumah-menyala": "Rumah yang Menyala", "hitung-mundur": "Hitung Mundur di Atap", "herbarium": "Herbarium Kecil", "celengan": "Celengan Rindu", "koper": "Koper ke Kotamu", "gembok": "Gembok di Jembatan", "toko-bunga": "Toko Bunga Kecil", "buku-kita": "Buku Kita", "kalender-kita": "Kalender Meja Kita", "kapsul-waktu": "Kapsul Waktu", "rekap-umurmu": "Rekap Umurmu", "balon-huruf": "Balon Huruf", "mesin-capit": "Mesin Capit", "komputer-lama": "Komputer Lama", "bangku-belakang": "Kertas dari Bangku Belakang", "sampai-ketemu": "Sampai Ketemu", "episode-kita": "Episode Kita", "selamanya": "Selamanya", "lukis": "Melukis Bersama", "seserahan": "Seserahan", "kunci-cadangan": "Kunci Cadangan", "pesawat": "Pesawat Kertas", "jemuran": "Tali Jemuran", "bekal": "Bekal Makan Siang", "cangkir": "Cangkir yang Retak", "tanaman": "Tanaman yang Layu", "titipan": "Paket Titipan", "bubur": "Semangkuk Bubur", "pengumuman": "Papan Pengumuman", "tumpeng": "Tumpeng Syukuran", "payung": "Payung Berdua", "meja-dua": "Makan Malam Pertama", "edisi-kamu": "Edisi Kamu", "prosesi": "Prosesi Wisuda", "studio": "Studio Foto Wisuda", "persembahan": "Halaman Persembahan", "sulam": "Sulaman Dua Kota", "radio": "Radio Tengah Malam",
  "pabrik-cokelat": "Cokelat Buatan Sendiri", "malam-takbiran": "Malam Takbiran"
};
const rupiah = n => "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID");
async function kabarPemilik(env, o) {
  try {
    if (!env.RESEND_API_KEY) return;
    const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
    const total = Number(o.total) || 0, gratis = total === 0;
    const judul = o.jenis === "perpanjang" ? "Perpanjangan masa simpan" : "Surat baru";
    const waktu = new Date(o.waktu || Date.now()).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";
    const baris = [
      ["Jenis", judul],
      ["Tema", NAMA_TEMA[o.tema] || o.tema || "-"],
      o.harga !== undefined && o.harga !== null ? ["Harga surat", rupiah(o.harga)] : null,
      o.promo ? ["Promo", o.promo + (o.potongan ? " (potongan " + rupiah(o.potongan) + ")" : "")] : null,
      ["Total dibayar", gratis ? "Rp0 (gratis, tanpa DOKU)" : rupiah(total)],
      ["Metode", gratis ? "-" : (o.metode || "QRIS")],
      ["Kode pesanan", o.kode],
      o.faktur ? ["Nomor faktur DOKU", o.faktur] : null,
      ["Waktu", waktu]
    ].filter(Boolean);
    const html = `<!doctype html><html lang="id"><body style="margin:0;background:#FBFAF7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16161A">
<div style="max-width:480px;margin:0 auto;padding:28px 20px">
  <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:18px">Foreverse · untuk pemilik</div>
  <div style="background:#fff;border:1px solid #E4E2DC;border-radius:18px;padding:22px 24px">
    <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${gratis ? "#3B3168" : "#1E7A4F"}">${gratis ? "Pesanan gratis" : "Pembayaran berhasil"}</div>
    <div style="font-size:30px;font-weight:700;margin:6px 0 2px">${gratis ? "Rp0" : rupiah(total)}</div>
    <div style="font-size:14px;color:#4E4A5E;margin-bottom:16px">${esc(judul)} · ${esc(NAMA_TEMA[o.tema] || o.tema || "")}</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${baris.map(([k, v]) =>
      `<tr><td style="padding:7px 0;color:#8A8598;border-top:1px solid #F0EEE9;width:42%">${esc(k)}</td><td style="padding:7px 0;border-top:1px solid #F0EEE9;font-weight:600">${esc(String(v))}</td></tr>`).join("")}</table>
  </div>
  <p style="font-size:12.5px;line-height:1.6;color:#8A8598;margin:16px 2px 0">${gratis ? "" : "Dana masuk ke saldo DOKU sesuai jadwal pencairan DOKU. "}Rinciannya ada di /developer → Pesanan.</p>
</div></body></html>`;
    await kirimResend(env, {
      method: "POST",
      headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        from: "Foreverse Kasir <" + dari + ">",
        to: [env.EMAIL_PEMILIK || dari],
        subject: (gratis ? "Pesanan gratis" : "Pembayaran masuk " + rupiah(total)) + " · " + judul + " · " + (NAMA_TEMA[o.tema] || o.tema || ""),
        html,
        text: baris.map(([k, v]) => k + ": " + v).join("\n")
      })
    });
  } catch (_) { /* kabar ke pemilik tidak boleh menggagalkan alur pembeli */ }
}

/* ══════════════════ masa simpan ══════════════════ */

function tambahBulan(ms, n) { const d = new Date(ms); d.setUTCMonth(d.getUTCMonth() + n); return d.getTime(); }
function tglPanjang(ms) {
  return new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}

/* Dijalankan sekali sehari oleh Cron Trigger (lihat worker.js & wrangler.jsonc):
   1. email pengingat ke pembeli 14 hari sebelum masa simpan habis - sekali saja;
   2. surat yang masa simpannya habis: foto & lagu dihapus, isi dan kontak dikosongkan,
      tautan dinonaktifkan. Yang tersisa hanya catatan transaksi (kode, tema, jumlah, tanggal).
   Pesanan lunas sebelum aturan ini dibuat (simpan_sampai masih kosong) ikut
   diberi masa simpan: BULAN_SIMPAN bulan sejak tanggal bayarnya, paling cepat 30 hari
   dari sekarang supaya pembelinya tetap sempat menerima pengingat. */
export async function rawatHarian(env) {
  if (!env.DB) return { ok: false };
  const db = env.DB;
  await siapkan(db);
  await bersihkan(db, env);
  const skr = Date.now();
  let diingatkan = 0, dihapus = 0;

  /* aturan masa simpan diperpendek (6 → 2 bulan, 31-10-2026): pesanan yang
     belum pernah diperpanjang ikut aturan baru, tetap minimal 30 hari dari sekarang */
  const kepanjangan = await db.prepare(`SELECT kode,dibayar,dibuat,simpan_sampai FROM pesanan
    WHERE status='lunas' AND simpan_sampai IS NOT NULL AND COALESCE(n_panjang,0)=0`).all();
  for (const b of (kepanjangan.results || [])) {
    const seharusnya = Math.max(tambahBulan(b.dibayar || b.dibuat || skr, BULAN_SIMPAN), skr + 30 * 86400000);
    if (b.simpan_sampai > seharusnya + 86400000)
      await db.prepare(`UPDATE pesanan SET simpan_sampai=? WHERE kode=?`).bind(seharusnya, b.kode).run();
  }
  const lama = await db.prepare(`SELECT kode,dibayar,dibuat FROM pesanan
    WHERE status='lunas' AND simpan_sampai IS NULL`).all();
  for (const b of (lama.results || [])) {
    const sampai = Math.max(tambahBulan(b.dibayar || b.dibuat || skr, BULAN_SIMPAN), skr + 30 * 86400000);
    await db.prepare(`UPDATE pesanan SET simpan_sampai=? WHERE kode=?`).bind(sampai, b.kode).run();
  }

  const atur = await bacaPengaturan(db);
  const ingat = await db.prepare(`SELECT kode,token,email,isi,simpan_sampai FROM pesanan
    WHERE status='lunas' AND aktif=1 AND pengingat IS NULL AND simpan_sampai IS NOT NULL
      AND simpan_sampai > ? AND simpan_sampai <= ?`).bind(skr, skr + HARI_PENGINGAT * 86400000).all();
  for (const b of (ingat.results || [])) {
    if (env.RESEND_API_KEY && b.email) {
      const isi = JSON.parse(b.isi || "{}");
      const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
      const r = await kirimResend(env, {
        method: "POST",
        headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
          from: "Foreverse <" + dari + ">", to: [b.email], reply_to: dari,
          subject: "Surat untuk " + (isi.penerima || "dia") + " disimpan sampai " + tglPanjang(b.simpan_sampai),
          html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.35">Simpan kenangannya, ya.</h1>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4E4A5E">
      Surat untuk <strong>${esc(isi.penerima || "")}</strong> masih bisa dibuka sampai <strong>${esc(tglPanjang(b.simpan_sampai))}</strong>.
      Setelah itu foto dan isinya kami hapus untuk menjaga privasi kalian.
    </p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#4E4A5E">Kalau ada foto atau kalimat yang ingin kamu simpan, buka suratnya dan simpan sekarang.</p>
    <a href="https://foreverse.id/s/${esc(b.kode)}?pratinjau=1" style="display:block;background:#E8734A;color:#fff;text-decoration:none;text-align:center;padding:14px 18px;border-radius:12px;font-weight:600;font-size:15px">Buka suratnya</a>
    ${b.token ? `<a href="https://foreverse.id/perpanjang/${esc(b.token)}" style="display:block;margin-top:10px;border:1.5px solid #3B3168;color:#3B3168;text-decoration:none;text-align:center;padding:12px 18px;border-radius:12px;font-weight:600;font-size:15px">Perpanjang ${BULAN_PERPANJANG} bulan · Rp${atur.hargaPerpanjang.toLocaleString("id-ID")}</a>` : ""}
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Kode pesanan <strong>${esc(b.kode)}</strong>.</p>
</div></body></html>`
        })
      }).catch(() => null);
      if (!r || !r.ok) { await catatKejadian(env, db, "email pengingat gagal", r ? String(r.status) : "jaringan", b.kode); continue; }
    }
    await db.prepare(`UPDATE pesanan SET pengingat=? WHERE kode=?`).bind(skr, b.kode).run();
    diingatkan++;
  }

  const habis = await db.prepare(`SELECT kode FROM pesanan WHERE status IN ('lunas','refund')
    AND simpan_sampai IS NOT NULL AND simpan_sampai <= ? AND isi != '{}'`).bind(skr).all();
  dihapus = await lupakanPesanan(env, db, (habis.results || []).map(b => b.kode), "masa simpan", false);
  const ingatMomen = await kirimPengingatJatuhTempo(env, db);
  let cadangan = null;
  try { cadangan = await cadangkanHarian(env, db); }
  catch (e) { await catatKejadian(env, db, "cadangan harian gagal", e && e.message, ""); }
  return { ok: true, diingatkan, dihapus, ingatMomen, cadangan };
}

/* ══════════════════ "Ingetin aku" ══════════════════ */
const HARI_SEBELUM_INGAT = 7;
const NAMA_BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
function tanggalIngat(isi) {
  if (isi.tanggalLahir) return { jenis: "ultah", tgl: isi.tanggalLahir };
  if (isi.tanggalMulai) return { jenis: "jadian", tgl: isi.tanggalMulai };
  return null;
}
/* hari ini menurut WIB, sebagai Date UTC tengah malam */
function hariIniWib() { const d = new Date(Date.now() + 7 * 3600000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
function berikutnya(bulan, hari, dari) {
  const y0 = new Date(dari).getUTCFullYear();
  for (const y of [y0, y0 + 1]) {
    const kabisat = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const h = bulan === 2 && hari === 29 && !kabisat ? 28 : hari;
    const t = Date.UTC(y, bulan - 1, h);
    if (t >= dari) return t;
  }
}
function judulIngat(r) {
  return r.jenis === "ultah" ? "Ulang tahun " + (r.nama || "dia") : "Hari jadi kalian";
}
async function kirimEmailIngat(env, r, asal, konfirmasi) {
  if (!env.RESEND_API_KEY || !r.email) return false;
  const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
  const tgl = r.hari + " " + NAMA_BULAN[r.bulan - 1];
  const batal = asal + "/api/ingat/batal?id=" + r.id;
  const momen = r.jenis === "ultah" ? "Birthday" : "Anniversary";
  const judul = konfirmasi
    ? "Siap, kami ingatkan menjelang " + judulIngat(r).toLowerCase().replace(/^ulang/, "ulang")
    : judulIngat(r) + " tinggal " + HARI_SEBELUM_INGAT + " hari lagi";
  const isi = konfirmasi
    ? `Kami akan mengirim satu email ${HARI_SEBELUM_INGAT} hari sebelum <strong>${esc(tgl)}</strong>, supaya kamu sempat menyiapkan sesuatu. Cuma itu, tidak ada promosi lain.`
    : `<strong>${esc(tgl)}</strong> sebentar lagi. Mau menyiapkan surat baru untuknya? Masih ada waktu untuk menulisnya.`;
  const r2 = await kirimResend(env, {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: "Foreverse <" + dari + ">", to: [r.email], reply_to: dari, subject: judul,
      html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.35">${esc(judul)}</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:#4E4A5E">${isi}</p>
    ${konfirmasi ? "" : `<a href="${esc(asal + "/template?momen=" + momen)}" style="display:block;background:#E8734A;color:#fff;text-decoration:none;text-align:center;padding:14px 18px;border-radius:12px;font-weight:600;font-size:15px">Lihat tema ${momen}</a>`}
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Tidak mau diingatkan? <a href="${esc(batal)}" style="color:#8A8598">Hapus pengingat ini</a>, nanti tanggal dan namanya langsung kami hapus.</p>
</div></body></html>`
    })
  }).catch(() => null);
  return !!(r2 && r2.ok);
}
async function kirimPengingatJatuhTempo(env, db) {
  const hariIni = hariIniWib();
  const semua = await db.prepare(`SELECT * FROM pengingat`).all();
  let n = 0;
  for (const r of (semua.results || [])) {
    const t = berikutnya(r.bulan, r.hari, hariIni);
    if (Math.round((t - hariIni) / 86400000) !== HARI_SEBELUM_INGAT) continue;
    if (await kirimEmailIngat(env, r, "https://foreverse.id", false)) {
      await db.prepare(`DELETE FROM pengingat WHERE id=?`).bind(r.id).run();
      n++;
    } else await catatKejadian(env, db, "email pengingat momen gagal", r.jenis, r.kode);
  }
  return n;
}

/* ══════════════════ pengaturan dari /developer ══════════════════ */
const HARGA_PERPANJANG = 5000;      // bawaan; bisa diubah di /developer
const BULAN_PERPANJANG = 2;
async function bacaPengaturan(db) {
  const r = await db.prepare(`SELECT kunci,nilai FROM pengaturan`).all();
  const m = {};
  for (const x of (r.results || [])) m[x.kunci] = x.nilai;
  let mati = [];
  try { mati = JSON.parse(m.tema_mati || "[]").filter(t => TEMA_SKEMA[t]); } catch (_) {}
  return {
    harga: m.harga !== undefined && Number(m.harga) >= 0 ? Number(m.harga) : HARGA,
    hargaPerpanjang: m.harga_perpanjang !== undefined && Number(m.harga_perpanjang) >= 0 ? Number(m.harga_perpanjang) : HARGA_PERPANJANG,
    temaMati: mati,
    tutup: m.tutup || "",                // kosong = buka; berisi pesan = pesanan baru ditutup sementara
    metode: gabungMetode(m.metode)
  };
}
/* metode yang dibuka + biayanya: bawaan di kode, ditimpa pengaturan "metode" */
function gabungMetode(json) {
  let atur = {}; try { atur = JSON.parse(json || "{}"); } catch (_) {}
  return DOKU.metodeTersedia.map(m => {
    const a = atur[m.kode] || {};
    return Object.assign({}, m, {
      aktif: a.aktif === undefined ? m.aktif : !!a.aktif,
      tetap: a.tetap === undefined ? m.tetap : Math.max(0, Math.round(Number(a.tetap) || 0)),
      persen: a.persen === undefined ? m.persen : Math.max(0, Math.min(10, Number(a.persen) || 0)),
      min: a.min === undefined ? m.min : Math.max(1, Math.round(Number(a.min) || 1))
    });
  });
}
function biayaMetode(m, harga) { return harga > 0 ? m.tetap + Math.ceil(harga * m.persen / 100) : 0; }
function pilihMetode(daftar, kode) {
  const aktif = daftar.filter(m => m.aktif);
  return (kode ? aktif.find(m => m.kode === kode) : aktif[0]) || null;
}
/* metode yang menyala DAN minimum totalnya (harga + biaya metode itu) terpenuhi */
function cukupMin(m, harga) { return harga + biayaMetode(m, harga) >= (m.min || 1); }
function metodeUntuk(daftar, harga) { return daftar.filter(m => m.aktif && cukupMin(m, harga)); }
/* pilih metode untuk dibayar: kode kosong = metode pertama yang memenuhi minimum.
   Hasil: { m } atau { salah, status } */
function metodeBayar(daftar, kode, harga, untuk) {
  if (!daftar.some(m => m.aktif)) return { salah: "Pembayaran sedang tidak tersedia. Coba lagi sebentar lagi, ya.", status: 503 };
  if (!kode) {
    const m = metodeUntuk(daftar, harga)[0];
    if (m) return { m };
    const total = "Total " + rupiah(harga + biayaMetode(pilihMetode(daftar), harga));
    return { salah: untuk === "perpanjang"
      ? total + " di bawah batas minimum metode pembayaran yang tersedia. Kabari kami lewat WhatsApp 0895-1238-5393, ya."
      : total + " di bawah batas minimum semua metode pembayaran yang tersedia. Hapus atau ganti kode promonya, ya.", status: 400 };
  }
  const m = pilihMetode(daftar, kode);
  if (!m) return { salah: "Metode pembayaran itu sedang tidak tersedia. Pilih yang lain, ya.", status: 503 };
  if (!cukupMin(m, harga)) return { salah: "Total " + rupiah(harga + biayaMetode(m, harga)) + " di bawah batas minimum " + m.nama + " (" + rupiah(m.min) + ")." + (metodeUntuk(daftar, harga).length ? " Pilih metode lain, ya." : untuk === "perpanjang" ? " Kabari kami lewat WhatsApp 0895-1238-5393, ya." : " Hapus atau ganti kode promonya, ya."), status: 400 };
  return { m };
}
/* total yang harus dibayar; pesanan lama (sebelum ada kolom total) memakai biaya QRIS lama */
function totalPesanan(b) { return b.total != null ? Number(b.total) : (b.jumlah == null ? HARGA : Number(b.jumlah)) + BIAYA_LAMA; }
function totalPerpanjangan(row) { return row.total != null ? Number(row.total) : row.jumlah + BIAYA_LAMA; }
function untukPublik(m, harga) { return { kode: m.kode, nama: m.nama, ket: m.ket, tetap: m.tetap, persen: m.persen, min: m.min, biaya: biayaMetode(m, harga) }; }

async function simpanPengaturan(db, kunci, nilai) {
  await db.prepare(`INSERT OR REPLACE INTO pengaturan(kunci,nilai) VALUES(?,?)`).bind(kunci, String(nilai)).run();
}

/* ══════════════════ kode promo ══════════════════ */
/* Harga boleh 0 (gratis, mis. untuk kreator atau promo 100%). Pesanan Rp0 tidak lewat
   DOKU sama sekali: langsung lunas di /api/bayar, tanpa biaya transaksi. */
function normalKodePromo(k) { return String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20); }
async function hitungPromo(db, kode, harga) {
  const k = normalKodePromo(kode);
  if (!k) return { ok: true, kode: "", potongan: 0, harga };
  const p = await db.prepare(`SELECT * FROM promo WHERE kode=?`).bind(k).first();
  if (!p || !p.aktif) return { ok: false, pesan: "Kode promo tidak dikenal." };
  if (p.sampai && Date.now() > p.sampai) return { ok: false, pesan: "Kode promo ini sudah berakhir." };
  if (p.kuota && p.terpakai >= p.kuota) return { ok: false, pesan: "Kuota kode promo ini sudah habis." };
  /* persen: harga baru = harga x (1 - persen), dibulatkan ke rupiah; tanpa batas bawah
     (100% = gratis, lewat jalur tanpa DOKU). Metode yang minimumnya tidak terpenuhi disaring saat bayar. */
  let pot = p.jenis === "persen" ? harga - Math.round(harga * (100 - Math.min(100, p.nilai)) / 100) : p.nilai;
  pot = Math.max(0, Math.min(pot, harga));
  return { ok: true, kode: k, potongan: pot, harga: harga - pot };
}
/* Jatah kuota dipesan atomik saat pembeli menekan bayar: UPDATE bersyarat
   terpakai<kuota, jadi dua pembayaran serentak tidak bisa melewati kuota.
   Pesanan yang sudah memesan jatah (promo_kunci=1) tidak memesan lagi saat
   bayar diulang. Jatah dilepas kalau drafnya dihapus tanpa pernah lunas. */
async function pesanPromo(db, b) {
  if (!b.promo || b.promo_kunci) return true;
  const r = await db.prepare(`UPDATE promo SET terpakai=terpakai+1 WHERE kode=? AND aktif=1
      AND (sampai IS NULL OR sampai=0 OR sampai>?) AND (kuota IS NULL OR kuota=0 OR terpakai<kuota)`)
    .bind(b.promo, Date.now()).run();
  if (!r || !r.meta || !r.meta.changes) return false;
  const u = await db.prepare(`UPDATE pesanan SET promo_kunci=1 WHERE kode=? AND (promo_kunci IS NULL OR promo_kunci=0)`).bind(b.kode).run();
  if (!u || !u.meta || !u.meta.changes)   // bayar ganda untuk pesanan yang sama: jatahnya sudah dipesan
    await db.prepare(`UPDATE promo SET terpakai=MAX(0,terpakai-1) WHERE kode=?`).bind(b.promo).run();
  return true;
}
async function lepasPromo(db, b) {
  if (!b || !b.promo || !b.promo_kunci) return;
  const u = await db.prepare(`UPDATE pesanan SET promo_kunci=0 WHERE kode=? AND promo_kunci=1 AND status='draf'`).bind(b.kode).run();
  if (u && u.meta && u.meta.changes)
    await db.prepare(`UPDATE promo SET terpakai=MAX(0,terpakai-1) WHERE kode=?`).bind(b.promo).run();
}

/* ══════════════════ cadangan data ══════════════════
   Salinan JSON seluruh data penting (pesanan non-draf, pengingat, promo,
   pengaturan, perpanjangan, kunjungan 90 hari). Dibuat tiap hari ke R2
   (cadangan/YYYY-MM-DD.json, disimpan 30 hari) dan bisa diunduh dari
   /developer. Foto & lagu tidak disalin ulang - sudah tersimpan di R2,
   dan alamatnya ada di dalam isi tiap pesanan. */
const HARI_CADANGAN = 30;
async function buatCadangan(db) {
  const ambil = async (sql, ...a) => ((await db.prepare(sql).bind(...a).all()).results || []);
  return {
    dibuat: new Date().toISOString(),
    versi: 1,
    pesanan: await ambil(`SELECT * FROM pesanan WHERE status!='draf'`),
    pengingat: await ambil(`SELECT * FROM pengingat`),
    promo: await ambil(`SELECT * FROM promo`),
    pengaturan: await ambil(`SELECT * FROM pengaturan`),
    perpanjangan: await ambil(`SELECT * FROM perpanjangan`),
    komisi_bayar: await ambil(`SELECT * FROM komisi_bayar`),
    kunjungan: await ambil(`SELECT * FROM kunjungan WHERE hari >= ?`,
      new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10))
  };
}
async function cadangkanHarian(env, db) {
  if (!env.FOTO) return null;
  const data = await buatCadangan(db);
  const nama = "cadangan/" + new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) + ".json";
  await env.FOTO.put(nama, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
  const batas = new Date(Date.now() + 7 * 3600000 - HARI_CADANGAN * 86400000).toISOString().slice(0, 10);
  const daftar = await env.FOTO.list({ prefix: "cadangan/" });
  for (const o of (daftar.objects || [])) if (o.key.slice(9, 19) < batas) await env.FOTO.delete(o.key);
  return { nama, pesanan: data.pesanan.length };
}

/* ══════════════════ penghapusan data pribadi (UU PDP) ══════════════════
   Satu pintu untuk semua penghapusan: masa simpan habis, permintaan pemilik
   data, dan hapus dari /developer. Urutannya:
     1. email pemberitahuan ke pembeli (Pasal 45) - sebelum emailnya ikut dihapus;
     2. foto & lagu di R2 dihapus, isi & kontak di D1 dikosongkan;
     3. kodenya dicatat di tabel `terhapus` (tanpa data pribadi);
     4. pesanan yang sama dibersihkan dari SEMUA berkas cadangan di R2
        (Pasal 16 ayat 2 huruf g, Pasal 43-44: dihapus berarti benar-benar hilang).
   `penuh` = baris pesanan dibuang seluruhnya (aksi "hapus"); selain itu catatan
   transaksi (kode, tema, jumlah, tanggal) tetap untuk pembukuan. */
const KOSONG_PRIBADI = { isi: "{}", email: "", whatsapp: "", token: null, aktif: 0 };
async function lupakanPesanan(env, db, daftar, alasan, penuh) {
  const kodeList = [...new Set((daftar || []).filter(Boolean))];
  if (!kodeList.length) return 0;
  for (const kode of kodeList) {
    const b = await db.prepare(`SELECT kode,email,isi,status,promo,promo_kunci FROM pesanan WHERE kode=?`).bind(kode).first();
    if (b && b.email && b.status !== "draf") await kirimEmailDihapus(env, b, alasan);
    if (b && b.status === "draf") await lepasPromo(db, b);
    await hapusFoto(env, db, kode);
    if (penuh) await db.prepare(`DELETE FROM pesanan WHERE kode=?`).bind(kode).run();
    else await db.prepare(`UPDATE pesanan SET isi='{}', email='', whatsapp='', token=NULL, aktif=0 WHERE kode=?`).bind(kode).run();
    await db.prepare(`DELETE FROM pengingat WHERE kode=?`).bind(kode).run();
    await db.prepare(`INSERT OR REPLACE INTO terhapus(kode,waktu,alasan) VALUES(?,?,?)`).bind(kode, Date.now(), alasan + (penuh ? "/penuh" : "")).run();
  }
  try { await bersihkanCadangan(env, kodeList, penuh); }
  catch (e) { await catatKejadian(env, db, "pembersihan cadangan gagal", e && e.message, kodeList.join(",").slice(0, 60)); }
  return kodeList.length;
}
/* Tulis ulang tiap berkas cadangan/…json tanpa data pribadi pesanan-pesanan itu. */
async function bersihkanCadangan(env, kodeList, penuh) {
  if (!env.FOTO || !kodeList.length) return 0;
  const set = new Set(kodeList);
  const daftar = await env.FOTO.list({ prefix: "cadangan/" });
  let diubah = 0;
  for (const o of (daftar.objects || [])) {
    const obj = await env.FOTO.get(o.key);
    if (!obj) continue;
    let data; try { data = JSON.parse(await obj.text()); } catch (_) { continue; }
    if (!data || !Array.isArray(data.pesanan)) continue;
    let kena = false;
    data.pesanan = data.pesanan.flatMap(r => {
      if (!set.has(r.kode)) return [r];
      kena = true;
      return penuh ? [] : [Object.assign({}, r, KOSONG_PRIBADI)];
    });
    if (Array.isArray(data.pengingat)) {
      const n = data.pengingat.length;
      data.pengingat = data.pengingat.filter(r => !set.has(r.kode));
      if (data.pengingat.length !== n) kena = true;
    }
    if (!kena) continue;
    await env.FOTO.put(o.key, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
    diubah++;
  }
  return diubah;
}
async function kirimEmailDihapus(env, b, alasan) {
  if (!env.RESEND_API_KEY || !b.email) return;
  let isi = {}; try { isi = JSON.parse(b.isi || "{}"); } catch (_) {}
  const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
  const sebab = alasan === "masa simpan"
    ? "Masa simpannya sudah berakhir, jadi sesuai janji kami,"
    : "Sesuai permintaanmu,";
  await kirimResend(env, {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      from: "Foreverse <" + dari + ">", to: [b.email], reply_to: dari,
      subject: "Data surat untuk " + (isi.penerima || "dia") + " sudah kami hapus",
      html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.35">Datanya sudah kami hapus.</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4E4A5E">${sebab} isi surat untuk <strong>${esc(isi.penerima || "")}</strong>, foto, lagu, email, dan nomor WhatsApp-mu sudah kami hapus, termasuk dari salinan cadangan. Tautan suratnya tidak bisa dibuka lagi.</p>
    <p style="margin:14px 0 0;font-size:15px;line-height:1.65;color:#4E4A5E">Yang kami simpan hanya catatan transaksi (kode pesanan, tema, jumlah, tanggal) untuk pembukuan. Ini email terakhir dari kami untuk surat ini.</p>
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Kode pesanan <strong>${esc(b.kode)}</strong>.</p>
</div></body></html>`
    })
  }).catch(() => {});
}

/* ══════════════════ perpanjangan masa simpan ══════════════════ */
async function lunasiPerpanjangan(env, db, orderId) {
  const row = await db.prepare(`SELECT * FROM perpanjangan WHERE order_id=?`).bind(orderId).first();
  if (!row || row.status === "lunas") return;
  const b = await db.prepare(`SELECT kode,email,isi,simpan_sampai FROM pesanan WHERE kode=?`).bind(row.kode).first();
  if (!b) return;
  /* atomik: satu pembayaran = satu kali tambah masa simpan, walau notifikasinya serentak */
  const u = await db.prepare(`UPDATE perpanjangan SET status='lunas', dibayar=? WHERE order_id=? AND status!='lunas'`).bind(Date.now(), orderId).run();
  if (!u || !u.meta || !u.meta.changes) return;
  const dasar = Math.max(Number(b.simpan_sampai) || 0, Date.now());
  const baru = tambahBulan(dasar, BULAN_PERPANJANG);
  await db.prepare(`UPDATE pesanan SET simpan_sampai=?, pengingat=NULL, n_panjang=COALESCE(n_panjang,0)+1, aktif=1 WHERE kode=?`).bind(baru, row.kode).run();
  const tm = await db.prepare(`SELECT tema FROM pesanan WHERE kode=?`).bind(row.kode).first();
  await kabarPemilik(env, { jenis: "perpanjang", kode: row.kode, tema: tm && tm.tema, total: row.total, harga: row.jumlah,
    metode: row.metode, faktur: row.order_id, waktu: Date.now() });
  if (env.RESEND_API_KEY && b.email) {
    const isi = JSON.parse(b.isi || "{}");
    const dari = env.EMAIL_PENGIRIM || "halo@foreverse.id";
    await kirimResend(env, {
      method: "POST",
      headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        from: "Foreverse <" + dari + ">", to: [b.email], reply_to: dari,
        subject: "Surat untuk " + (isi.penerima || "dia") + " diperpanjang sampai " + tglPanjang(baru),
        html: `<!doctype html><html lang="id"><body style="margin:0;background:#FAF3E8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1B1B2F">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
  <div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#8A8598;margin-bottom:24px">Foreverse</div>
  <p style="margin:0 0 14px;font-size:15px;color:#4E4A5E">Hai, Forevers!</p>
  <div style="background:#FFFDF8;border:1px solid #EFE4D4;border-radius:18px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.35">Masa simpannya sudah diperpanjang.</h1>
    <p style="margin:0;font-size:15px;line-height:1.65;color:#4E4A5E">Surat untuk <strong>${esc(isi.penerima || "")}</strong> sekarang bisa dibuka sampai <strong>${esc(tglPanjang(baru))}</strong>, di tautan yang sama. Kami ingatkan lagi 14 hari sebelum masanya habis.</p>
  </div>
  <p style="margin:22px 2px 0;font-size:12.5px;line-height:1.7;color:#8A8598">Kode pesanan <strong>${esc(b.kode)}</strong>.</p>
</div></body></html>`
      })
    }).catch(() => {});
  }
}

/* ══════════════════ pekerjaan rutin tiap 15 menit ══════════════════
   Jaring pengaman kalau ada yang luput:
   1. pembayaran yang notifikasinya tidak sampai → tanya DOKU, lunasi;
   2. perpanjangan yang notifikasinya tidak sampai → sama;
   3. email tautan yang gagal terkirim → coba kirim ulang (maks. 3 hari). */
export async function rawatSering(env) {
  if (!env.DB) return { ok: false };
  const db = env.DB;
  await siapkan(db);
  const asal = env.ASAL_SITUS || "https://foreverse.id";
  const skr = Date.now();
  const hasil = { lunas: 0, perpanjang: 0, email: 0 };
  if (env.DOKU_CLIENT_ID && env.DOKU_SECRET_KEY) {
    const tunggu = await db.prepare(`SELECT kode,order_id,jumlah,total FROM pesanan
      WHERE status='draf' AND order_id IS NOT NULL AND dibuat > ? ORDER BY dibuat DESC LIMIT 20`).bind(skr - 24 * 3600000).all();
    for (const b of (tunggu.results || [])) {
      const r = await panggilDoku(env, { metode: "GET", sasaran: DOKU.jalurStatus + encodeURIComponent(b.order_id) });
      const t = (r.isi && r.isi.transaction) || {}, o = (r.isi && r.isi.order) || {};
      if (t.status === "SUCCESS" && Number(o.amount) === totalPesanan(b)) {
        await lunasi(env, db, b.kode, asal); hasil.lunas++;
      }
    }
    const pj = await db.prepare(`SELECT order_id,jumlah,total FROM perpanjangan WHERE status='menunggu' AND dibuat > ? LIMIT 20`).bind(skr - 24 * 3600000).all();
    for (const row of (pj.results || [])) {
      const r = await panggilDoku(env, { metode: "GET", sasaran: DOKU.jalurStatus + encodeURIComponent(row.order_id) });
      const t = (r.isi && r.isi.transaction) || {}, o = (r.isi && r.isi.order) || {};
      if (t.status === "SUCCESS" && Number(o.amount) === totalPerpanjangan(row)) { await lunasiPerpanjangan(env, db, row.order_id); hasil.perpanjang++; }
    }
  }
  const gagal = await db.prepare(`SELECT kode FROM pesanan WHERE status='lunas' AND email_terkirim=0 AND COALESCE(email,'')!=''
    AND dibayar > ? LIMIT 10`).bind(skr - 3 * 86400000).all();
  for (const b of (gagal.results || [])) { const r = await kirimEmailKode(env, db, b.kode, asal); if (r.ok) hasil.email++; }
  return hasil;
}

/* ══════════════════ pulihkan dari cadangan ══════════════════
   Mode "cek": hanya menghitung. Mode "isi": menambahkan baris yang HILANG
   saja (yang sudah ada tidak disentuh). Mode "timpa": menimpa baris yang
   sama kuncinya dengan isi cadangan. Sebelum menulis apa pun, keadaan
   sekarang dicadangkan dulu ke R2 (cadangan/…-sebelum-pulih.json). */
const KUNCI_TABEL = {
  pesanan: ["kode"], pengingat: ["id"], promo: ["kode"], pengaturan: ["kunci"],
  perpanjangan: ["order_id"], komisi_bayar: ["id"], kunjungan: ["hari", "tema", "jenis"]
};
async function pulihkan(env, db, data, mode) {
  if (!data || typeof data !== "object" || !Array.isArray(data.pesanan)) throw new Error("Berkas ini bukan cadangan Foreverse.");
  const laporan = {};
  if (mode !== "cek" && env.FOTO) {
    const nama = "cadangan/" + new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 19).replace(/:/g, "") + "-sebelum-pulih.json";
    await env.FOTO.put(nama, JSON.stringify(await buatCadangan(db)), { httpMetadata: { contentType: "application/json" } });
    laporan._cadanganSebelum = nama;
  }
  /* pesanan yang datanya sudah dihapus tidak boleh hidup lagi lewat berkas
     cadangan lama (mis. yang pernah diunduh ke perangkat) */
  const terhapus = new Map(((await db.prepare(`SELECT kode,alasan FROM terhapus`).all()).results || [])
    .map(r => [r.kode, /\/penuh$/.test(r.alasan || "")]));
  let dilewati = 0;
  for (const [tabel, kunci] of Object.entries(KUNCI_TABEL)) {
    const baris = (Array.isArray(data[tabel]) ? data[tabel] : []).flatMap(r => {
      if (!r || !terhapus.has(r.kode) || (tabel !== "pesanan" && tabel !== "pengingat")) return [r];
      dilewati++;
      return tabel === "pesanan" && !terhapus.get(r.kode) ? [Object.assign({}, r, KOSONG_PRIBADI)] : [];
    });
    const kolomAda = ((await db.prepare(`PRAGMA table_info(${tabel})`).all()).results || []).map(c => c.name);
    let baru = 0, sama = 0, ditulis = 0;
    for (const r of baris) {
      const where = kunci.map(k => k + "=?").join(" AND ");
      const ada = await db.prepare(`SELECT 1 FROM ${tabel} WHERE ${where}`).bind(...kunci.map(k => r[k])).first();
      if (ada) sama++; else baru++;
      if (mode === "cek" || (ada && mode !== "timpa")) continue;
      const kol = Object.keys(r).filter(k => kolomAda.includes(k));
      await db.prepare(`INSERT OR REPLACE INTO ${tabel}(${kol.join(",")}) VALUES(${kol.map(() => "?").join(",")})`)
        .bind(...kol.map(k => r[k] === undefined ? null : r[k])).run();
      ditulis++;
    }
    laporan[tabel] = { di_cadangan: baris.length, belum_ada: baru, sudah_ada: sama, ditulis };
  }
  laporan._terhapus_dilewati = dilewati;
  return laporan;
}

/* ══════════════════ router ══════════════════ */

export async function onRequest(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  const asal = url.origin;
  const jalur = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");

  if (!env.DB) return salah("Database belum tersambung. Di Cloudflare: Settings → Bindings → tambah D1 dengan nama DB.", 500);

  try {
    await siapkan(env.DB);
    const db = env.DB;
    /* Badan mentah disimpan karena Digest notifikasi DOKU dihitung
       dari teks aslinya, bukan dari hasil JSON.stringify ulang.    */
    /* Badan terbesar yang sah: 4 foto × 3 MB + lagu 10 MB, dalam base64 (+⅓)
       ≈ 30 MB. Lebih dari itu ditolak SEBELUM dibaca, supaya satu permintaan
       raksasa tidak menghabiskan memori Worker atau menimbun R2. */
    const ukuran = Number(request.headers.get("content-length") || 0);
    if (ukuran > MAKS_BADAN) return salah("Kirimannya terlalu besar. Kecilkan foto atau lagunya, ya.", 413);
    const mentah = request.method === "POST" ? await request.text() : "";
    if (mentah.length > MAKS_BADAN) return salah("Kirimannya terlalu besar. Kecilkan foto atau lagunya, ya.", 413);
    let badan = {};
    if (mentah) { try { badan = JSON.parse(mentah) || {}; } catch (_) { badan = {}; } }

    const namaLaju = jalur === "admin" ? "developer" : jalur;
    if (await lewatBatas(db, request, namaLaju))
      return salah("Terlalu banyak permintaan dalam waktu singkat. Coba lagi beberapa menit lagi, ya.", 429);

    /* ── cek kesehatan untuk pemantau (UptimeRobot dll.) ───────── */
    if (jalur === "sehat") {
      const cek = { d1: false, r2: false, doku: !!(env.DOKU_CLIENT_ID && env.DOKU_SECRET_KEY), email: !!env.RESEND_API_KEY };
      try { await db.prepare("SELECT 1").first(); cek.d1 = true; } catch (_) {}
      try { if (env.FOTO) { await env.FOTO.list({ limit: 1 }); cek.r2 = true; } } catch (_) {}
      const sehat = cek.d1 && cek.r2 && cek.doku && cek.email;
      return new Response(JSON.stringify({ ok: sehat, cek, waktu: new Date().toISOString() }),
        { status: sehat ? 200 : 503, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }

    /* ── info publik: harga & tema yang sedang dibuka ───────────── */
    if (jalur === "info") {
      const a = await bacaPengaturan(db);
      const metodeBuka = metodeUntuk(a.metode, a.harga);
      return new Response(JSON.stringify({ ok: true, harga: a.harga,
        biaya: a.harga <= 0 ? 0 : metodeBuka.length ? biayaMetode(metodeBuka[0], a.harga) : 0,
        metode: metodeBuka.map(m => untukPublik(m, a.harga)), tema_mati: a.temaMati,
        harga_perpanjang: a.hargaPerpanjang, bulan_perpanjang: BULAN_PERPANJANG, tutup: a.tutup, staging: !!env.STAGING }),
        { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" } });
    }

    /* ── cek kode promo ─────────────────────────────────────────── */
    if (jalur === "promo" && request.method === "POST") {
      const a = await bacaPengaturan(db);
      const pr = await hitungPromo(db, badan.kode, a.harga);
      if (!pr.ok) return salah(pr.pesan, 400);
      const bisa = pr.harga > 0 ? metodeUntuk(a.metode, pr.harga) : [];
      const m0 = bisa.find(m => m.kode === teks(badan.metode, 30)) || bisa[0];
      const bi = pr.harga <= 0 ? 0 : m0 ? biayaMetode(m0, pr.harga) : 0;
      return jwb({ ok: true, kode: pr.kode, potongan: pr.potongan, harga: pr.harga, biaya: bi, total: pr.harga + bi,
        metode: bisa.map(m => untukPublik(m, pr.harga)) });
    }

    /* ── perpanjangan masa simpan (pemilik, lewat token edit) ──── */
    if (jalur === "perpanjang/info" || jalur === "perpanjang/status") {
      const token = teks(url.searchParams.get("token"), 30);
      const b = token && await db.prepare(`SELECT kode,isi,status,simpan_sampai,order_id FROM pesanan WHERE token=?`).bind(token).first();
      if (!b || b.status !== "lunas") return salah("Tautan perpanjangan tidak dikenal atau suratnya sudah dihapus.", 404);
      const a = await bacaPengaturan(db);
      let menunggu = await db.prepare(`SELECT order_id FROM perpanjangan WHERE kode=? AND status='menunggu' ORDER BY dibuat DESC LIMIT 1`).bind(b.kode).first();
      /* cadangan kalau notifikasi DOKU telat: tanya langsung */
      if (jalur === "perpanjang/status" && menunggu && env.DOKU_CLIENT_ID && env.DOKU_SECRET_KEY) {
        const r = await panggilDoku(env, { metode: "GET", sasaran: DOKU.jalurStatus + encodeURIComponent(menunggu.order_id) });
        const t = (r.isi && r.isi.transaction) || {}, o = (r.isi && r.isi.order) || {};
        const row = await db.prepare(`SELECT jumlah,total FROM perpanjangan WHERE order_id=?`).bind(menunggu.order_id).first();
        if (t.status === "SUCCESS" && row && Number(o.amount) === totalPerpanjangan(row)) {
          await lunasiPerpanjangan(env, db, menunggu.order_id);
          menunggu = null;
        }
      }
      const kini = await db.prepare(`SELECT simpan_sampai FROM pesanan WHERE kode=?`).bind(b.kode).first();
      return jwb({ ok: true, kode: b.kode, penerima: JSON.parse(b.isi || "{}").penerima || "",
        simpan_sampai: kini.simpan_sampai, harga: a.hargaPerpanjang, bulan: BULAN_PERPANJANG,
        biaya: (metodeUntuk(a.metode, a.hargaPerpanjang)[0] ? biayaMetode(metodeUntuk(a.metode, a.hargaPerpanjang)[0], a.hargaPerpanjang) : 0),
        metode: metodeUntuk(a.metode, a.hargaPerpanjang).map(m => untukPublik(m, a.hargaPerpanjang)),
        kurang_min: a.hargaPerpanjang > 0 && !metodeUntuk(a.metode, a.hargaPerpanjang).length && a.metode.some(m => m.aktif),
        menunggu: !!menunggu });
    }
    if (jalur === "perpanjang" && request.method === "POST") {
      if (!env.DOKU_CLIENT_ID || !env.DOKU_SECRET_KEY) return salah("Pembayaran belum siap.", 500);
      const token = teks(badan.token, 30);
      const b = token && await db.prepare(`SELECT kode,email,whatsapp,isi,status FROM pesanan WHERE token=?`).bind(token).first();
      if (!b || b.status !== "lunas") return salah("Tautan perpanjangan tidak dikenal atau suratnya sudah dihapus.", 404);
      const a = await bacaPengaturan(db);
      if (a.hargaPerpanjang === 0) {
        const idG = "FP-" + b.kode + "-" + Date.now().toString(36);
        await db.prepare(`INSERT INTO perpanjangan(order_id,kode,jumlah,status,dibuat,metode,total) VALUES(?,?,0,'menunggu',?,'GRATIS',0)`).bind(idG, b.kode, Date.now()).run();
        await lunasiPerpanjangan(env, db, idG);
        return jwb({ ok: true, gratis: true });
      }
      const pilP = metodeBayar(a.metode, teks(badan.metode, 30), a.hargaPerpanjang, "perpanjang");
      if (pilP.salah) return salah(pilP.salah, pilP.status);
      const mP = pilP.m;
      const biayaP = biayaMetode(mP, a.hargaPerpanjang);
      const orderId = "FP-" + b.kode + "-" + Date.now().toString(36);
      const isiP = JSON.parse(b.isi || "{}");
      const r = await panggilDoku(env, {
        metode: "POST", sasaran: DOKU.jalurCheckout,
        badan: {
          order: {
            amount: a.hargaPerpanjang + biayaP, invoice_number: orderId, currency: "IDR",
            callback_url: asal + "/perpanjang/" + token + "?bayar=1", auto_redirect: true,
            line_items: [
              { name: "Perpanjang masa simpan " + BULAN_PERPANJANG + " bulan", quantity: 1, price: a.hargaPerpanjang },
              { name: "Biaya transaksi " + mP.nama, quantity: 1, price: biayaP }
            ].filter(x => x.price > 0)
          },
          payment: { payment_due_date: DOKU.jatuhTempoMenit, payment_method_types: [mP.kode] },
          customer: { name: (isiP.pengirim || "Pembeli").slice(0, 50), email: b.email || undefined, phone: b.whatsapp || undefined }
        }
      });
      const urlBayar = r.isi && r.isi.payment && r.isi.payment.url;
      if (!r.ok || !urlBayar) {
        const kabar = (r.asli && (r.asli.error_messages || r.asli.message)) || r.asli;
        await catatKejadian(env, db, "DOKU menolak pembayaran", "perpanjangan: " + JSON.stringify(kabar).slice(0, 250), b.kode);
        return salah("Pembayaran belum bisa dibuat. Coba lagi sebentar lagi, ya.", 502);
      }
      await db.prepare(`INSERT INTO perpanjangan(order_id,kode,jumlah,status,dibuat,metode,total) VALUES(?,?,?,'menunggu',?,?,?)`)
        .bind(orderId, b.kode, a.hargaPerpanjang, Date.now(), mP.kode, a.hargaPerpanjang + biayaP).run();
      return jwb({ ok: true, url: urlBayar, order_id: orderId });
    }

    /* ── "Ingetin aku": hanya pemilik (memegang token edit) ──────── */
    if (jalur === "ingat" && request.method === "POST") {
      const b = await db.prepare(`SELECT kode,token,email,isi,status FROM pesanan WHERE kode=?`).bind(teks(badan.kode, 16)).first();
      if (!b || b.status !== "lunas" || !b.token || !samaAman(teks(badan.token, 30), b.token)) return salah("Pesanan tidak dikenali.", 403);
      if (!b.email) return salah("Pesanan ini tidak punya email.", 400);
      const isi = JSON.parse(b.isi || "{}");
      const t = tanggalIngat(isi);
      if (!t) return salah("Surat ini tidak punya tanggal yang berulang tiap tahun.", 400);
      const [, bln, hr] = t.tgl.split("-").map(Number);
      const lama = await db.prepare(`SELECT id FROM pengingat WHERE kode=?`).bind(b.kode).first();
      const r = { id: (lama && lama.id) || acak(20), kode: b.kode, email: b.email,
        nama: t.jenis === "ultah" ? teks(isi.penerima, 30) : "", jenis: t.jenis, bulan: bln, hari: hr };
      await db.prepare(`INSERT OR REPLACE INTO pengingat(id,kode,email,nama,jenis,bulan,hari,dibuat) VALUES(?,?,?,?,?,?,?,?)`)
        .bind(r.id, r.kode, r.email, r.nama, r.jenis, r.bulan, r.hari, Date.now()).run();
      if (!lama) ctx.waitUntil(kirimEmailIngat(env, r, asal, true));
      return jwb({ ok: true, tanggal: hr + " " + NAMA_BULAN[bln - 1], jenis: t.jenis, hari_sebelum: HARI_SEBELUM_INGAT });
    }
    if (jalur === "ingat/batal") {
      const id = teks(url.searchParams.get("id"), 30);
      if (id) await db.prepare(`DELETE FROM pengingat WHERE id=?`).bind(id).run();
      return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex>
<title>Pengingat dihapus · Foreverse</title><body style="font-family:system-ui;background:#FAF3E8;color:#1B1B2F;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center">
<div><h1 style="font-weight:500;font-size:22px">Pengingatnya sudah dihapus.</h1><p style="color:#5A5668">Tanggal dan nama yang tersimpan untuk pengingat ini sudah tidak ada di sistem kami.</p>
<p><a href="/" style="color:#3B3168">Kembali ke Foreverse</a></p></div></body>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }

    /* ── coba membuka kunci surat ─────────────────────────────── */
    if (jalur === "buka" && request.method === "POST") {
      const kode = teks(badan.kode, 16);
      const b = await db.prepare(`SELECT isi,status,aktif FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b || b.status !== "lunas" || !b.aktif) return salah("Surat tidak ditemukan.", 404);
      const k = JSON.parse(b.isi || "{}").kunci;
      if (!k) return jwb({ ok: true });
      if (k.buka && Date.now() < k.buka) return salah("Suratnya belum boleh dibuka. Sabar sebentar lagi, ya.", 403);
      /* batas tebakan PER SURAT (bukan cuma per IP): 10 salah → terkunci 1 jam.
         Tanpa ini, PIN 4 angka bisa ditebak habis dengan berganti-ganti IP. */
      const kunciSalah = "salahkunci:" + kode, skr = Date.now();
      const s = await db.prepare(`SELECT sampai,n FROM laju WHERE kunci=?`).bind(kunciSalah).first();
      const aktifS = s && s.sampai > skr;
      if (aktifS && s.n >= MAKS_SALAH_KUNCI)
        return salah("Terlalu banyak percobaan untuk surat ini. Coba lagi sekitar satu jam lagi, ya.", 429);
      if (!cocokKunci(k, badan.jawab)) {
        if (aktifS) await db.prepare(`UPDATE laju SET n=n+1 WHERE kunci=?`).bind(kunciSalah).run();
        else await db.prepare(`INSERT OR REPLACE INTO laju(kunci,sampai,n) VALUES(?,?,1)`).bind(kunciSalah, skr + 3600000).run();
        return salah("Belum tepat. Coba lagi, ya.", 401);
      }
      if (s) await db.prepare(`DELETE FROM laju WHERE kunci=?`).bind(kunciSalah).run();
      return new Response(JSON.stringify({ ok: true }), { headers: {
        "content-type": "application/json; charset=utf-8",
        "set-cookie": "fvk_" + kode + "=" + k.tiket + "; Path=/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax"
      } });
    }

    /* ── surat dibuka penerima ───────────────────────────────────
       Dipanggil skrip kecil yang disisipkan worker.js ke /s/<kode>.
       Perangkat yang baru saja membayar (penanda di selesai.html)
       tidak ikut dihitung, supaya pembeli yang mengecek suratnya
       sendiri tidak memicu kabar "sudah dibuka".                   */
    if (jalur === "dibuka" && request.method === "POST") {
      const kode = teks(badan.kode, 16);
      const b = await db.prepare(`SELECT kode,email,isi,status,aktif,dibuka FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b || b.status !== "lunas" || !b.aktif) return jwb({ ok: true });
      await db.prepare(`UPDATE pesanan SET n_buka=COALESCE(n_buka,0)+1, dibuka=COALESCE(dibuka,?) WHERE kode=?`)
        .bind(Date.now(), kode).run();
      if (!b.dibuka) ctx.waitUntil(kirimEmailDibuka(env, b, asal));
      return jwb({ ok: true });
    }

    /* ── balasan penerima → email pembeli ─────────────────────── */
    if (jalur === "balas" && request.method === "POST") {
      const kode = teks(badan.kode, 16), isiBalas = teks(badan.teks, PANJANG_BALAS);
      if (!isiBalas) return salah("Tulis balasannya dulu, ya.");
      const b = await db.prepare(`SELECT kode,email,isi,status,aktif,n_balas FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b || b.status !== "lunas" || !b.aktif) return salah("Surat ini tidak ditemukan.", 404);
      let isiPenuh = {}; try { isiPenuh = JSON.parse(b.isi || "{}"); } catch (_) {}
      if (infoGerbang(isiPenuh, request.headers.get("cookie"), kode)) return salah("Suratnya belum terbuka.", 403);
      if ((b.n_balas || 0) >= MAKS_BALAS) return salah("Balasannya sudah terkirim. Lanjutkan langsung ke dia, ya.", 429);
      if (!b.email) return salah("Balasan belum bisa dikirim untuk surat ini.", 409);
      const r = await kirimEmailBalasan(env, b, isiBalas);
      if (!r.ok) { await catatKejadian(env, db, "email balasan gagal", "Balasan penerima gagal dikirim ke pembeli.", kode); return salah("Belum terkirim. Coba lagi sebentar, ya.", 502); }
      await db.prepare(`UPDATE pesanan SET n_balas=COALESCE(n_balas,0)+1 WHERE kode=?`).bind(kode).run();
      return jwb({ ok: true });
    }

    /* ── catat kunjungan tema (tanpa data pribadi apa pun) ───── */
    if (jalur === "catat" && request.method === "POST") {
      const tema = teks(badan.tema, 40), jenis = teks(badan.jenis, 10);
      if (!TEMA_SKEMA[tema] || !["demo", "form"].includes(jenis)) return salah("Catatan tidak sah.");
      const hari = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);   // tanggal WIB
      await db.prepare(`INSERT INTO kunjungan(hari,tema,jenis,n) VALUES(?,?,?,1)
        ON CONFLICT(hari,tema,jenis) DO UPDATE SET n=n+1`).bind(hari, tema, jenis).run();
      return jwb({ ok: true });
    }

    /* ── buat atau perbarui draf ─────────────────────────────── */
    if (jalur === "draf" && request.method === "POST") {
      ctx.waitUntil(bersihkan(db, env));
      const kode = acak(PANJANG_KODE), token = acak(22), skr = Date.now();
      const tema = temaSah(teks(badan.tema, 40));
      const atur = await bacaPengaturan(db);
      if (atur.tutup) return salah(atur.tutup, 503);
      if (atur.temaMati.includes(tema)) return salah("Tema ini sedang tidak tersedia. Coba tema lain, ya.", 409);
      const pr = await hitungPromo(db, badan.promo, atur.harga);
      if (!pr.ok) return salah(pr.pesan, 400);
      const isi = await rapikanIsi(env, kode, badan, null, tema);
      await db.prepare(`INSERT INTO pesanan
        (kode,token,tema,momen,email,whatsapp,isi,status,jumlah,dibuat,aktif,promo,potongan,sumber,sumber_rinci)
        VALUES(?,?,?,?,?,?,?, 'draf', ?,?,1,?,?,?,?)`).bind(
        kode, token,
        tema,
        teks(badan.momen, 40),
        teks(badan.email, BATAS.email),
        teks(badan.whatsapp, BATAS.whatsapp),
        JSON.stringify(isi), pr.harga, skr, pr.kode || null, pr.potongan,
        ...sumberSah(badan.sumber)
      ).run();
      return jwb({ ok: true, kode, token, jumlah: pr.harga, potongan: pr.potongan });
    }

    /* ── minta halaman pembayaran DOKU ───────────────────────── */
    if (jalur === "bayar" && request.method === "POST") {
      if (!env.DOKU_CLIENT_ID || !env.DOKU_SECRET_KEY)
        return salah("Kunci DOKU belum dipasang di Cloudflare.", 500);

      const kode = teks(badan.kode, 16);
      const b = await db.prepare(`SELECT * FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b) return salah("Pesanan tidak ditemukan.", 404);
      if (b.status === "lunas") return jwb({ ok: true, sudah: true, kode });
      const aturB = await bacaPengaturan(db);
      if (aturB.tutup) return salah(aturB.tutup, 503);
      const promoHabis = "Kode promo yang dipakai sudah tidak berlaku. Isi ulang formulirnya tanpa kode itu, ya.";
      const hargaB = b.jumlah == null ? HARGA : Number(b.jumlah);
      if (hargaB === 0) {
        if (!(await pesanPromo(db, b))) return salah(promoHabis, 409);
        await db.prepare(`UPDATE pesanan SET metode='GRATIS', total=0 WHERE kode=?`).bind(kode).run();
        await lunasi(env, db, kode, asal);
        return jwb({ ok: true, sudah: true, gratis: true, kode });
      }
      const pilB = metodeBayar(aturB.metode, teks(badan.metode, 30), hargaB);
      if (pilB.salah) return salah(pilB.salah, pilB.status);
      const mB = pilB.m;
      const biayaB = biayaMetode(mB, hargaB);
      /* jatah promo baru dipesan setelah metode lolos, supaya penolakan metode tidak menahan jatah */
      const pesanBaru = !!b.promo && !b.promo_kunci;
      if (!(await pesanPromo(db, b))) return salah(promoHabis, 409);

      const isi = JSON.parse(b.isi || "{}");
      const orderId = "FV-" + kode + "-" + Date.now().toString(36);

      const r = await panggilDoku(env, {
        metode: "POST",
        sasaran: DOKU.jalurCheckout,
        badan: {
          order: {
            amount: hargaB + biayaB,
            invoice_number: orderId,
            currency: "IDR",
            /* tempat pembeli mendarat setelah membayar */
            callback_url: asal + "/selesai?kode=" + kode,
            auto_redirect: true,
            line_items: [
              { name: "Surat digital Foreverse" + (b.promo ? " (promo " + b.promo + ")" : ""), quantity: 1, price: hargaB },
              { name: "Biaya transaksi " + mB.nama, quantity: 1, price: biayaB }
            ].filter(x => x.price > 0)
          },
          payment: {
            payment_due_date: DOKU.jatuhTempoMenit,
            /* hanya metode yang dipilih pembeli → biaya yang tampil = yang ditagih */
            payment_method_types: [mB.kode]
          },
          customer: {
            name: (isi.pengirim || "Pembeli").slice(0, 50),
            email: b.email || undefined,
            phone: b.whatsapp || undefined
          }
        }
      });

      const urlBayar = r.isi && r.isi.payment && r.isi.payment.url;
      if (!r.ok || !urlBayar) {
        const kabar = (r.asli && (r.asli.error_messages || r.asli.message)) || r.asli;
        await catatKejadian(env, db, "DOKU menolak pembayaran", JSON.stringify(kabar).slice(0, 300), kode);
        /* DOKU gagal: jatah yang baru dipesan dikembalikan (kalau belum ada halaman bayar lama yang masih bisa dibayar) */
        if (pesanBaru && !b.order_id) await lepasPromo(db, { kode, promo: b.promo, promo_kunci: 1 });
        return salah("Pembayaran belum bisa dibuat. Coba lagi sebentar lagi, ya.", 502);   // rincian DOKU hanya di tab Sistem
      }

      await db.prepare(`UPDATE pesanan SET order_id=?, metode=?, total=? WHERE kode=?`).bind(orderId, mB.kode, hargaB + biayaB, kode).run();
      return jwb({ ok: true, url: urlBayar, order_id: orderId });
    }

    /* ── ketukan pemeriksaan dari DOKU ───────────────────────────
       Back Office DOKU menguji alamat notifikasi sebelum mau
       menyimpannya, dan ketukan itu tidak bertanda tangan. Dijawab
       200 di sini supaya lolos pemeriksaan. Tidak ada apa pun yang
       diproses: pelunasan hanya terjadi lewat jalur bertanda tangan
       di bawah, dan itu tidak berubah sedikit pun.                 */
    if (jalur === "notifikasi-doku" &&
        (request.method !== "POST" || !request.headers.get("Signature"))) {
      return jwb({ ok: true, layanan: "notifikasi-doku", siap: true });
    }

    /* ── pemberitahuan dari DOKU (webhook) ───────────────────────
       Alamat ini yang diisi di Back Office DOKU sebagai Notification
       URL: https://foreverse.id/api/notifikasi-doku                 */
    if (jalur === "notifikasi-doku" && request.method === "POST") {
      if (!env.DOKU_CLIENT_ID || !env.DOKU_SECRET_KEY) return salah("Belum siap.", 500);

      const kepalaId    = request.headers.get("Client-Id") || "";
      const kepalaReq   = request.headers.get("Request-Id") || "";
      const kepalaWaktu = request.headers.get("Request-Timestamp") || "";
      const kepalaTanda = request.headers.get("Signature") || "";

      if (!samaAman(kepalaId, env.DOKU_CLIENT_ID))
        return salah("Client-Id tidak dikenal.", 403);

      const waktu = Date.parse(kepalaWaktu);
      if (!waktu || Math.abs(Date.now() - waktu) > DOKU.maksUsiaJam * 3600 * 1000)
        return salah("Waktu notifikasi di luar batas.", 403);

      /* Digest dihitung dari teks asli badan, bukan dari hasil
         JSON.stringify ulang - satu spasi beda pun akan menggagalkan. */
      const digest = await digestDoku(mentah);
      const harusnya = await hmacDoku(env.DOKU_SECRET_KEY,
        rangkaiTandaTangan(kepalaId, kepalaReq, kepalaWaktu, url.pathname, digest));
      if (!samaAman(kepalaTanda, harusnya)) {
        await catatKejadian(env, db, "notifikasi DOKU ditolak", "Tanda tangan tidak cocok.", "");
        return salah("Tanda tangan tidak cocok.", 403);
      }

      const pesananDoku = badan.order || {};
      const transaksi   = badan.transaction || {};
      const faktur = teks(pesananDoku.invoice_number, 64);
      if (!faktur) return jwb({ ok: true, catatan: "Tanpa nomor faktur." });

      /* pembayaran perpanjangan masa simpan */
      if (faktur.startsWith("FP-")) {
        const row = await db.prepare(`SELECT * FROM perpanjangan WHERE order_id=?`).bind(faktur).first();
        if (!row) return jwb({ ok: true, catatan: "Perpanjangan tidak dikenal." });
        if (transaksi.status !== "SUCCESS") return jwb({ ok: true, catatan: "Belum lunas." });
        if (Number(pesananDoku.amount) !== totalPerpanjangan(row)) {
          await catatKejadian(env, db, "notifikasi DOKU ditolak", "Jumlah perpanjangan " + pesananDoku.amount + " tidak sesuai.", row.kode);
          return salah("Jumlah pembayaran tidak sesuai harga.", 403);
        }
        await lunasiPerpanjangan(env, db, faktur);
        return jwb({ ok: true });
      }

      const b = await db.prepare(`SELECT kode,status,jumlah,total FROM pesanan WHERE order_id=?`)
        .bind(faktur).first();
      if (!b) return jwb({ ok: true, catatan: "Pesanan tidak dikenal." });
      const totalB = totalPesanan(b);

      /* Hanya SUCCESS yang diproses. FAILED diabaikan: di Checkout,
         pembeli masih boleh mencoba lagi di halaman yang sama, jadi
         menandai pesanan gagal justru akan salah.                    */
      if (transaksi.status !== "SUCCESS")
        return jwb({ ok: true, catatan: "Belum lunas." });

      if (Number(pesananDoku.amount) !== totalB) {
        await catatKejadian(env, db, "notifikasi DOKU ditolak", "Jumlah " + pesananDoku.amount + " tidak sama dengan " + totalB + ".", b.kode);
        return salah("Jumlah pembayaran tidak sesuai harga.", 403);
      }

      /* Idempoten: lunasi() berhenti sendiri kalau sudah lunas, jadi
         notifikasi dobel tidak pernah mengirim email dua kali.       */
      await lunasi(env, db, b.kode, asal);
      return jwb({ ok: true });
    }

    /* ── cek status; kalau perlu, tanya langsung ke DOKU ───────
       Catatan penting: kode surat itu umum - dikirim ke penerima.
       Jadi jawaban di sini TIDAK BOLEH memuat token edit.        */
    if (jalur === "status") {
      const kode = teks(url.searchParams.get("kode"), 16);
      if (await kodeDitahan(env, request, false)) return salah("Terlalu banyak kode yang salah. Coba lagi beberapa menit lagi, ya.", 429);
      const b = await db.prepare(`SELECT kode,status,order_id,isi,jumlah,total FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b) { await kodeDitahan(env, request, true); return salah("Pesanan tidak ditemukan.", 404); }

      const penerima = (JSON.parse(b.isi || "{}").penerima) || "";

      /* Cadangan kalau notifikasi telat atau tidak sampai: tanya
         langsung ke DOKU. Dokumentasi menyarankan menunggu 60 detik
         setelah pembayaran sebelum jawabannya bisa dipercaya.      */
      if (b.status !== "lunas" && b.order_id && env.DOKU_CLIENT_ID && env.DOKU_SECRET_KEY) {
        const r = await panggilDoku(env, {
          metode: "GET",
          sasaran: DOKU.jalurStatus + encodeURIComponent(b.order_id)
        });
        const t = (r.isi && r.isi.transaction) || {};
        const o = (r.isi && r.isi.order) || {};
        if (t.status === "SUCCESS" && Number(o.amount) === totalPesanan(b)) {
          await lunasi(env, db, b.kode, asal);
          const isiSt2 = JSON.parse(b.isi || "{}");
          return jwb({ ok: true, status: "lunas", kode: b.kode, penerima, bisa_ingat: !!tanggalIngat(isiSt2), dikunci: !!isiSt2.kunci });
        }
      }
      const isiSt = JSON.parse(b.isi || "{}");
      return jwb({ ok: true, status: b.status, kode: b.kode, penerima: b.status === "lunas" ? penerima : "",
        bisa_ingat: b.status === "lunas" && !!tanggalIngat(isiSt), dikunci: b.status === "lunas" && !!isiSt.kunci });
    }

    /* ── isi surat untuk ditampilkan ke penerima ─────────────── */
    if (jalur === "surat") {
      const kode = teks(url.searchParams.get("kode"), 16);
      if (await kodeDitahan(env, request, false)) return salah("Terlalu banyak kode yang salah. Coba lagi beberapa menit lagi, ya.", 429);
      const b = await db.prepare(`SELECT tema,isi,status,aktif FROM pesanan WHERE kode=?`).bind(kode).first();
      if (!b) { await kodeDitahan(env, request, true); return salah("Surat tidak ditemukan.", 404); }
      if (b.status !== "lunas") return salah("Surat ini belum aktif.", 404);
      if (!b.aktif) return salah("Surat ini sudah dinonaktifkan.", 410);
      const isiS = JSON.parse(b.isi || "{}");
      if (infoGerbang(isiS, request.headers.get("cookie"), kode)) return salah("Surat ini masih terkunci.", 403);
      return new Response(JSON.stringify({ ok: true, tema: b.tema, isi: isiUntukPenerima(isiS) }), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store" }
      });
    }

    /* ── ambil isi untuk diedit pemiliknya ───────────────────── */
    if (jalur === "draf" && request.method === "GET") {
      const token = teks(url.searchParams.get("token"), 30);
      const b = await db.prepare(`SELECT * FROM pesanan WHERE token=?`).bind(token).first();
      if (!b) return salah("Tautan edit tidak dikenal.", 404);
      if (b.status !== "lunas") return salah("Pesanan ini belum lunas.", 403);
      if (b.batas_edit && Date.now() > b.batas_edit)
        return salah("Masa edit sudah lewat. Hubungi kami lewat WhatsApp kalau masih perlu diubah.", 403);
      return jwb({
        ok: true, kode: b.kode, tema: b.tema, momen: b.momen,
        email: b.email, whatsapp: b.whatsapp,
        isi: JSON.parse(b.isi || "{}"), batas_edit: b.batas_edit, simpan_sampai: b.simpan_sampai
      });
    }

    /* ── simpan hasil edit ───────────────────────────────────── */
    if (jalur === "simpan" && request.method === "POST") {
      const token = teks(badan.token, 30);
      const b = await db.prepare(`SELECT * FROM pesanan WHERE token=?`).bind(token).first();
      if (!b) return salah("Tautan edit tidak dikenal.", 404);
      if (b.status !== "lunas") return salah("Pesanan ini belum lunas.", 403);
      if (b.batas_edit && Date.now() > b.batas_edit) return salah("Masa edit sudah lewat.", 403);

      const lama = JSON.parse(b.isi || "{}");
      /* tema dikunci dari pesanan asli, bukan dari badan kiriman klien -
         tema tidak boleh berubah lewat edit. */
      const isi = await rapikanIsi(env, b.kode, badan, lama, temaSah(b.tema));
      await db.prepare(`UPDATE pesanan SET isi=?, email=? WHERE kode=?`)
        .bind(JSON.stringify(isi), teks(badan.email, BATAS.email) || b.email, b.kode).run();
      return jwb({ ok: true, kode: b.kode });
    }

    /* ── halaman pengawasan (/developer) ─────────────────────── */
    if ((jalur === "developer" || jalur === "admin") && request.method === "POST") {
      if (!env.ADMIN_PASSWORD) return salah("ADMIN_PASSWORD belum dipasang di Cloudflare.", 500);
      /* Batas tebakan: 5 kali salah dari satu alamat → dikunci 15 menit.
         Berhasil masuk menghapus hitungan. Hanya sidik IP yang disimpan. */
      const sidikMasuk = await sidikIp(request);
      const kunciMasuk = sidikMasuk ? "admin:" + sidikMasuk : null;
      if (kunciMasuk) {
        await siapkan(db);
        const t = await db.prepare(`SELECT sampai,n FROM laju WHERE kunci=?`).bind(kunciMasuk).first();
        if (t && t.sampai > Date.now() && t.n >= MAKS_SALAH_ADMIN) {
          const menit = Math.max(1, Math.ceil((t.sampai - Date.now()) / 60000));
          return salah("Terlalu banyak percobaan. Coba lagi " + menit + " menit lagi.", 429);
        }
      }
      if (!samaAman(teks(badan.sandi, 200), env.ADMIN_PASSWORD)) {   // waktu-konstan
        if (kunciMasuk) {
          const skr = Date.now();
          const t = await db.prepare(`SELECT sampai FROM laju WHERE kunci=?`).bind(kunciMasuk).first();
          if (t && t.sampai > skr) await db.prepare(`UPDATE laju SET n=n+1 WHERE kunci=?`).bind(kunciMasuk).run();
          else await db.prepare(`INSERT OR REPLACE INTO laju(kunci,sampai,n) VALUES(?,?,1)`).bind(kunciMasuk, skr + KUNCI_ADMIN_MS).run();
        }
        await new Promise(r => setTimeout(r, 1200));   // perlambat tebakan beruntun
        return salah("Password salah.", 401);
      }
      if (kunciMasuk) await db.prepare(`DELETE FROM laju WHERE kunci=?`).bind(kunciMasuk).run();

      const aksi = teks(badan.aksi, 20);

      if (aksi === "daftar") {
        /* Periode: dari-sampai (milidetik). Kosong = sejak hari pertama.
           Pesanan dihitung masuk periode menurut tanggal dibuat; penjualan
           (lunas & pendapatan) menurut tanggal dibayar. Periode sebelumnya
           yang sama panjang ikut dihitung untuk perbandingan.            */
        const skr = Date.now();
        const sampai = Number(badan.sampai) > 0 ? Number(badan.sampai) : skr;
        const dari = Number(badan.dari) > 0 ? Number(badan.dari) : 0;
        const panjang = sampai - dari;
        const cari = teks(badan.cari, 60).toLowerCase();
        const kolom = `SELECT kode,token,tema,momen,email,whatsapp,status,jumlah,total,metode,dibuat,dibayar,batas_edit,aktif,email_terkirim,dibuka,n_buka,simpan_sampai,promo,potongan,n_panjang,n_balas,sumber,sumber_rinci,isi FROM pesanan`;
        const pola = "%" + cari.replace(/[%_\\]/g, "\\$&") + "%";
        const syaratCari = cari
          ? ` AND (lower(kode) LIKE ?3 ESCAPE '\\' OR lower(COALESCE(email,'')) LIKE ?3 ESCAPE '\\'
              OR lower(COALESCE(whatsapp,'')) LIKE ?3 ESCAPE '\\' OR lower(COALESCE(isi,'')) LIKE ?3 ESCAPE '\\')`
          : "";
        const q = db.prepare(kolom + ` WHERE dibuat >= ?1 AND dibuat <= ?2` + syaratCari + ` ORDER BY dibuat DESC LIMIT 2000`);
        const r = cari ? await q.bind(dari, sampai, pola).all() : await q.bind(dari, sampai).all();
        const ringkas = (b) => {
          const i = JSON.parse(b.isi || "{}");
          const l = i.lagu || {};
          delete b.isi;
          return {
            ...b,
            penerima: i.penerima || "",
            pengirim: i.pengirim || "",
            foto_n: Array.isArray(i.foto) ? i.foto.length : 0,
            surat_n: Array.isArray(i.surat) ? i.surat.filter(x => x).length : 0,
            tema: b.tema || "bait",
            lagu_sumber: l.src ? "unggah" : "",       // "unggah" | "" (kotak musik bawaan)
            lagu_judul: l.judul || "",
            punya_rahasia: !!i.rahasia,
            sembunyikan_umur: !!i.sembunyikanUmur
          };
        };
        const baris = (r.results || []).map(ringkas);

        const jual = async (a, b) => db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(jumlah),0) rp FROM pesanan
          WHERE status='lunas' AND COALESCE(dibayar,dibuat) >= ? AND COALESCE(dibayar,dibuat) <= ?`).bind(a, b).first();
        const hit = await jual(dari, sampai);
        const lalu = dari > 0 ? await jual(Math.max(0, dari - panjang), dari - 1) : null;
        const masukLalu = dari > 0 ? await db.prepare(`SELECT COUNT(*) n FROM pesanan WHERE dibuat >= ? AND dibuat < ?`)
          .bind(Math.max(0, dari - panjang), dari).first() : null;
        const semua = await db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(CASE WHEN status='lunas' THEN jumlah END),0) rp,
          SUM(CASE WHEN status='lunas' THEN 1 ELSE 0 END) lunas FROM pesanan`).first();

        /* penjualan per tema & per momen dalam periode */
        const perTema = await db.prepare(`SELECT COALESCE(tema,'bait') tema, COUNT(*) n, COALESCE(SUM(jumlah),0) rp FROM pesanan
          WHERE status='lunas' AND COALESCE(dibayar,dibuat) BETWEEN ? AND ? GROUP BY 1 ORDER BY n DESC`).bind(dari, sampai).all();
        const perMomen = await db.prepare(`SELECT COALESCE(momen,'') momen, COUNT(*) n, COALESCE(SUM(jumlah),0) rp FROM pesanan
          WHERE status='lunas' AND COALESCE(dibayar,dibuat) BETWEEN ? AND ? GROUP BY 1 ORDER BY n DESC`).bind(dari, sampai).all();

        /* minat per tema dalam periode (tanggal WIB) */
        const hariWib = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);
        const kj = await db.prepare(`SELECT tema, jenis, SUM(n) n FROM kunjungan WHERE hari >= ? AND hari <= ? GROUP BY tema, jenis`)
          .bind(hariWib(dari), hariWib(sampai)).all();
        const minat = {};
        for (const t of Object.keys(TEMA_SKEMA)) minat[t] = { demo: 0, form: 0, lunas: 0 };
        for (const x of (kj.results || [])) if (minat[x.tema]) minat[x.tema][x.jenis] = x.n;
        for (const x of (perTema.results || [])) if (minat[x.tema]) minat[x.tema].lunas = x.n;

        /* asal pembeli dalam periode: draf dibuat menurut tanggal dibuat, terbayar menurut tanggal dibayar */
        const asalMasuk = await db.prepare(`SELECT COALESCE(sumber,'tidak diketahui') s, COUNT(*) n FROM pesanan
          WHERE dibuat BETWEEN ? AND ? GROUP BY s`).bind(dari, sampai).all();
        const asalLunas = await db.prepare(`SELECT COALESCE(sumber,'tidak diketahui') s, COUNT(*) n, COALESCE(SUM(jumlah),0) rp FROM pesanan
          WHERE status='lunas' AND COALESCE(dibayar,dibuat) BETWEEN ? AND ? GROUP BY s`).bind(dari, sampai).all();
        const asal = {};
        for (const x of (asalMasuk.results || [])) asal[x.s] = { masuk: x.n, lunas: 0, rp: 0 };
        for (const x of (asalLunas.results || [])) asal[x.s] = Object.assign(asal[x.s] || { masuk: 0 }, { lunas: x.n, rp: x.rp });

        /* hal yang perlu tindakan - selalu dari SEMUA pesanan, tidak ikut periode */
        const perlu = await db.prepare(kolom + ` WHERE
            (status='lunas' AND email_terkirim=0 AND COALESCE(email,'')!='')
            OR (status='lunas' AND aktif=0 AND isi!='{}')
            OR (status='lunas' AND batas_edit > ?1 AND batas_edit < ?1 + 172800000)
            OR (status='lunas' AND aktif=1 AND simpan_sampai IS NOT NULL AND simpan_sampai < ?1 + ?2)
          ORDER BY dibuat DESC LIMIT 200`).bind(skr, HARI_PENGINGAT * 86400000).all();
        const draf = await db.prepare(`SELECT COUNT(*) n FROM pesanan WHERE status!='lunas'`).first();
        /* perpanjangan masa simpan yang dibayar dalam periode: pendapatan tambahan di luar surat baru */
        const pj = await db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(jumlah),0) rp, COALESCE(SUM(total),0) kotor FROM perpanjangan
          WHERE status='lunas' AND jumlah > 0 AND dibayar BETWEEN ? AND ?`).bind(dari, sampai).first();
        /* uang yang benar-benar dibayar pembeli (termasuk biaya transaksi) untuk surat lunas dalam periode */
        const kotor = await db.prepare(`SELECT COALESCE(SUM(COALESCE(total,jumlah)),0) rp FROM pesanan
          WHERE status='lunas' AND COALESCE(dibayar,dibuat) BETWEEN ? AND ?`).bind(dari, sampai).first();

        return jwb({
          ok: true, cari, dari, sampai, baris,
          lunas: hit.n, pendapatan: hit.rp,
          lalu: lalu ? { lunas: lalu.n, pendapatan: lalu.rp, masuk: masukLalu.n } : null,
          semua: { total: semua.n, lunas: semua.lunas || 0, pendapatan: semua.rp },
          per_tema: perTema.results || [], per_momen: perMomen.results || [],
          minat, asal, perlu: (perlu.results || []).map(ringkas), draf: draf.n,
          perpanjang: { n: pj.n || 0, rp: pj.rp || 0, kotor: pj.kotor || 0 }, kotor: kotor.rp || 0,
          sekarang: skr
        });
      }

      if (aksi === "email") return jwb(await kirimEmailKode(env, db, teks(badan.kode, 16), asal));

      /* ── harga & tema yang dibuka ── */
      if (aksi === "atur") {
        if (badan.harga !== undefined) {
          const h = Math.round(Number(badan.harga));
          if (!(h === 0 || (h >= 1000 && h <= 1000000))) return salah("Harga harus Rp0 (gratis) atau antara Rp1.000 dan Rp1.000.000.");
          await simpanPengaturan(db, "harga", h);
        }
        if (badan.harga_perpanjang !== undefined) {
          const h = Math.round(Number(badan.harga_perpanjang));
          if (!(h === 0 || (h >= 1000 && h <= 1000000))) return salah("Harga perpanjangan harus Rp0 (gratis) atau antara Rp1.000 dan Rp1.000.000.");
          await simpanPengaturan(db, "harga_perpanjang", h);
        }
        if (badan.metode && typeof badan.metode === "object") {
          const bersih = {};
          for (const m of DOKU.metodeTersedia) {
            const x = badan.metode[m.kode]; if (!x) continue;
            bersih[m.kode] = { aktif: !!x.aktif, tetap: Math.max(0, Math.round(Number(x.tetap) || 0)), persen: Math.max(0, Math.min(10, Number(x.persen) || 0)),
              min: x.min === undefined ? m.min : Math.max(1, Math.round(Number(x.min) || 1)) };
          }
          if (!Object.values(Object.assign({}, ...gabungMetode(JSON.stringify(bersih)).map(m => ({ [m.kode]: m.aktif })))).some(Boolean))
            return salah("Minimal satu metode pembayaran harus dibuka.");
          await simpanPengaturan(db, "metode", JSON.stringify(bersih));
        }
        if (Array.isArray(badan.tema_mati))
          await simpanPengaturan(db, "tema_mati", JSON.stringify(badan.tema_mati.filter(t => TEMA_SKEMA[t])));
        const a = await bacaPengaturan(db);
        return jwb({ ok: true, harga: a.harga, harga_perpanjang: a.hargaPerpanjang, tema_mati: a.temaMati, semua_tema: Object.keys(TEMA_SKEMA),
          tema_momen: Object.fromEntries(Object.entries(TEMA_SKEMA).map(([t, x]) => [t, x.momen])), metode: a.metode });
      }

      /* ── kode promo ── */
      if (aksi === "promo_daftar") {
        /* pendapatan per kode = jumlah yang benar-benar dibayar pembeli (tanpa biaya QRIS) -
           dipakai untuk menghitung hasil tiap kreator */
        /* komisi = persen × pendapatan (harga setelah promo, tanpa biaya transaksi); refund tidak dihitung */
        const r = await db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM pesanan WHERE promo=p.kode AND status='lunas') AS laku,
          (SELECT COALESCE(SUM(jumlah),0) FROM pesanan WHERE promo=p.kode AND status='lunas') AS pendapatan,
          (SELECT COALESCE(SUM(jumlah),0) FROM komisi_bayar WHERE promo=p.kode) AS komisi_dibayar
          FROM promo p ORDER BY p.dibuat DESC`).all();
        for (const x of (r.results || [])) {
          x.komisi_total = Math.floor((x.pendapatan || 0) * (x.komisi || 0) / 100);
          x.komisi_sisa = x.komisi_total - (x.komisi_dibayar || 0);
        }
        return jwb({ ok: true, promo: r.results || [] });
      }
      if (aksi === "promo_simpan") {
        const kode = normalKodePromo(badan.kode);
        if (kode.length < 3) return salah("Kode promo minimal 3 huruf/angka.");
        const jenis = badan.jenis === "persen" ? "persen" : "rupiah";
        const nilai = Math.round(Number(badan.nilai) || 0);
        const kreatorP = teks(badan.kreator, 40).replace(/^@+/, "");
        /* kode referral kreator boleh tanpa potongan (0) - pembeli bayar harga biasa, kreator tetap dapat komisi */
        if (nilai < 0 || (!(nilai > 0) && !kreatorP) || (jenis === "persen" && nilai > 100)) return salah("Besar potongan belum benar.");
        const komisi = Math.max(0, Math.min(90, Math.round(Number(badan.komisi) || 0)));
        if (komisi && !kreatorP) return salah("Komisi hanya untuk kode kreator. Isi akun kreatornya dulu.");
        const lama = await db.prepare(`SELECT terpakai,dibuat FROM promo WHERE kode=?`).bind(kode).first();
        await db.prepare(`INSERT OR REPLACE INTO promo(kode,jenis,nilai,kuota,terpakai,sampai,aktif,dibuat,kreator,komisi) VALUES(?,?,?,?,?,?,?,?,?,?)`)
          .bind(kode, jenis, nilai, Math.max(0, Math.round(Number(badan.kuota) || 0)), lama ? lama.terpakai : 0,
            Number(badan.sampai) || null, badan.aktif === false ? 0 : 1, lama ? lama.dibuat : Date.now(),
            kreatorP ? "@" + kreatorP : null, komisi).run();
        return jwb({ ok: true, kode });
      }
      if (aksi === "komisi_bayar") {
        const kode = normalKodePromo(badan.kode), jml = Math.round(Number(badan.jumlah) || 0);
        if (!(jml > 0)) return salah("Isi jumlah yang sudah ditransfer ke kreator.");
        if (!(await db.prepare(`SELECT 1 FROM promo WHERE kode=?`).bind(kode).first())) return salah("Kode tidak dikenal.", 404);
        await db.prepare(`INSERT INTO komisi_bayar(promo,jumlah,waktu,catatan) VALUES(?,?,?,?)`).bind(kode, jml, Date.now(), teks(badan.catatan, 120)).run();
        return jwb({ ok: true });
      }
      if (aksi === "promo_aktif") {
        await db.prepare(`UPDATE promo SET aktif=? WHERE kode=?`).bind(badan.nilai ? 1 : 0, normalKodePromo(badan.kode)).run();
        return jwb({ ok: true });
      }
      if (aksi === "promo_hapus") {
        await db.prepare(`DELETE FROM promo WHERE kode=?`).bind(normalKodePromo(badan.kode)).run();
        return jwb({ ok: true });
      }

      /* ── buka/tutup pesanan sementara ── */
      if (aksi === "tutup") {
        await simpanPengaturan(db, "tutup", badan.nilai ? teks(badan.pesan, 200) || "Pemesanan sedang ditutup sebentar. Coba lagi nanti, ya." : "");
        return jwb({ ok: true, tutup: (await bacaPengaturan(db)).tutup });
      }

      /* ── pulihkan dari cadangan ── */
      if (aksi === "pulihkan") {
        const mode = ["cek", "isi", "timpa"].includes(badan.mode) ? badan.mode : "cek";
        return jwb({ ok: true, mode, laporan: await pulihkan(env, db, badan.data, mode) });
      }
      if (aksi === "cadangan_ambil") {
        const nama = teks(badan.nama, 80);
        if (!/^cadangan\/[\w.-]+\.json$/.test(nama) || !env.FOTO) return salah("Nama cadangan tidak sah.");
        const o = await env.FOTO.get(nama);
        if (!o) return salah("Cadangan tidak ditemukan.", 404);
        return jwb({ ok: true, data: JSON.parse(await o.text()) });
      }

      /* ── refund: tandai, matikan surat, keluarkan dari pendapatan ── */
      if (aksi === "refund") {
        const kode = teks(badan.kode, 16);
        await db.prepare(`UPDATE pesanan SET status='refund', aktif=0 WHERE kode=? AND status='lunas'`).bind(kode).run();
        await catatKejadian(env, db, "refund dicatat", "Pesanan ditandai refund dari /developer. Kembalikan dananya lewat DOKU/transfer.", kode);
        return jwb({ ok: true });
      }

      /* ── permintaan hapus data (UU PDP): isi & kontak dihapus, catatan transaksi tetap ── */
      if (aksi === "anonimkan") {
        await lupakanPesanan(env, db, [teks(badan.kode, 16)], "permintaan", false);
        return jwb({ ok: true });
      }

      /* ── cadangan ── */
      if (aksi === "cadangan") return jwb({ ok: true, data: await buatCadangan(db) });
      if (aksi === "cadangan_daftar") {
        const d = env.FOTO ? await env.FOTO.list({ prefix: "cadangan/" }) : { objects: [] };
        return jwb({ ok: true, daftar: (d.objects || []).map(o => ({ nama: o.key, ukuran: o.size })).sort((a, b) => a.nama < b.nama ? 1 : -1) });
      }
      if (aksi === "cadangan_sekarang") return jwb({ ok: true, hasil: await cadangkanHarian(env, db) });

      /* ── tambah masa simpan tanpa bayar (mis. kompensasi) ── */
      if (aksi === "tambah_simpan") {
        const b = await db.prepare(`SELECT simpan_sampai FROM pesanan WHERE kode=?`).bind(teks(badan.kode, 16)).first();
        if (!b) return salah("Pesanan tidak ditemukan.", 404);
        await db.prepare(`UPDATE pesanan SET simpan_sampai=?, pengingat=NULL WHERE kode=?`)
          .bind(tambahBulan(Math.max(Number(b.simpan_sampai) || 0, Date.now()), BULAN_PERPANJANG), teks(badan.kode, 16)).run();
        return jwb({ ok: true });
      }

      if (aksi === "aktif") {
        await db.prepare(`UPDATE pesanan SET aktif=? WHERE kode=?`)
          .bind(badan.nilai ? 1 : 0, teks(badan.kode, 16)).run();
        return jwb({ ok: true });
      }

      if (aksi === "perpanjang") {
        await db.prepare(`UPDATE pesanan SET batas_edit=? WHERE kode=?`)
          .bind(Date.now() + HARI_EDIT * 86400000, teks(badan.kode, 16)).run();
        return jwb({ ok: true });
      }

      if (aksi === "hapus") {
        await lupakanPesanan(env, db, [teks(badan.kode, 16)], "permintaan", true);
        return jwb({ ok: true });
      }

      if (aksi === "periksa") {
        return jwb({
          ok: true,
          d1: true,
          r2: !!env.FOTO,
          resend: !!env.RESEND_API_KEY,
          doku: !!env.DOKU_CLIENT_ID && !!env.DOKU_SECRET_KEY,
          metode: (await bacaPengaturan(db)).metode.filter(m => m.aktif).map(m => m.nama).join(", ") || "tidak ada yang dibuka",
          mode: (modeSandbox(env) ? "Sandbox (uji coba)" : "Production (sungguhan)")
                + (modeDitegaskan(env) ? "" : " (DOKU_MODE belum diisi, dianggap Sandbox)"),
          sandbox: modeSandbox(env),
          mode_tegas: modeDitegaskan(env),
          pengirim: env.EMAIL_PENGIRIM || "(belum diisi)",
          harga: (await bacaPengaturan(db)).harga,
          jam_draf: JAM_DRAF,
          hari_edit: HARI_EDIT,
          bulan_simpan: BULAN_SIMPAN,
          email_hari_ini: ((await db.prepare(`SELECT n FROM pakai WHERE hari=? AND jenis='email'`)
            .bind(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)).first()) || { n: 0 }).n,
          batas_email: Number(env.BATAS_EMAIL_HARIAN) || BATAS_EMAIL_BAWAAN,
          tutup: (await bacaPengaturan(db)).tutup,
          staging: !!env.STAGING,
          kejadian: ((await db.prepare(
            `SELECT waktu,jenis,pesan,kode FROM kejadian ORDER BY waktu DESC LIMIT 20`).all()).results || [])
        });
      }

      return salah("Aksi tidak dikenal.");
    }

    return salah("Alamat tidak dikenal: /api/" + jalur, 404);

  } catch (e) {
    /* Pesan validasi (throw new Error("Nama penerima belum diisi.")) memang
       untuk pembeli. Galat internal (D1/SQL, TypeError, dll.) tidak boleh
       sampai ke klien - dicatat di tab Sistem, klien dapat pesan umum. */
    if (e && e.constructor === Error && !/D1_|SQLITE|SQL|no such|constraint/i.test(e.message || ""))
      return salah(e.message, 400);
    try { if (env.DB) await catatKejadian(env, env.DB, "galat server", (e && (e.name + ": " + e.message)) || "?", ""); } catch (_) {}
    return salah("Terjadi kesalahan di server. Coba lagi sebentar, ya.", 500);
  }
}
