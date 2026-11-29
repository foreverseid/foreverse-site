/* Penyusun video gaya obrolan pasangan (tanpa narasi).
   Bunyinya: ketikan & notifikasi dari video/bunyi.py, bunyi asli tema yang disadap perekam,
   dan lagu dari video/lagu.js di bagian akhir (tiap konten memilih lagunya: "musik": { "lagu": … }). Isi layar tema selalu rekaman asli.
   Pakai:
     LAYAR=540x760 SUARA=1 node rekam/rekam.mjs <tema>
     node video/obrolan.mjs video/konten/<id>.json     → rekaman/video/<id>.mp4 + <id>-sampul.jpg
     SAMPEL=0,2,8 node video/obrolan.mjs …             → hanya lembar frame di detik-detik itu
     SUARA_SAJA=1 node video/obrolan.mjs …             → gambar tetap, hanya suara dicampur ulang */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, rm, readdir, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { extname, join, resolve } from "node:path";
import { renderLagu } from "./lagu.mjs";

const AKAR = resolve(new URL("..", import.meta.url).pathname);
const FPS = 30;
const K = JSON.parse(await readFile(process.argv[2], "utf8"));
const KERJA = join(AKAR, "rekaman/video", K.id);
const ff = (...a) => execFileSync("ffmpeg", ["-y", "-v", "error", ...a]);
const durasi = f => +execFileSync("ffprobe", ["-v","error","-show_entries","format=duration","-of","csv=p=0", f]).toString();
const rekamanTema = join(AKAR, "rekaman", K.tema + ".mp4"), dataTema = join(AKAR, "rekaman", K.tema + ".json");
const perintah = `jalankan LAYAR=540x760 SUARA=1 node rekam/rekam.mjs ${K.tema}`;
if (!existsSync(rekamanTema) || !existsSync(dataTema)) throw new Error("rekaman belum ada: " + perintah);
const suaraTema = JSON.parse(await readFile(dataTema, "utf8")).suara;
if (!suaraTema) throw new Error("rekaman tanpa bunyi tema: " + perintah);
const ukuran = execFileSync("ffprobe", ["-v","error","-show_entries","stream=width,height","-of","csv=p=0", rekamanTema]).toString().trim();
if (ukuran !== "1080,1520") throw new Error(`ukuran rekaman ${ukuran}, harus 1080,1520: ${perintah}`);
await mkdir(KERJA, { recursive:true });

/* 1. frame rekaman tiap potongan tema */
for (const [i, k] of K.klip.entries()){
  k.dir = join(KERJA, "f" + i);
  await rm(k.dir, { recursive:true, force:true }); await mkdir(k.dir);
  ff("-ss", String(k.dari), "-t", String(k.lama + .4), "-i", rekamanTema, "-vf", `fps=${FPS}`, "-q:v", "3", join(k.dir, "%05d.jpg"));
  k.frame = (await readdir(k.dir)).sort();
}

/* jadwal ketukan tiap pesan "aku": jeda tidak rata seperti jempol sungguhan (lebih lama di awal kata
   dan sesudah tanda baca), boleh salah ketik lalu dihapus. Dipakai layar DAN bunyinya.
   "salah": { "di": <jumlah huruf benar sebelumnya>, "huruf": "<yang keliru>" } */
const LAJU_MAKS = 8;   // huruf per detik; di atas ini terlihat seperti diketik mesin
function jadwalKetik(p, benih){
  let s = benih * 7919 + 17;
  const acak = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const aksi = [];
  for (let i = 0; i < p.teks.length; i++){
    if (p.salah && p.salah.di === i){
      [...p.salah.huruf].forEach((h, j) => aksi.push({ h, isi: p.teks.slice(0, i) + p.salah.huruf.slice(0, j + 1) }));
      for (let j = p.salah.huruf.length - 1; j >= 0; j--)
        aksi.push({ h:"⌫", isi: p.teks.slice(0, i) + p.salah.huruf.slice(0, j), jeda: j === p.salah.huruf.length - 1 ? 3 : .8 });
    }
    aksi.push({ h:p.teks[i], isi:p.teks.slice(0, i + 1) });
  }
  let jumlah = 0;
  aksi.forEach((a, i) => {
    const lalu = i ? aksi[i - 1].h : "";
    const bobot = a.jeda || (/[.,?!]/.test(lalu) ? 2.2 : lalu === " " ? 1.5 : a.h === lalu ? .7 : a.h === " " ? .85 : 1);
    jumlah += i ? bobot * (.65 + .7 * acak()) : 0; a.titik = jumlah;
  });
  const [a, b] = p.ketik, laju = aksi.length / (b - a);
  if (laju > LAJU_MAKS) throw new Error(`"${p.teks}" diketik ${laju.toFixed(1)} huruf/detik (maks. ${LAJU_MAKS}): lebarkan "ketik" atau pendekkan teksnya`);
  return aksi.map(x => ({ t: a + (b - a) * x.titik / jumlah, h:x.h, isi:x.isi }));
}
K.pesan.forEach((p, i) => { if (p.ketik) p.tuts = jadwalKetik(p, i + 1); });

