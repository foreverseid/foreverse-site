/* Gambar kode QR berbentuk hati (kanvas 1080×1080, data URL PNG), dibuat oleh kode halaman selesai yang
   asli (selesai.html) dengan pustaka yang sama, supaya QR di video sama dengan yang diterima pembeli.
   Dipakai obrolan.mjs dan pov.mjs. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function qrHati(browser, akar, tautan){
  const halaman = await readFile(join(akar, "selesai.html"), "utf8");
  const dari = halaman.indexOf("function jalurHati("), sampai = halaman.indexOf("function cek(){");
  if (dari < 0 || sampai < 0) throw new Error("kode gambar QR di selesai.html tidak ditemukan");
  const alat = await browser.newPage();
  await alat.setContent('<canvas id="qrKanvas" width="1080" height="1080"></canvas>');
  await alat.addScriptTag({ path: join(akar, "qrcode.min.js") });
  const data = await alat.evaluate(({ kode, tautan }) => {
    const gambar = new Function("QR", "$", kode + "; return gambarQr;");
    const q = qrcode(0, "H"); q.addData(tautan); q.make();
    const n = q.getModuleCount(), pola = [...Array(n)].map((_, r) => [...Array(n)].map((_, c) => q.isDark(r, c)));
    gambar({ pola, n, bentuk:"hati" }, id => document.getElementById(id))();
    return document.getElementById("qrKanvas").toDataURL("image/png");
  }, { kode: halaman.slice(dari, sampai), tautan });
  await alat.close();
  return data;
}
