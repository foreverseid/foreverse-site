/* Episode Kita (Surat Cinta) — tekan Tonton, tiga episode (geser linimasa ke tanda hati, tahan video,
   ketuk dua kali), episode final berupa naskah (surat), kredit, balasan. */
export const berkas = "episode-kita-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const kotak = async sel => page.locator(sel).first().boundingBox();

  a.bagian("beranda");
  await jeda(1500); await a.baca("#judulSerial"); await a.baca("#sinopsis");
  await a.ketuk("#tonton", { tunggu:900 });

  const n = await page.locator(".ep-b").count() - 1;
  for (let i = 0; i < n; i++){
    a.bagian("episode" + (i + 1));
    await page.locator("#pemutar.jeda").waitFor({ timeout:15000 }); await jeda(500);
    const gerak = await page.evaluate(() => ({ seret: document.querySelector("#linimasa").classList.contains("ajak"), tahan: document.querySelector("#pemutar").classList.contains("ajak-tahan") }));
    const p = await kotak("#pemutar");
    if (gerak.seret){
      const l = await kotak("#linimasa"), k = await kotak("#kenop"), t = await kotak("#tanda");
      await a.seret(k.x + k.width/2, l.y + l.height/2, t.x + t.width/2, l.y + l.height/2, { langkah:18 });
    } else if (gerak.tahan){
      await a.tahan("#pemutar", 2000, { tunggu:300 });
    } else {
      a.stat.aksi++; await page.mouse.click(p.x + p.width/2, p.y + p.height*.45); await jeda(180); await page.mouse.click(p.x + p.width/2, p.y + p.height*.45);
    }
    await page.locator("#pemutar.adegan-fav").waitFor({ timeout:5000 });
    await jeda(1200); await a.baca("#subtitle"); await a.jepret("adegan"); await a.baca("#ketEp");
    await page.locator("#berikutEp.tampil").waitFor({ timeout:20000 });
    await a.ketuk("#tblBerikut", { tunggu:700 });
  }

  a.bagian("final");
  await jeda(900);
  await a.ketuk("#bukaFinal", { tunggu:1400 });
  await jeda(2500); await a.jepret("naskah");
  await page.locator("#ttdS.tampil").waitFor({ timeout:60000 });
  await a.baca("#adeganN"); await a.baca("#arahN");
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("kredit");
  await page.locator("#s4.aktif").waitFor({ timeout:40000 });

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