/* 2. panggung */
const srv = await new Promise(ok => { const s = createServer(async (q, r) => {
  try { const p = join(AKAR, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!p.startsWith(AKAR)) throw 0;
    r.writeHead(200, { "content-type": { ".html":"text/html", ".js":"text/javascript", ".png":"image/png", ".jpg":"image/jpeg" }[extname(p)] || "application/octet-stream" });
    r.end(await readFile(p)); } catch { r.writeHead(404); r.end(); } }).listen(0, () => ok(s)); });
const asal = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();

/* gambar QR hati dibuat oleh kode halaman selesai yang asli (selesai.html), dengan pustaka yang sama */
const halamanSelesai = await readFile(join(AKAR, "selesai.html"), "utf8");
const dari = halamanSelesai.indexOf("function jalurHati("), sampai = halamanSelesai.indexOf("function cek(){");
if (dari < 0 || sampai < 0) throw new Error("kode gambar QR di selesai.html tidak ditemukan");
const tautanQr = K.pesan.find(p => p.qr).qr;
const alatQr = await browser.newPage();
await alatQr.setContent('<canvas id="qrKanvas" width="1080" height="1080"></canvas>');
await alatQr.addScriptTag({ path: join(AKAR, "qrcode.min.js") });
const qrData = await alatQr.evaluate(({ kode, tautan }) => {
  const gambar = new Function("QR", "$", kode + "; return gambarQr;");
  const q = qrcode(0, "H"); q.addData(tautan); q.make();
  const n = q.getModuleCount(), pola = [...Array(n)].map((_, r) => [...Array(n)].map((_, c) => q.isDark(r, c)));
  gambar({ pola, n, bentuk:"hati" }, id => document.getElementById(id))();
  return document.getElementById("qrKanvas").toDataURL("image/png");
}, { kode: halamanSelesai.slice(dari, sampai), tautan: tautanQr });
await alatQr.close();
await writeFile(join(KERJA, "qr.png"), Buffer.from(qrData.split(",")[1], "base64"));

const page = await browser.newPage({ viewport:{ width:1080, height:1920 }, deviceScaleFactor:1 });
await page.goto(asal + "/video/obrolan.html", { waitUntil:"networkidle" });
await page.evaluate(([k, q]) => window.siapkan(k, q), [K, qrData]);
const url = f => "/" + f.slice(AKAR.length + 1);
const gambar = t => {
  const k = [...K.klip].reverse().find(k => t >= k.t);
  const frame = k ? url(join(k.dir, k.frame[Math.min(Math.floor((t - k.t) * FPS + 1e-6), k.frame.length - 1)])) : null;
  return page.evaluate(([t, f]) => window.gambar(t, f), [t, frame]);
};

if (process.env.SAMPEL){
  const keping = [];
  for (const [i, t] of process.env.SAMPEL.split(",").map(Number).entries()){
    await gambar(t); const n = join(KERJA, `sampel-${i}.jpg`); await page.screenshot({ path:n, type:"jpeg", quality:85 }); keping.push(n);
  }
  const kolom = Math.min(6, keping.length);
  ff(...keping.flatMap(k => ["-i", k]), "-filter_complex",
     keping.map((_, j) => `[${j}]scale=360:640[s${j}]`).join(";") + ";" + keping.map((_, j) => `[s${j}]`).join("") +
     `xstack=inputs=${keping.length}:layout=` + keping.map((_, j) => `${(j % kolom) * 366}_${Math.floor(j / kolom) * 646}`).join("|") + `:fill=red`,
     "-frames:v", "1", join(KERJA, "lembar.jpg"));
  console.log("✓ lembar periksa:", join(KERJA, "lembar.jpg"));
  await browser.close(); srv.close(); process.exit(0);
}

