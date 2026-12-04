# Standar Konten Video Foreverse v4

Berlaku untuk semua video TikTok & Instagram @foreverse.id (disetujui 29 Nov 2026).
Tujuannya: tiap video terasa dari merek yang sama, bentuknya bervariasi, dan penonton paham dalam 30 detik apa yang dijual.

---

## 1. Aturan semua gaya

1. **Tampilan produk selalu rekaman tema asli** (`rekam/rekam.mjs`). Boleh dipercepat (laju ≤3,5×) dan diperbesar; isi layarnya tidak pernah diubah. Narasi, teks layar, dan chat tidak menyebut sesuatu yang tidak ada di tema.
2. **Tanpa harga, promo, tanggal, atau ajakan membeli ("pesan sekarang") di dalam video.** Semua itu di caption. Ajakan ringan untuk melihat atau mencoba boleh.
3. Tidak menyebut AI, tanpa tanda pisah panjang, tanpa klaim berlebihan ("dijamin nangis", "termurah", "nomor 1"). Nama contoh selalu Amira & Adriel.
4. 1080×1920, 30 fps, H.264 + AAC, kenyaringan sekitar -14 LUFS dengan puncak di bawah -1 dBTP. **Durasi 25–35 detik.**
5. **Hook 0–3 detik** yang bikin berhenti scroll. Frame pertama sudah berisi hook utuh (jadi sampul). Puncaknya di sekitar 60–75% durasi.
6. **Penutup:** logo + **foreverse** + tagline "Surat digital yang bisa dimainkan." + foreverse.id.
7. Warna dan huruf merek (Fraunces, Plus Jakarta Sans). 230 px terbawah dan 150 px kanan tidak memuat teks penting.
8. **Gerak menarik dan bervariasi**, diturunkan dari isi adegan, tanpa menutupi layar produk.
9. **Bergiliran:** dua video berurutan tidak boleh sama gaya, pendekatan, atau temanya. Pendekatan: romantis-sinematik, komedi relatable, tebak/interaktif, ide kado/edukatif, satu tema banyak video, di balik layar.

## 2. Daftar gaya

| Kode | Gaya | Bentuk | Narasi | Butuh |
|---|---|---|---|---|
| A | Chat pasangan | chat buatan sendiri + rekaman tema + bunyi ketik | tidak | `video/obrolan.mjs` (sudah ada) |
| B | POV | teks layar pendek + rekaman + musik | tidak | `video/pov.mjs` (sudah ada) |
| C | Kado dunia nyata | QR hati dicetak, diselipkan di buket, dipindai kamera | tidak | Morfhi mencetak dan merekam tangannya (tanpa wajah); tampilan di kamera harus asli |
| D | Tebak / pilih akhirnya | video berhenti, penonton memilih di komentar | tidak | `video/pov.mjs` dengan adegan `jeda` (sudah ada, K08) |
| E | Foto geser | 5–7 slide | tidak | templat slide |
| F | Main tanpa kata | gerakan close-up yang memuaskan + bunyi asli tema | tidak | `video/pov.mjs` dengan `musik.tema` (sudah ada, K11) |
| G | Narasi sahabat | label, judul, bingkai HP, suara Achernar | ya | `video/susun.mjs` (sudah ada) |
| H | Sebelum vs sesudah | layar belah: chat panjang vs surat dimainkan | tidak | templat belah |
| I | Mini drama dua suara | Amira & Adriel bersambung | ya | suara kedua di AI Studio (belum dicoba) |
| J | Balas komentar | komentar sungguhan dijawab dengan video | bebas | menunggu ada komentar; komentar tidak dikarang |

Ide sekali uji: "Dari garis jadi hati" (garis berubah jadi sketsa, warna, gerak, lalu tema asli). Video tutorial atau pamer kode tidak dibuat.

## 3. Suara dan bunyi

- **Narasi tidak wajib.** Video tanpa narasi memakai bunyi yang cocok dengan konsepnya: bunyi asli tema (`SUARA=1`), efek buatan sendiri (`video/bunyi.py`), lagu dari `video/lagu.js`. Bunyi milik aplikasi chat mana pun tidak dipakai.
- **Musik latar bervariasi.** Tiap konten memilih lagunya (`"lagu"` di berkas konten) sesuai suasananya; dua video berurutan tidak memakai lagu yang sama (dijaga `uji.mjs`). Pilihan sekarang: bossa, arcade, jazz, gamelan, waltz, marimba. Kalau semua sudah terpakai berdekatan, tambah lagu baru di `video/lagu.js`.
- **Tagline selalu tertulis di penutup.** Diucapkan hanya di video bernarasi. Kata "Foreverse" tidak diucapkan.

