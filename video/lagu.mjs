/* Merender lagu dari video/lagu.js menjadi berkas suara.
   Pakai: node video/lagu.mjs <lagu> <detik> <keluar.wav|.mp3>   (juga dipakai obrolan.mjs) */
import { chromium } from "playwright";
import { readFile, writeFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export async function renderLagu(browser, nama, detik, keluar){
  const page = await browser.newPage();
  await page.addScriptTag({ path: new URL("lagu.js", import.meta.url).pathname });
  const b64 = await page.evaluate(async ([nama, detik]) => {
    if (!FvLagu.daftar[nama]) throw new Error("lagu tidak dikenal: " + nama);
    const sr = 44100, ctx = new OfflineAudioContext(2, Math.round(sr * detik), sr);
    FvLagu.buat(ctx, nama, ctx.destination).isi(detik);
    const b = await ctx.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), y = new Float32Array(L.length * 2);
    let puncak = 0; for (let i = 0; i < L.length; i++){ y[2 * i] = L[i]; y[2 * i + 1] = R[i]; puncak = Math.max(puncak, Math.abs(L[i]), Math.abs(R[i])); }
    if (!(puncak > .01)) throw new Error("lagu hening");
    for (let i = 0; i < y.length; i++) y[i] *= .8 / puncak;
    const u = new Uint8Array(y.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(s);
  }, [nama, detik]);
  await page.close();
  const mentah = keluar + ".f32";
  await writeFile(mentah, Buffer.from(b64, "base64"));
  execFileSync("ffmpeg", ["-y","-v","error","-f","f32le","-ar","44100","-ac","2","-i",mentah, "-af", (keluar.endsWith(".mp3") ? "loudnorm=I=-16:TP=-1.5:LRA=9," : "") + `afade=t=out:st=${Math.max(0, detik - 1.5)}:d=1.5`,
    ...(keluar.endsWith(".mp3") ? ["-ar","44100","-b:a","192k"] : []), keluar]);
  await rm(mentah);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const [nama, detik, keluar] = process.argv.slice(2);
  const browser = await chromium.launch();
  await renderLagu(browser, nama, +detik, keluar);
  await browser.close();
}