const bisu = join(KERJA, "bisu.mp4");
if (!process.env.SUARA_SAJA){
  const sementara = join(KERJA, "bisu.tmp.mp4");
  const p = spawn("ffmpeg", ["-y","-v","error","-f","image2pipe","-framerate",String(FPS),"-c:v","mjpeg","-i","-",
    "-c:v","libx264","-preset","veryfast","-crf","18","-pix_fmt","yuv420p","-r",String(FPS), sementara], { stdio:["pipe","inherit","inherit"] });
  for (let f = 0; f < Math.round(K.selesai * FPS); f++){
    await gambar(f / FPS);
    const buf = await page.screenshot({ type:"jpeg", quality:92 });
    if (!p.stdin.write(buf)) await new Promise(ok => p.stdin.once("drain", ok));
    if (f === 0) await writeFile(join(AKAR, "rekaman/video", K.id + "-sampul.jpg"), buf);
  }
  p.stdin.end(); await new Promise((ok, no) => p.on("close", c => c ? no(new Error("ffmpeg " + c)) : ok()));
  await rename(sementara, bisu);
}
const musik = join(KERJA, "musik.wav");
await renderLagu(browser, K.musik.lagu, K.selesai - K.musik.mulai, musik);
await browser.close(); srv.close();

/* 3. suara */
const kejadian = [];
for (const p of K.pesan){
  for (const x of p.tuts || []) kejadian.push({ t:x.t, jenis: x.h === " " ? "spasi" : x.h === "⌫" ? "hapus" : "ketik" });
  kejadian.push({ t: Math.max(.05, p.t), jenis: p.dari === "aku" ? "kirim" : "masuk" });
}
const q = K.bukaQr;
kejadian.push({ t:q.ketuk, jenis:"ketuk" }, { t:q.tahan[0], jenis:"tahan", lama:q.tahan[1] - q.tahan[0] }, { t:q.pilih, jenis:"ketuk" });
for (const [i, k] of K.klip.entries()){
  if (!k.sambung) kejadian.push({ t:k.t, jenis:"geser" });
  if (!(K.klip[i + 1] && K.klip[i + 1].sambung)) kejadian.push({ t:k.t + k.lama, jenis:"geser" });
}
kejadian.push({ t:K.tutup + .15, jenis:"penutup" });
await writeFile(join(KERJA, "kejadian.json"), JSON.stringify(kejadian));
const bunyi = join(KERJA, "bunyi.wav");
execFileSync("python3", [join(AKAR, "video/bunyi.py"), join(KERJA, "kejadian.json"), bunyi, String(K.selesai)]);

const masuk = ["-i", bunyi, "-i", musik], saring = [], campur = ["[b]", "[m]"];
const msMusik = Math.round(K.musik.mulai * 1000);
saring.push(`[1]aresample=44100,pan=stereo|c0=c0|c1=c0[b]`,
  `[2]volume=0.20,afade=t=in:d=1.5,adelay=${msMusik}|${msMusik},apad[m]`);
for (const [i, k] of K.klip.entries()){
  /* bunyi tema mulai belakangan dari gambarnya (baru ada sesudah ketukan pertama) */
  const mulai = k.dari - suaraTema.mulai, tunda = Math.max(0, -mulai), ms = Math.round((k.t + tunda) * 1000), lama = k.lama - tunda;
  masuk.push("-i", join(AKAR, "rekaman", suaraTema.berkas));
  saring.push(`[${3 + i}]atrim=${Math.max(0, mulai).toFixed(3)}:${(Math.max(0, mulai) + lama).toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,` +
    `afade=t=in:d=0.05,afade=t=out:st=${(lama - .12).toFixed(3)}:d=0.12,volume=1.25,adelay=${ms}|${ms},apad[t${i}]`);
  campur.push(`[t${i}]`);
}
saring.push(`${campur.join("")}amix=inputs=${campur.length}:normalize=0,afade=t=out:st=${(K.selesai - .6).toFixed(2)}:d=0.6,atrim=0:${K.selesai}[c]`);
const mentah = join(KERJA, "campur.wav");
ff("-f","lavfi","-i","anullsrc=d=0.1", ...masuk, "-filter_complex", saring.join(";"), "-map","[c]","-ar","44100", mentah);
/* ukur kenyaringan, naikkan rata ke -14 LUFS dengan pembatas puncak, lalu koreksi sekali lagi
   karena pembatas ikut memangkas ketukan yang tajam */
const kenyaring = f => +[...spawnSync("ffmpeg", ["-i", f, "-vn", "-af", "ebur128", "-f", "null", "-"], { encoding:"utf8" })
  .stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1];
const hasil = join(AKAR, "rekaman/video", K.id + ".mp4"), tmp = hasil.replace(".mp4", ".tmp.mp4");
const lufs = kenyaring(mentah);
let naik = -14 - lufs;
for (let i = 0; i < 2; i++){
  ff("-i", bisu, "-i", mentah, "-af", `volume=${naik.toFixed(2)}dB,lowpass=f=14000,aresample=176400,alimiter=limit=0.7:level=false:attack=2:release=60,aresample=44100`,
     "-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-shortest", tmp);
  naik += -14 - kenyaring(tmp);
}
await rename(tmp, hasil);
console.log(`✓ ${hasil} (${durasi(hasil).toFixed(1)} s, ${kenyaring(hasil)} LUFS)`);
