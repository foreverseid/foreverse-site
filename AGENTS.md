# Foreverse — panduan untuk AI coding agent

Foreverse (foreverse.id) menjual surat digital interaktif: satu halaman web
yang dipersonalisasi dan DIMAINKAN penerimanya. Pemilik: Morfhi, satu-satunya
pengelola. Konteks lengkap: Google Drive "Foreverse — Arsip Project".

## Aturan keras
- Push/merge ke `main` = langsung tayang. Jangan merge sebelum `node uji.mjs` lulus.
- Nama contoh di demo, data uji, konten: selalu **Amira & Adriel**. Tidak ada nama orang sungguhan.
- Tidak ada secret (kunci DOKU/Resend, password, token) atau data pembeli di kode, PR, atau komentar.
- Teks pembeli dipakai persis apa adanya, termasuk salah ketik. Jangan "merapikan".
- Jangan ubah berkas tema (`<tema>.html`, `<tema>-demo.html`) kecuali tugasnya memang itu.
- Jangan ganti nama `functions/api/[[jalur]].js` (kurung ganda wajib).
- Blok `<script id="foreverse-data">` di berkas tema harus diakhiri `}` + baris baru + `</script>`.
- Tidak ada yang menganggur: kode, berkas, kelas CSS yang tidak terpakai dihapus.
- Satu tugas, satu PR. Jangan menambah perubahan yang tidak diminta.
- Undangan pernikahan BUKAN bagian repo ini (proyek terpisah).

## Struktur
- `worker.js` — Cloudflare Worker (rute, sisip data surat).
- `functions/api/[[jalur]].js` — API: pesanan, DOKU QRIS, email Resend, D1, R2.
- `<tema>.html` — mesin tiap tema; `<tema>-demo.html` — demo Amira & Adriel.
- `tema-dasar.js` — dimuat SEMUA berkas tema (mesin & demo) sebelum skrip tema: kunci zoom,
  aturan suara iPhone (lagu yang ditolak diputar saat ketukan berikutnya, jeda saat halaman
  ditinggal), dan pengaman seretan. Tema baru wajib memuatnya (`<script src="/tema-dasar.js?v=N">`);
  naikkan `v` di semua tema kalau isinya berubah. Jangan menulis ulang hal-hal itu di dalam tema.
- `pesan.html` formulir · `index.html` katalog · `developer.html` panel pemilik.
- `uji.mjs` + `sim.mjs` — uji otomatis dengan simulator (tanpa kunci sungguhan).
- `rekam/` — perekam video 9:16 untuk konten (tidak ikut tayang).
  `node rekam/rekam.mjs <tema>` → `rekaman/<tema>.mp4` + potongan per bagian.
  Skrip per tema di `rekam/tema/<tema>.mjs`; contoh: `kasus-pengirim.mjs`.
  Mainkan dengan sentuhan sungguhan (klik/seret), jangan memanggil fungsi internal.
- `video/` — penyusun video konten (tidak ikut tayang): `susun.mjs` (gaya bernarasi) dan
  `obrolan.mjs` (gaya chat, tanpa narasi), keduanya di atas rekaman tema asli. Aturan gaya di
  `video/STANDAR.md`; satu konten = `video/konten/<id>.json`.

## Uji
- `node uji.mjs` wajib lulus sebelum PR (Node 22+). Tambah uji untuk perilaku baru.
- `node uji-hp.mjs` (butuh Playwright) wajib lulus kalau yang diubah tema, `tema-dasar.js`,
  `pesan.html`, atau tata letak HP: seretan, zoom, suara, formulir 5 langkah, dengan sentuhan sungguhan.
- Tema baru: benda yang dipindah ke `<body>` saat diseret harus memanggil `setPointerCapture` lagi,
  musik harus dimulai (`MU.play()`), dan kotak musik bawaan harus ada. Aturan iPhone: suara baru
  boleh berbunyi setelah KETUKAN, bukan setelah seretan; `tema-dasar.js` yang mengurusnya.
- Perubahan tampilan: ambil tangkapan layar di 412×900 dan 1280×800, lalu periksa.
- `node_modules/` dan `rekaman/` tidak pernah di-commit.

## Bahasa
- Teks untuk pengguna: Bahasa Indonesia, hangat, kalimat pendek, tidak lebay.
- Ringkasan PR: apa yang berubah, apa yang terbukti, apa yang belum teruji.
