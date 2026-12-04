/* ══════════════════════════════════════════════════════════════════
   FOREVERSE \u00b7 kartu kenangan

   Satu gambar 1080\u00d71920 (pas untuk story) yang dibuat di HP penerima
   dari isi surat: nama tema, visual tema, nama penerima & pengirim, dan
   satu kalimat pilihan pembeli. Isi surat TIDAK pernah ikut ke kartu.

   Dipakai di dua tempat:
   \u00b7 pesan.html   \u2192 fvKartu.KALIMAT (3 kalimat pilihan per momen)
   \u00b7 tiap tema    \u2192 tema-dasar.js memuat berkas ini saat penutup tema
                    dibangun, lalu memanggil fvKartu.pasang(jangkar)

   Tema baru dapat kartu dengan menambah satu baris di TEMA di bawah
   dan gambar visual tanpa nama orang di /kartu/<tema>.webp (668\u00d7610).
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
   (koordinat gambar 668\u00d7610), supaya visualnya tidak memuat nama contoh. */
var TEMA = {
  "kado-riang":    { nama: "Kado Riang", momen: "birthday", kertas: "#FBF3EA", cahaya: "rgba(240,150,110,.22)", aksen: "#D9603A", selotip: "#F6C86A",
                     tulis: { x: 334, y: 432, rot: -4, font: "800 {u}px 'Baloo 2'", u: 92, warna: "#2A2140", maks: 470, rata: "center" } },
  "sampai-ketemu": { nama: "Sampai Ketemu", momen: "ldr", kertas: "#F4F1F8", cahaya: "rgba(59,49,104,.16)", aksen: "#3B3168", selotip: "#E8A5B0",
                     tulis: { x: 112, y: 506, rot: -5, font: "600 {u}px Fraunces", u: 60, warna: "#16161A", maks: 300, rata: "left" } },
  "bait":               { nama: "Bait", momen: "birthday", kertas: "#F8F1E7", cahaya: "rgba(62,46,122,.14)", aksen: "#3E2E7A", selotip: "#E8A5B0" },
  "kapsul-waktu":       { nama: "Kapsul Waktu", momen: "birthday", kertas: "#F3EFE4", cahaya: "rgba(180,138,62,.20)", aksen: "#6E5420", selotip: "#B9CF8A" },
  "rekap-umurmu": { nama: "Rekap Umurmu", momen: "birthday", kertas: "#F6F2FB", cahaya: "rgba(59,49,104,.16)", aksen: "#3B3168", selotip: "#F5C85B" },
  "balon-huruf":        { nama: "Balon Huruf", momen: "birthday", kertas: "#EEF5F2", cahaya: "rgba(30,99,102,.16)", aksen: "#1E6366", selotip: "#F5B99A" },
  "langit-harapan":     { nama: "Langit Harapan", momen: "birthday", kertas: "#F4EFF7", cahaya: "rgba(122,92,158,.18)", aksen: "#5A3E86", selotip: "#F7A25A" },
  "kapal-botol":        { nama: "Kapal dalam Botol", momen: "anniversary", kertas: "#EEF3F6", cahaya: "rgba(31,71,102,.16)", aksen: "#1F4766", selotip: "#E8734A" },
  "buku-kita": { nama: "Buku Kita", momen: "anniversary", kertas: "#FBF5E8", cahaya: "rgba(110,38,56,.16)", aksen: "#6E2638", selotip: "#E2C275" },
  "kalender-kita":      { nama: "Kalender Meja Kita", momen: "anniversary", kertas: "#F1F3F7", cahaya: "rgba(38,52,92,.14)", aksen: "#26345C", selotip: "#E8A5B0" },
  "mesin-capit":        { nama: "Mesin Capit", momen: "anniversary", kertas: "#F5F0F8", cahaya: "rgba(255,79,154,.16)", aksen: "#3A2366", selotip: "#FF7CB5" },
  "zona-waktu":         { nama: "Dua Jendela", momen: "ldr", kertas: "#F7F1E8", cahaya: "rgba(138,106,78,.16)", aksen: "#6A4E36", selotip: "#9ED4F2" },
  "celengan":           { nama: "Celengan Rindu", momen: "ldr", kertas: "#EFF6F2", cahaya: "rgba(200,100,60,.16)", aksen: "#B0532F", selotip: "#F2C14E" },
  "koper":              { nama: "Koper ke Kotamu", momen: "ldr", kertas: "#F0F4F9", cahaya: "rgba(46,90,168,.15)", aksen: "#2E5AA8", selotip: "#F2C14E" },
  "sulam":              { nama: "Sulaman Dua Kota", momen: "ldr", kertas: "#F4F1F8", cahaya: "rgba(200,50,62,.12)", aksen: "#A0242E", selotip: "#D8B48A" },
  "radio":              { nama: "Radio Tengah Malam", momen: "ldr", kertas: "#F2F1F6", cahaya: "rgba(122,30,44,.15)", aksen: "#7A1E2C", selotip: "#FFE27A" },
  "loker-terakhir":     { nama: "Loker Terakhir", momen: "graduation", kertas: "#F5F1E9", cahaya: "rgba(47,79,122,.15)", aksen: "#2F4F7A", selotip: "#E8A5B0" },
  "edisi-kamu": { nama: "Edisi Kamu", momen: "graduation", kertas: "#FBFAF7", cahaya: "rgba(232,115,74,.14)", aksen: "#3B3168", selotip: "#F5C85B" },
  "prosesi":            { nama: "Prosesi Wisuda", momen: "graduation", kertas: "#F8F3E8", cahaya: "rgba(122,32,48,.14)", aksen: "#7A2030", selotip: "#D9B45A" },
  "studio":             { nama: "Studio Foto Wisuda", momen: "graduation", kertas: "#EFF3FA", cahaya: "rgba(61,111,176,.16)", aksen: "#2F5B9A", selotip: "#F28CB1" },
  "persembahan":        { nama: "Halaman Persembahan", momen: "graduation", kertas: "#F4F0E8", cahaya: "rgba(31,90,68,.15)", aksen: "#1F5A44", selotip: "#D9B45A" },
  "confess-kunang":     { nama: "Toples Kunang-Kunang", momen: "confess", kertas: "#F2F2F7", cahaya: "rgba(255,229,107,.22)", aksen: "#2A2C5A", selotip: "#FFE56B" },
  "komputer-lama": { nama: "Komputer Lama", momen: "confess", kertas: "#EEF3F2", cahaya: "rgba(44,122,120,.16)", aksen: "#2C7A78", selotip: "#F5C85B" },
  "bangku-belakang":    { nama: "Kertas dari Bangku Belakang", momen: "confess", kertas: "#F6F1E6", cahaya: "rgba(46,90,68,.14)", aksen: "#2E5A44", selotip: "#F2C14E" },
  "getwell-365":        { nama: "36,5", momen: "getwell", kertas: "#EFF7F4", cahaya: "rgba(95,168,154,.18)", aksen: "#2F6B5F", selotip: "#E8734A" },
  "titipan":            { nama: "Paket Titipan", momen: "getwell", kertas: "#F7F2EA", cahaya: "rgba(201,149,94,.18)", aksen: "#9A6A3A", selotip: "#F2C14E" },
  "bubur":              { nama: "Semangkuk Bubur", momen: "getwell", kertas: "#FBF4EA", cahaya: "rgba(242,181,68,.18)", aksen: "#B5632A", selotip: "#4B7BC8" },
  "pasar-malam":        { nama: "Pasar Malam", momen: "askout", kertas: "#F6EFF2", cahaya: "rgba(242,166,90,.20)", aksen: "#7A3E6E", selotip: "#F2C14E" },
  "payung":             { nama: "Payung Berdua", momen: "askout", kertas: "#EFF3F6", cahaya: "rgba(94,116,136,.16)", aksen: "#2F5A5E", selotip: "#F28CB1" },
  "meja-dua":           { nama: "Makan Malam Pertama", momen: "askout", kertas: "#F8F1EA", cahaya: "rgba(200,50,62,.14)", aksen: "#A0242E", selotip: "#FFB84A" },
  "lewat-duluan":       { nama: "Dia Lewat Sini Duluan", momen: "lovenote", kertas: "#F8F1E9", cahaya: "rgba(181,83,60,.14)", aksen: "#B5533C", selotip: "#F2C14E" },
  "episode-kita": { nama: "Episode Kita", momen: "lovenote", kertas: "#F4F1EC", cahaya: "rgba(232,115,74,.16)", aksen: "#E8734A", selotip: "#F5E27A" },
  "selamanya":          { nama: "Selamanya", momen: "lovenote", kertas: "#F3F1F8", cahaya: "rgba(59,49,104,.16)", aksen: "#3B3168", selotip: "#E8A5B0" },
  "jemuran":            { nama: "Tali Jemuran", momen: "lovenote", kertas: "#EFF6F8", cahaya: "rgba(92,184,224,.18)", aksen: "#2E6A8A", selotip: "#E8734A" },
  "bekal":              { nama: "Bekal Makan Siang", momen: "lovenote", kertas: "#EFF4FA", cahaya: "rgba(127,207,184,.20)", aksen: "#2E7A6A", selotip: "#E8A5B0" },
  "kasus-pengirim":     { nama: "Kasus Pengirim Tanpa Nama", momen: "confess", kertas: "#F6F0E4", cahaya: "rgba(200,70,60,.12)", aksen: "#8A4A2E", selotip: "#E8D7B8" },
  "rekonstruksi":       { nama: "Rekonstruksi Hari Pertama", momen: "anniversary", kertas: "#F7F3EC", cahaya: "rgba(194,74,58,.12)", aksen: "#B5432F", selotip: "#F2C14E" },
  "rumah-contoh":       { nama: "Rumah Contoh", momen: "proposal", kertas: "#F9F1EE", cahaya: "rgba(181,83,60,.14)", aksen: "#B5533C", selotip: "#FFD98A" },
  "lukis":              { nama: "Melukis Bersama", momen: "proposal", kertas: "#F7F4EE", cahaya: "rgba(124,196,106,.16)", aksen: "#3B3168", selotip: "#F2C14E" },
  "seserahan":          { nama: "Seserahan", momen: "proposal", kertas: "#EFF4F1", cahaya: "rgba(44,78,68,.16)", aksen: "#2C4E44", selotip: "#D9B45A" },
  "kotak-musik":        { nama: "Kotak Musik Diservis", momen: "apology", kertas: "#EFF5F3", cahaya: "rgba(36,96,90,.16)", aksen: "#24605A", selotip: "#D9C08A" },
  "cangkir":            { nama: "Cangkir yang Retak", momen: "apology", kertas: "#F4F2EE", cahaya: "rgba(217,180,90,.20)", aksen: "#2A282C", selotip: "#D9B45A" },
  "tanaman":            { nama: "Tanaman yang Layu", momen: "apology", kertas: "#F9F6EA", cahaya: "rgba(106,176,76,.18)", aksen: "#4E8A3A", selotip: "#F2B8C6" },
  "garis-finis":        { nama: "Garis Finis", momen: "congrats", kertas: "#F0F6FA", cahaya: "rgba(200,85,60,.14)", aksen: "#C8553C", selotip: "#F2C14E" },
  "pengumuman":         { nama: "Papan Pengumuman", momen: "congrats", kertas: "#F6F2EA", cahaya: "rgba(155,227,107,.22)", aksen: "#3A6A2A", selotip: "#FFE27A" },
  "tumpeng":            { nama: "Tumpeng Syukuran", momen: "congrats", kertas: "#FBF5E6", cahaya: "rgba(242,200,64,.22)", aksen: "#3E7A36", selotip: "#E8734A" },
  "stasiun-terakhir":   { nama: "Stasiun Terakhir", momen: "parting", kertas: "#F6F1F4", cahaya: "rgba(200,122,134,.18)", aksen: "#5A4A86", selotip: "#F2B06A" },
  "kunci-cadangan":     { nama: "Kunci Cadangan", momen: "parting", kertas: "#F7F2EA", cahaya: "rgba(217,180,90,.18)", aksen: "#6A5A48", selotip: "#E8A5B0" },
  "pesawat":            { nama: "Pesawat Kertas", momen: "parting", kertas: "#F0F3F7", cahaya: "rgba(59,49,104,.12)", aksen: "#3B3168", selotip: "#9ED4F2" },
  "rumah-menyala":      { nama: "Rumah yang Menyala", momen: "spesial", kertas: "#F0F5F1", cahaya: "rgba(242,200,64,.20)", aksen: "#245A40", selotip: "#C8323E" },
  "hitung-mundur":      { nama: "Hitung Mundur di Atap", momen: "spesial", kertas: "#F0F1F7", cahaya: "rgba(92,195,184,.16)", aksen: "#2A2F60", selotip: "#E8734A" },
  "pabrik-cokelat":     { nama: "Cokelat Buatan Sendiri", momen: "spesial", kertas: "#FBF2EE", cahaya: "rgba(106,58,34,.14)", aksen: "#6A3A22", selotip: "#E8A5B0" },
  "gembok":             { nama: "Gembok di Jembatan", momen: "spesial", kertas: "#F3F1F7", cahaya: "rgba(180,154,232,.20)", aksen: "#3E3660", selotip: "#E8734A" },
  "toko-bunga":         { nama: "Toko Bunga Kecil", momen: "spesial", kertas: "#F4F6EE", cahaya: "rgba(200,50,62,.12)", aksen: "#A0242E", selotip: "#7CB45A" },
  "malam-takbiran":     { nama: "Malam Takbiran", momen: "spesial", kertas: "#F4F1F7", cahaya: "rgba(224,138,90,.18)", aksen: "#4A3478", selotip: "#8CBF5A" },
  "herbarium":          { nama: "Herbarium Kecil", momen: "spesial", kertas: "#F6F2F8", cahaya: "rgba(94,62,138,.16)", aksen: "#5E3E8A", selotip: "#F2D06A" },
  "pemutaran-perdana":  { nama: "Pemutaran Perdana", momen: "anniversary", kertas: "#F8F0EE", cahaya: "rgba(107,26,44,.16)", aksen: "#7A1E30", selotip: "#F2C14E" }
};
/* id tema lama yang sekarang dibuka dengan tema penggantinya */
var ALIAS = { "peta-perjalanan": "kapal-botol", "graduation-benih": "loker-terakhir" };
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
function label(c, s, x, y, warna){
  c.font = "800 20px 'Plus Jakarta Sans'";
  var w = 0; for (var i = 0; i < s.length; i++) w += c.measureText(s[i]).width + 3.6;
  kotakBulat(c, x, y, w + 36 - 3.6, 44, 6);
  c.fillStyle = warna; c.fill(); c.fillStyle = "#fff";
  teksRenggang(c, s, x + 18, y + 29, 3.6, "left");
}