## 4. Gaya A: chat pasangan

- Desain chat buatan sendiri, tanpa nama, logo, warna, atau bunyi aplikasi chat mana pun.
- Percakapan natural pasangan Indonesia: pendek, huruf kecil, saling balas cepat. Tanpa label "cerita contoh". Emoji di dalam gelembung belum dipakai.
- **Bukan testimoni.** Caption, komentar, dan balasan tidak menyebutnya chat pembeli. Konten testimoni dibuat terpisah, hanya dari pembeli sungguhan dengan izin tertulis.
- QR berbentuk hati boleh dikirim di chat, lalu dibuka dengan menahan gambarnya (pengalaman Morfhi di iPhone dan Samsung). Gambarnya dibuat kode `selesai.html` yang asli, menuju contoh `foreverse.id/tema/<id>?ref=video`, jadi penonton yang memindai sampai di contoh sungguhan.
- Reaksi di chat hanya menyebut hal yang terlihat di rekaman.
- **Ketikan harus manusiawi:** 5–7 huruf per detik (penyusun menolak di atas 8), jeda tidak rata, sesekali salah ketik lalu dihapus (`salah`). Kalau waktunya sempit, pendekkan pesannya, bukan mempercepat ketikan.
- Bunyi ketikan memakai bunyi tombol asli Android open source (`video/bunyi-hp`, Apache 2.0).

## 5. Gaya bernarasi (G dan I)

**Suara dulu, baru storyboard dan animasi.** Naskah disetujui, suara dibuat, baru detik tiap adegan, storyboard, dan animasinya disusun mengikuti suara itu. Urutan ini tidak pernah dibalik; sebelum suara ada, jangan menetapkan detik.

Satu kalimat, satu adegan, satu gagasan. 5–7 adegan isi + adegan tagline. Kalau narasi lebih dari 35 detik, naskahnya yang dipersingkat; percepatan suara maksimal 8% (`tempoSuara` ≤1,08).

### 5.1 Sinkronisasi suara dan gambar (wajib)

- Pergantian adegan jatuh **tepat saat kalimat berikutnya mulai diucapkan** (selisih ≤0,1 detik).
- Judul dan subjudul di layar adalah **ringkasan kalimat yang sedang diucapkan**: tidak mendahului, tidak tertinggal.
- Zoom atau momen penting dimulai **pas kata kuncinya terdengar**.
- **Logo dan tagline muncul tepat saat tagline mulai diucapkan.** Kalimat sebelumnya tetap di adegan produk.
- Video selesai paling lambat 0,8 detik setelah kata terakhir.
- Narasi dari AI Studio dipotong per kalimat dengan `rapikan_vo.py` di jeda antar kalimat; satu potongan = satu adegan.

### 5.2 Gaya bahasa

**Narasi (suara):**
- Persona tetap: **perempuan muda Jakarta yang cerita ke sahabatnya.** Bukan penyiar, bukan iklan.
- Bahasa lisan sehari-hari: *nggak, udah, abis, kirimin, deh, lho, tuh kan, eh*. Kalimat pendek, maksimal sekitar 12 kata.
- Uji baca: kalau kalimatnya tidak akan diucapkan orang ke temannya di tongkrongan, tulis ulang. Hindari kalimat yang terdengar seperti terjemahan ("Dan kamu… percaya"), puitis berlebihan, dan kata iklan ("dapatkan", "segera", "hanya", "terbaik").
- Titik tiga (…) untuk jeda dramatis; tanda seru untuk semangat; tanda tanya untuk menggoda.
- Tidak ada klaim berlebihan ("dijamin nangis", "termurah", "nomor 1"), tidak menyebut AI, tanpa tanda pisah panjang.

**Teks di layar:**
- Judul maksimal 7 kata, satu frasa disorot (miring, coral) dengan `*…*`.
- Subjudul satu kalimat pendek; boleh bahasa lisan seperti narasinya.

### 5.3 Suara (Google AI Studio)

- Model Gemini Flash TTS, satu blok, **suara Achernar**.
- Kolom gaya diisi dengan pola: persona + alur emosi per kalimat + "big pitch variation, never flat, never like an announcer".
- Tag yang dipakai hanya `<short pause>`, `<gasp>`, `<soft laugh>`. Jangan menaruh jeda panjang di antara kalimat; jeda diatur saat penyusunan.
- Morfhi menjalankan 2–4 kali dan mengirim hasil terbaik dalam satu WAV utuh.

Pola teks gaya:
```
Playful young woman from Jakarta telling her best friend <jenis cerita>, everyday Indonesian slang, close to the mic, natural timing like a TikTok storyteller. <emosi kalimat 1>. <emosi kalimat 2>. ... End warm and sincere on "Surat digital yang bisa dimainkan". Big pitch variation, never flat, never like an announcer.
```

