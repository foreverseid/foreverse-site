/* Penyusun video gaya POV (gaya B) dan tebak (gaya D), tanpa narasi: rekaman tema asli + satu baris teks per adegan,
   lalu kode QR hati (dari kode halaman selesai yang asli) dan penutup. Bunyinya: bunyi asli tema di
   adegan yang diputar dengan laju normal, "wus" tiap pergantian dari video/bunyi.py, dan lagu dari video/lagu.js.
   Pakai:
     SUARA=1 node rekam/rekam.mjs <tema>                 (rekaman 1080×1920 + bunyi tema)
     node video/pov.mjs video/konten/<id>.json           → rekaman/video/<id>.mp4 + <id>-sampul.jpg
     SAMPEL=0,3,12 node video/pov.mjs …                  → hanya lembar frame di detik-detik itu
     SUARA_SAJA=1 node video/pov.mjs …                   → gambar tetap, hanya suara dicampur ulang
   Berkas konten: tema, tanpaTeks? [kata terlarang, dibaca OCR], adegan [{t, teks, rekaman{patok, dari, laju, beku?}, zoom?, kocok?, bunyiTema?, jeda?, sambung?}], qr {t, tautan, tampil},
   tutup, selesai, slogan, musik {lagu, volume?} atau musik {tema: true}. Adegan QR tidak punya "rekaman"; tanpa "qr" berarti tanpa adegan QR.
   musik.tema (gaya F, main tanpa kata): tanpa lagu dari video/lagu.js; tiap adegan memakai bunyi asli tema
   (kotak musik + bunyi sentuhan). Adegan berlaju ≤1,2× dipercepat seperti gambarnya; adegan lebih cepat
   memakai bunyi tema dari titik yang sama dengan laju normal, disambung dengan pudar pendek.
   Gaya D (tebak): adegan dengan "jeda": {"hitung": 3} + rekaman.beku = true → gambar berhenti di satu frame
   rekaman, hitung mundur 3-2-1 tampil, bunyi detak tiap angka; penonton menjawab di komentar. */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, rm, readdir, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { extname, join, resolve } from "node:path";
import { renderLagu } from "./lagu.mjs";
import { qrHati } from "./qrhati.mjs";
import { patok } from "./patok.mjs";
import { periksaTanpaTeks } from "./tanpateks.mjs";

const AKAR = resolve(new URL("..", import.meta.url).pathname);
const FPS = 30;
const K = JSON.parse(await readFile(process.argv[2], "utf8"));
const KERJA = join(AKAR, "rekaman/video", K.id);
const ff = (...a) => execFileSync("ffmpeg", ["-y", "-v", "error", ...a]);
const durasi = f => +execFileSync("ffprobe", ["-v","error","-show_entries","format=duration","-of","csv=p=0", f]).toString();
const rekamanTema = join(AKAR, "rekaman", K.tema + ".mp4"), dataTema = join(AKAR, "rekaman", K.tema + ".json");
const perintah = `jalankan SUARA=1 node rekam/rekam.mjs ${K.tema}`;
if (!existsSync(rekamanTema) || !existsSync(dataTema)) throw new Error("rekaman belum ada: " + perintah);
const dataRekaman = JSON.parse(await readFile(dataTema, "utf8")), suaraTema = dataRekaman.suara;
if (!suaraTema) throw new Error("rekaman tanpa bunyi tema: " + perintah);
const ukuran = execFileSync("ffprobe", ["-v","error","-show_entries","stream=width,height","-of","csv=p=0", rekamanTema]).toString().trim();
if (ukuran !== "1080,1920") throw new Error(`ukuran rekaman ${ukuran}, harus 1080,1920: ${perintah}`);
if (K.selesai < 25 || K.selesai > 35) throw new Error(`durasi ${K.selesai} detik, standar 25–35`);
await mkdir(KERJA, { recursive:true });

/* potongan dipatok ke momen rekaman (video/patok.mjs), bukan detik mutlak */
for (const a of K.adegan) if (a.rekaman) a.rekaman.dari = patok(dataRekaman, a.rekaman, "adegan");

/* 1. frame rekaman tiap adegan (laju ≤3,5×, standar) */
K.adegan.forEach((a, i) => { a.akhir = i + 1 < K.adegan.length ? K.adegan[i + 1].t : K.tutup; });
for (const [i, a] of K.adegan.entries()){
  if (!a.rekaman) continue;
  const laju = a.rekaman.laju || 1;
  if (laju > 3.5) throw new Error(`adegan ${i + 1}: laju ${laju}, maks. 3,5`);
  a.dir = join(KERJA, "f" + i);
  await rm(a.dir, { recursive:true, force:true }); await mkdir(a.dir);
  if (a.rekaman.beku) ff("-ss", String(a.rekaman.dari), "-i", rekamanTema, "-frames:v", "1", "-q:v", "3", join(a.dir, "%05d.jpg"));
  else ff("-ss", String(a.rekaman.dari), "-t", String((a.akhir - a.t) * laju + .4), "-i", rekamanTema,
     "-vf", `setpts=PTS/${laju},fps=${FPS}`, "-q:v", "3", join(a.dir, "%05d.jpg"));
  a.frame = (await readdir(a.dir)).sort();
}
periksaTanpaTeks(K.tanpaTeks, K.adegan.filter(a => a.frame).map(a => ({ dir:a.dir, frame:a.frame, lama:a.akhir - a.t })));

