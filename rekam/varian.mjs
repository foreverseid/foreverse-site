/* Data uji "pembeli sungguhan" untuk semua tema, dibuat lewat rapikanIsi() API
   (aturan yang sama dengan pesanan asli), berangkat dari data demo tiap tema:
     maks    semua teks pembeli sepanjang batasnya, ada kata panjang tanpa spasi,
             baris baru di surat, nama 20 huruf dengan tanda kutip/apostrof/emoji,
             tiap teks diakhiri penanda "titikakhir" untuk memeriksa teks terpotong
     kosong  semua isian opsional dikosongkan (surat bagian 2–3, keterangan foto,
             titik temu, WhatsApp, dsb.), angka umur/tahun/hari disembunyikan
     lama    surat yang dibuat sebelum isian tambahan Standar Tema v1 ada
   Hasil: rekaman/varian/<varian>/<tema>-demo.json, dipakai rekam.mjs lewat VARIAN=<varian>.
   Pakai: node rekam/varian.mjs                                                  */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
const AKAR = resolve(new URL("..", import.meta.url).pathname);
const API = join(AKAR, "functions/api/[[jalur]].js");
const { rapikanIsi, isiUntukPenerima } = await import(API);
const sumber = await readFile(API, "utf8");
const SKEMA = Object.fromEntries([...sumber.match(/const TEMA_SKEMA = \{([\s\S]*?)\n\};/)[1]
  .matchAll(/"([\w-]+)":\s*\{ nfoto: \d+, foto: "(\w+)", momen: "(\w+)" \}/g)].map(m => [m[1], { foto: m[2], momen: m[3] }]));
const TAMBAHAN = Object.fromEntries([...sumber.match(/const TAMBAHAN = \{([\s\S]*?)\n\};/)[1]
  .matchAll(/"([\w-]+)": \{ kunci: "(\w+)"/g)].map(m => [m[1], m[2]]));

const env = {};
const BUKAN_TEKS = /^(tanggal|jam|kota|ucapan|jenis|jenjang|karakter|src|bentuk|mime|warna|benar|slot|fx|fy|lagu|waPengirim|kunci)/i;
const PANJANG = "Wkwkwkwkwkwkwkwkwkwkwkwkwk";   // 26 huruf tanpa spasi
const PEMBUKA = ["Aku masih ingat", "Kamu pernah bilang", "Waktu itu kita", "Yang paling lucu", "Sejak hari itu", "Jujur aja", "Kalau nanti", "Pas kamu sakit", "Inget nggak", "Satu hal lagi", "Makasih ya", "Pokoknya"];
let ke = 0;
/* tiap teks berbeda (seperti tulisan pembeli sungguhan), tetap sepanjang batasnya */
const kalimat = () => { const b = PEMBUKA[ke % PEMBUKA.length] + " " + (++ke); return b + " waktu kita kehujanan di depan minimarket, kamu ketawa terus sampai aku ikut ketawa " + PANJANG + " dan rasanya pengin balik ke hari itu lagi. " + b + " lagi, karena kamu selalu sabar nungguin aku pulang kerja"; };
const NAMA = { penerima: "Amira D'Angela Putri", pengirim: 'Adriel "Adi" 🌙 Sena' };   // nama contoh hanya Amira & Adriel (keputusan Morfhi), diperpanjang untuk uji

function demoData(html){
  const m = html.match(/<script id="foreverse-data" type="application\/json">\n?([\s\S]*?)\n?<\/script>/);
  return m ? JSON.parse(m[1]) : null;
}
function badanDari(d){ return { isi: structuredClone(d), whatsapp: "6289512385393", foto: (d.foto || []).map(f => ({ caption: f.caption, fx: f.fx, fy: f.fy })) }; }
/* ubah setiap daun teks (selain enum/tanggal) dengan fungsi ganti */
function ubahTeks(o, ganti, kunci = ""){
  if (Array.isArray(o)) return o.map(x => ubahTeks(x, ganti, kunci));
  if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, BUKAN_TEKS.test(k) ? v : ubahTeks(v, ganti, k)]));
  return typeof o === "string" && !/^\d{4}-\d\d-\d\d|^\d\d:\d\d$/.test(o) ? ganti(o, kunci) : o;
}
const coba = async (tema, badan, lama) => { try { return await rapikanIsi(env, "uji", badan, lama, tema); } catch (e) { return e; } };

async function maks(tema, d){
  const b = badanDari(d);
  b.isi = ubahTeks(b.isi, (s, k) => k === "surat" ? kalimat() + "\n" + kalimat() : kalimat());
  Object.assign(b.isi, NAMA);
  b.foto = b.foto.map(f => ({ ...f, caption: kalimat() }));
  const r = await coba(tema, b, d);
  if (r instanceof Error) throw new Error(tema + " maks: " + r.message);
  /* penanda di ujung tiap teks yang dipotong batasnya */
  return ubahTeks(r, s => s.length > 24 && PEMBUKA.some(p => s.startsWith(p)) ? s.slice(0, s.length - 11) + " titikakhir" : s);
}
async function kosong(tema, d){
  let b = badanDari(d); b.whatsapp = "";
  for (const k of Object.keys(b.isi)) if (/^sembunyi/.test(k)) b.isi[k] = true;
  b.foto = b.foto.map(f => ({ ...f, caption: "" }));
  /* kosongkan satu per satu; pertahankan yang ternyata wajib */
  const jalur = [];
  (function telusur(o, p){ if (Array.isArray(o)) o.forEach((x, i) => telusur(x, p.concat(i)));
    else if (o && typeof o === "object") Object.entries(o).forEach(([k, v]) => { if ((!BUKAN_TEKS.test(k) || /^tanggal/.test(k)) && k !== "penerima" && k !== "pengirim") telusur(v, p.concat(k)); });
    else if (typeof o === "string" && o) jalur.push(p); })(b.isi, []);
  for (const p of jalur){
    const uji = structuredClone(b), ujung = p.slice(0, -1).reduce((o, k) => o[k], uji.isi);
    ujung[p.at(-1)] = "";
    if (!((await coba(tema, uji, d)) instanceof Error)) b = uji;
  }
  const r = await coba(tema, b, d);
  if (r instanceof Error) throw new Error(tema + " kosong: " + r.message);
  return r;
}
function lama(tema, d){
  const k = TAMBAHAN[tema]; if (!k) return null;
  const c = structuredClone(d); delete c[k]; return c;
}

for (const v of ["maks", "kosong", "lama"]) await mkdir(join(AKAR, "rekaman/varian", v), { recursive:true });
const ringkas = [];
for (const tema of Object.keys(SKEMA)){
  const d = demoData(await readFile(join(AKAR, tema + "-demo.html"), "utf8"));
  if (!d){ ringkas.push(tema + ": tanpa blok data (dilewati)"); continue; }
  const hasil = { maks: await maks(tema, d), kosong: await kosong(tema, d), lama: lama(tema, d) };
  for (const [v, isi] of Object.entries(hasil)) if (isi)
    await writeFile(join(AKAR, "rekaman/varian", v, tema + "-demo.json"), JSON.stringify(isiUntukPenerima(isi), null, 1));
  const kos = [];
  ubahTeks(hasil.kosong, (s, k) => { if (!s) kos.push(k); return s; });
  ringkas.push(tema + ": kosong → " + [...new Set(kos)].join(",") + (hasil.lama ? " · lama tanpa " + TAMBAHAN[tema] : ""));
}
console.log(ringkas.join("\n"));