### 5.4 Tampilan gaya G

- Label kecil violet `<Momen> · <Nama tema>` + titik coral di y≈236, titik adegan di kanan.
- Judul Fraunces 78 px; subjudul Plus Jakarta Sans 34 px.
- Bingkai HP di tengah berisi rekaman tema.
- Musik latar dari `video/lagu.js` (kolom `"lagu"`), mengecil saat narasi; bunyi "wus" halus tiap pergantian adegan.
- Transisi bervariasi dan diturunkan dari isi adegan; satu video tidak mengulang satu transisi dari awal sampai akhir.

## 6. Montase

Satu video yang menyambung potongan pendek dari 3–5 tema, tiap potongan minimal 3 detik. Label mengikuti tema yang tampil; narasi tidak menyiratkan satu cara main berlaku di semua tema; video sesudah montase tidak memakai tema yang ada di montase.

## 7. Caption & unggahan

- **Susunan tetap:** `Untuk: yang …` → satu kalimat tentang suratnya + 💌 → `Coba contohnya di foreverse.id.` → `P.S.` berisi satu pertanyaan → tagar.
- Komentar sematan dibuka `P.P.S.`
- **4 tagar** (maks. 5): #suratdigital, #foreverse, 1 momen, 1 hubungan.
- Nama seri dan nomor tidak ditulis di sosmed; hanya untuk arsip di Google Drive.
- Tautan bio Instagram dan TikTok: `https://foreverse.id` polos, tanpa label utm (diputuskan 1 Des 2026, lebih rapi).
- Jam utama 19.00 WIB. 3 hari pertama unggah setiap hari, lalu tiap 2 hari.
- Catat metrik hari ke-1 dan ke-7 di spreadsheet "Kalender & Metrik Konten".
- Sistem komunikasi lengkap: dokumen `claude/sistem-komunikasi-sosmed.md`; berkas induk di Google Drive.

## 8. Alur kerja satu konten

| Langkah | Siapa | Waktu Morfhi |
|---|---|---|
| Konsep dan naskah atau chat (+ teks gaya kalau bernarasi) | Claude | 2 menit membaca dan menyetujui |
| Hanya gaya bernarasi: suara di AI Studio, kirim WAV | Morfhi | 5 menit |
| Rekam tema, susun, animasi, render, periksa | Claude | — |
| Dengarkan hasil, unggah + caption | Morfhi | 5 menit |

Di TikTok, nyalakan pengungkapan konten komersial saat mengunggah. Untuk video bernarasi suara buatan, nyalakan juga label AI.

**Potongan rekaman selalu dipatok** (sejak 1 Des 2026): di berkas konten, setiap `rekaman`/`klip` memakai `"patok": "<nama>"` + `"dari": <detik sesudahnya, boleh negatif>`. Nama = bagian rekaman (`a.bagian`) atau tanda momen (`a.tanda` di skrip rekam, tercatat di `rekaman/<tema>.json`). Detik mutlak ditolak penyusun, karena waktu adegan bergeser tiap tema direkam ulang. Kolom opsional `tanpaTeks` (mis. `["TANGGAL"]`) membuat penyusun membaca tiap frame potongan dengan OCR dan menolak render kalau kata itu terbaca. Setelah render: `python3 video/periksa_ocr.py rekaman/video/<id>.mp4` (OCR tiap 0,25 s: tanggal, harga, "AI"; hasil "AI" dari foto bisa salah baca, cek frame-nya).

Perintah gaya G:
1. `node rekam/rekam.mjs <tema>`
2. `video/konten/<id>.json`: tiap adegan `judul`, `sub`, `naskah`, `rekaman {dari, laju}`, opsional `zoom {x, y, s, mulai, lama}`; adegan terakhir `penutup: true` hanya berisi tagline; `lagu` untuk musik latar.
   - Montase: tiap adegan boleh punya `rekaman.tema` dan `alis` sendiri. Halaman situs direkam dengan `rekam/tema/situs-qr.mjs` dan `situs-katalog.mjs` (butuh `node sim.mjs` berjalan).
   - Gerak: `masuk` = transisi bingkai HP (`geser`, `naik`, `miring`, `zoom`, `putar`, `jatuh`; kalau kosong bergiliran otomatis), `kunci` = detik kata kunci di adegan itu (bingkai berdenyut, frasa sorotan berganti warna). Detik kata kunci diambil dari transkrip potongan narasi.