/* 2. panggung */
const srv = await new Promise(ok => { const s = createServer(async (q, r) => {
  try { const p = join(AKAR, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!p.startsWith(AKAR)) throw 0;
    r.writeHead(200, { "content-type": { ".html":"text/html", ".js":"text/javascript", ".png":"image/png", ".jpg":"image/jpeg" }[extname(p)] || "application/octet-stream" });
    r.end(await readFile(p)); } catch { r.writeHead(404); r.end(); } }).listen(0, () => ok(s)); });
const asal = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();
const qrData = K.qr ? await qrHati(browser, AKAR, K.qr.tautan) : null;
if (qrData) await writeFile(join(KERJA, "qr.png"), Buffer.from(qrData.split(",")[1], "base64"));

const page = await browser.newPage({ viewport:{ width:1080, height:1920 }, deviceScaleFactor:1 });
await page.goto(asal + "/video/pov.html", { waitUntil:"networkidle" });
await page.evaluate(([k, q]) => window.siapkan(k, q), [K, qrData]);
const url = f => "/" + f.slice(AKAR.length + 1);
const gambar = t => {
  const a = [...K.adegan].reverse().find(a => t >= a.t && a.frame);
  const frame = a ? url(join(a.dir, a.frame[Math.min(Math.floor((t - a.t) * FPS + 1e-6), a.frame.length - 1)])) : null;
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
if (!K.musik.tema) await renderLagu(browser, K.musik.lagu, K.selesai, musik);
await browser.close(); srv.close();

/* 3. suara: "wus" tiap pergantian adegan, nada penutup, bunyi asli tema di adegan berlaju normal */
const kejadian = K.adegan.slice(1).map(a => ({ t:a.t, jenis:"geser" }));
for (const a of K.adegan) if (a.jeda) for (let j = 0; j < (a.jeda.hitung || 3); j++)
  kejadian.push({ t:a.t + .6 + j * (a.akhir - a.t - .6) / (a.jeda.hitung || 3), jenis:"ketuk" });
kejadian.push({ t:K.tutup + .15, jenis:"penutup" });
await writeFile(join(KERJA, "kejadian.json"), JSON.stringify(kejadian));
const bunyi = join(KERJA, "bunyi.wav");
execFileSync("python3", [join(AKAR, "video/bunyi.py"), join(KERJA, "kejadian.json"), bunyi, String(K.selesai)]);

const masuk = ["-i", bunyi], saring = [`[1]aresample=44100,pan=stereo|c0=c0|c1=c0[b]`], campur = ["[b]"];
if (!K.musik.tema){
  masuk.push("-i", musik); campur.push("[m]");
  saring.push(`[2]volume=${K.musik.volume ?? .3},afade=t=in:d=1,apad[m]`);
}
let n = masuk.length / 2 + 1;
for (const a of K.adegan){
  const laju = a.rekaman && (a.rekaman.laju || 1);
  if (!a.rekaman || a.rekaman.beku || !(a.bunyiTema ?? (laju <= 1.2 || K.musik.tema))) continue;
  const ikut = laju <= 1.2 || a.bunyiTema ? laju : 1;               // laju bunyi: ikut gambar, atau normal di adegan cepat (musik.tema)
  const pudar = K.musik.tema ? .25 : .12;
  const mulai = a.rekaman.dari - suaraTema.mulai, tunda = Math.max(0, -mulai) / ikut, lama = a.akhir - a.t - tunda;
  if (lama <= .2) continue;
  const ms = Math.round((a.t + tunda) * 1000);
  masuk.push("-i", join(AKAR, "rekaman", suaraTema.berkas));
  saring.push(`[${n}]atrim=${Math.max(0, mulai).toFixed(3)}:${(Math.max(0, mulai) + lama * ikut).toFixed(3)},asetpts=PTS-STARTPTS,` +
    `${ikut !== 1 ? `atempo=${ikut},` : ""}aresample=44100,afade=t=in:d=${K.musik.tema && n > 2 ? pudar : .05},afade=t=out:st=${(lama - pudar).toFixed(3)}:d=${pudar},volume=1.25,adelay=${ms}|${ms},apad[t${n}]`);
  campur.push(`[t${n}]`); n++;
}
saring.push(`${campur.join("")}amix=inputs=${campur.length}:normalize=0,afade=t=out:st=${(K.selesai - .6).toFixed(2)}:d=0.6,atrim=0:${K.selesai}[c]`);
const mentah = join(KERJA, "campur.wav");
ff("-f","lavfi","-i","anullsrc=d=0.1", ...masuk, "-filter_complex", saring.join(";"), "-map","[c]","-ar","44100", mentah);
/* naikkan rata ke -14 LUFS dengan pembatas puncak, lalu koreksi sekali lagi */
const kenyaring = f => +[...spawnSync("ffmpeg", ["-i", f, "-vn", "-af", "ebur128", "-f", "null", "-"], { encoding:"utf8" })
  .stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1];
const hasil = join(AKAR, "rekaman/video", K.id + ".mp4"), tmp = hasil.replace(".mp4", ".tmp.mp4");
let naik = -14 - kenyaring(mentah);
for (let i = 0; i < 2; i++){
  ff("-i", bisu, "-i", mentah, "-af", `volume=${naik.toFixed(2)}dB,lowpass=f=14000,aresample=176400,alimiter=limit=0.7:level=false:attack=2:release=60,aresample=44100`,
     "-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-shortest", tmp);
  naik += -14 - kenyaring(tmp);
}
await rename(tmp, hasil);
console.log(`✓ ${hasil} (${durasi(hasil).toFixed(1)} s, ${kenyaring(hasil)} LUFS)`);
