/* Kalender Meja Kita (Anniversary) — sampul ditarik ke atas, lingkari tanggal jadian + tebak jumlah hari,
   stiker hati ke 3 catatan, lembar foto ditarik ke atas, amplop di halaman terakhir (surat). */
export const berkas = "kalender-kita-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const pusat = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  a.bagian("sampul");
  await jeda(1500); await a.baca("#judulSampul"); await a.baca("#subSampul");
  const s = await pusat("#sampul"); await a.seret(s.x, s.y, s.x, s.y - 140, { langkah:12 });
  await jeda(600); await a.lanjut();

  a.bagian("tanggal");
  await jeda(1200); await a.baca("#judulTgl");
  await a.ketuk("#hari .tgl[data-benar]", { tunggu:1200 });
  await a.baca("#catatTgl");
  if (await page.locator("#kuis.tampil").count() || await page.locator("#opsi button").count()){
    await page.locator("#kuis.tampil").waitFor({ timeout:5000 });
    a.tanda("kuis");                               // pertanyaan + tiga pilihan terlihat (jeda tebak gaya D)
    await a.baca("#tanyaKuis");
    a.tanda("kuis-jawab");                         // jawaban benar diketuk, angka hari mulai menghitung
    await a.ketuk("#opsi button[data-benar]", { tunggu:1600 });
    await a.baca("#catatTgl");
  }
  await a.lanjut();

  if (await page.locator("#catatL li").count()){
    a.bagian("stiker");
    await jeda(1200); await a.baca("#judulStk");
    const n = await page.locator("#catatL li").count();
    for (let i = 0; i < n; i++){
      const k = await pusat("#stikerL .stk:not(.dipakai)"), t = await pusat(`#catatL li >> nth=${i} >> .slot`);
      await a.seret(k.x, k.y, t.x, t.y, { langkah:16 }); await jeda(700);
      await a.baca(`#catatL li >> nth=${i} >> .tx`);
    }
    await a.lanjut();
  }

  if (await page.locator("#tumpukH .hal").count()){
    a.bagian("foto");
    await jeda(1000); await a.baca("#judulFoto");
    const n = await page.locator("#tumpukH .hal").count();
    for (let i = 0; i < n; i++){
      const sel = `#tumpukH .hal:not(.balik) >> nth=-1`;
      await a.baca(`${sel} >> .ket`);
      const h = await pusat(sel); await a.seret(h.x, h.y, h.x, h.y - 130, { langkah:12 }); await jeda(700);
    }
    await a.lanjut();
  }

  a.bagian("surat");
  await jeda(1000); await a.baca("#judulAmp");
  a.tanda("amplop");
  await a.ketuk("#amp", { tunggu:1200 });
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#mini"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