3. `python3 video/rapikan_vo.py vo.wav rekaman/video/<id> <titik potong antar kalimat> 0.3`
4. `SAMPEL=1 node video/susun.mjs video/konten/<id>.json` → periksa `lembar.jpg`
5. `node video/susun.mjs video/konten/<id>.json` → `rekaman/video/<id>.mp4` + sampul

Perintah gaya A:
1. `LAYAR=540x760 SUARA=1 node rekam/rekam.mjs <tema>` (rekaman ukuran peramban HP, bunyi tema ikut)
2. `video/konten/<id>.json`: `kontak`, `jam`, `judul`, `riwayat`, `pesan` (detik terkirim `t`; `ketik [mulai, selesai]` untuk pesan pemilik HP, `mengetik` untuk lawan bicara, `qr` berisi tautan, `salah` untuk salah ketik), `bukaQr`, `klip` (`t`, `lama`, `dari`, opsional `zoom`, `sambung`), `musik` (`mulai`, `lagu`), `tutup`, `selesai`
3. `SAMPEL=0,3,12 node video/obrolan.mjs video/konten/<id>.json` → periksa `lembar.jpg`
4. `node video/obrolan.mjs video/konten/<id>.json` → `rekaman/video/<id>.mp4` + sampul (`SUARA_SAJA=1` untuk mencampur ulang suara)

Perintah gaya B (POV):
1. `SUARA=1 node rekam/rekam.mjs <tema>` (1080×1920, bunyi tema ikut). Untuk momen khusus, skrip rekam boleh punya pilihan sendiri, misalnya `KETAHUAN=1` di Bangku Belakang (sekali ketahuan Bu Guru).
2. `video/konten/<id>.json`: `tema`, `adegan` (`t`, `teks` dengan sorotan `*…*` dan awalan `POV:`, `rekaman {dari, laju}`, opsional `zoom`, `kocok` = detik layar bergetar, `bunyiTema`), adegan QR tanpa `rekaman`, `qr` (`t`, `tautan` ke `foreverse.id/tema/<id>?ref=video`, `tampil`), `tutup`, `selesai`, `slogan`, `musik` (`lagu`, opsional `volume`). Teks satu baris pendek, huruf biasa (awal kalimat kapital).
3. `SAMPEL=0,3,12 node video/pov.mjs video/konten/<id>.json` → periksa `lembar.jpg`
4. `node video/pov.mjs video/konten/<id>.json` → `rekaman/video/<id>.mp4` + sampul (`SUARA_SAJA=1` untuk mencampur ulang suara). Bunyi asli tema hanya di adegan berlaju ≤1,2×.

Gaya D (tebak / pilih akhirnya) memakai penyusun yang sama (`video/pov.mjs`): adegan jeda diberi `"jeda": {"hitung": 3}` dan `rekaman.beku: true` (gambar berhenti di satu frame, hitung mundur 3-2-1 di bawah pilihan jawaban, detak tiap angka). Adegan sesudahnya yang meneruskan gambar diberi `"sambung": true`. Momen pertanyaan dipatok ke tanda di skrip rekam (mis. `kuis`, `kuis-jawab` di Kalender Meja Kita). Tanpa awalan `POV:`. Contoh: `video/konten/k08-kalender-tebak.json`.

Gaya F (main tanpa kata) juga lewat `video/pov.mjs`: hanya adegan pertama yang punya `teks` (hook), adegan lain tanpa teks, tanpa `qr`, dan `"musik": {"tema": true}`. Bunyinya kotak musik + bunyi sentuhan asli tema (rekaman `SUARA=1`), tanpa lagu dari `video/lagu.js`, supaya tidak bertabrakan dengan melodi tema. Adegan berlaju ≤1,2× bunyinya ikut dipercepat; adegan lebih cepat memakai bunyi dari titik yang sama dengan laju normal, disambung pudar 0,25 s. Contoh: `video/konten/k11-rumah-menyala.json`.

## 9. Periksa sebelum dikirim

- [ ] Durasi 25–35 detik, gambar dan suara sama panjang.
- [ ] Kenyaringan sekitar -14 LUFS, puncak di bawah -1 dBTP.
- [ ] Frame pertama memuat hook utuh; penutup memuat tagline.
- [ ] Teks, chat, atau narasi cocok dengan yang terlihat di tema.
- [ ] Teks penting terbaca dan tidak tertutup tombol aplikasi.
- [ ] Gerak halus dan tidak menutupi isi layar.
- [ ] QR yang tampil terbaca pemindai dan menuju alamat yang benar.
- [ ] `python3 video/periksa_ocr.py` bersih (tanggal, harga, AI), temuan dicek dengan mata.
- [ ] Gaya bernarasi: pergantian adegan pas awal kalimat, logo muncul pas tagline diucapkan, transkrip ulang utuh.