/* ── kartu ──
   data: { tema, penerima, pengirim, kartu }. Hasil: Promise<Blob|null> */
function buat(data){
  var id = ALIAS[data.tema] || data.tema, T = TEMA[id]; if (!T) return Promise.resolve(null);
  return Promise.all([muatHuruf(), gambar("/kartu/" + id + ".webp?v=1"), gambar("/foreverse-logo.png")]).then(function(h){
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
    var eb = (LABEL[T.momen] || "") + " \u00b7 " + tgl, lb = teksRenggang(c, eb, 540, 168, 6.2, "center");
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
    p.fillStyle = VIOLET; p.textAlign = "left"; pas(p, "600 {u}px Fraunces", 40, T.nama, 470, 26); p.fillText(T.nama, 44, 36 + 610 + 64);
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
    c.rotate(-2 * Math.PI / 180); label(c, "UNTUK " + penerima.toUpperCase(), 44, -22, T.aksen); c.rotate(2 * Math.PI / 180);
    /* nama pengirim bergaya tulisan tangan di pojok kanan bawah catatan (pilihan Morfhi 3 Des) */
    if (pengirim) { c.fillStyle = T.aksen; c.textAlign = "right"; pas(c, "600 {u}px Caveat", 54, pengirim, 420, 34); c.fillText(pengirim, NW - 50, NH - 26); }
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
    ".fvk{box-sizing:border-box" + I + ";display:flex" + I + ";flex:none" + I + ";gap:16px;align-items:center;max-width:440px" + I + ";width:calc(100% - 8px)" + I + ";align-self:center;margin:18px auto 6px" + I + ";padding:16px" + I + ";border-radius:20px" + I + ";background:#FBFAF7" + I + ";color:#16161A" + I + ";box-shadow:0 10px 28px rgba(0,0,0,.14);text-align:left" + I + ";position:relative;z-index:5}" +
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
  var data = dataLuar || bacaData();
  /* Bait (/s/<kode>) tidak punya blok data: tema dan isinya diambil dari /api/surat */
  var kode = (location.pathname.match(/^\/s\/([A-Za-z0-9]+)/) || [])[1];
  if (!data.tema && !dataLuar && kode) {
    fetch("/api/surat?kode=" + encodeURIComponent(kode)).then(function(r){ return r.json(); })
      .then(function(j){ if (j && j.ok) pasang(jangkar, Object.assign({ tema: j.tema }, j.isi)); }).catch(function(){});
    return null;
  }
  if (!TEMA[ALIAS[data.tema] || data.tema] || !jangkar || !jangkar.parentNode) return null;
  if (document.querySelector(".fvk")) return document.querySelector(".fvk");
  gaya();
  var p = document.createElement("div"); p.className = "fvk";
  p.innerHTML = '<img class="fvk-pra" alt="Kartu kenangan">' +
    '<div class="fvk-isi"><p class="fvk-j">Simpan surat ini jadi kartu</p><p class="fvk-k">Gambar kenangan yang pas untuk story atau dikirim lewat chat.</p>' +
    '<div class="fvk-tb"><button type="button" class="fvk-u">Simpan kenangan</button><button type="button" class="fvk-d">Bagikan</button></div><p class="fvk-kabar" role="status"></p></div>';
  /* jangkar = tombol balasan (atau tautan WhatsApp). Kalau tombolnya berderet di wadah biasa,
     panel ditaruh setelah tombol terakhir di deret itu; kalau wadahnya baris (flex/grid), setelah barisnya.
     Wadah menyamping yang tidak boleh turun baris dilompati ke atas. */
  function menyamping(e, ketat){
    var cs = getComputedStyle(e), kolom = (cs.gridTemplateColumns || "none").split(" ").length;
    return (/flex/.test(cs.display) && /^row/.test(cs.flexDirection) && (!ketat || cs.flexWrap === "nowrap")) ||
      (/grid/.test(cs.display) && cs.gridTemplateColumns !== "none" && kolom > 1);
  }
  var j = jangkar;
  if (menyamping(j.parentNode, false)) j = j.parentNode;
  else while (j.nextElementSibling && /^(A|BUTTON)$/.test(j.nextElementSibling.tagName)) j = j.nextElementSibling;
  while (j.parentNode && j.parentNode !== document.body && menyamping(j.parentNode, true)) j = j.parentNode;
  j.parentNode.insertBefore(p, j.nextSibling);
  if (menyamping(j.parentNode, false)) p.style.setProperty("flex-basis", "100%", "important");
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
    tb.disabled = true; kabar.textContent = "Menyiapkan kartunya\u2026";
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
