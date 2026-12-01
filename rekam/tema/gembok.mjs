/* Gembok di Jembatan (Valentine) — pilih warna gembok, cari 3 gembok berinisial kita (ada pengecoh),
   pasang gembok di celah, putar & lempar kunci ke sungai, nyalakan lampion (foto), label gembok (surat). */
export const berkas = "gembok-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const pusat = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  a.bagian("pilih");
  await jeda(1500); await a.baca("#judulPilih");
  await a.ketuk("#lapak .gb >> nth=0", { tunggu:1400 });
  await a.lanjut();

  a.bagian("cari");
  await jeda(1200); await a.baca("#judulCari");
  await a.ketuk("#pagar .gb:not([data-kita]) >> nth=0", { tunggu:900 });
  for (let i = 0; i < 3; i++){
    await a.ketuk("#pagar .gb[data-kita]:not(.ketemu)", { tunggu:900 });
    await a.baca(`#janjiL li >> nth=${i}`);
  }
  await a.lanjut();

  a.bagian("pasang");
  await jeda(1200); await a.baca("#judulPasang");
  const g = await pusat("#tahap .gb-kita"), c = await pusat("#celah");
  await a.seret(g.x, g.y, c.x, c.y, { langkah:16 }); await jeda(800);
  await a.ketuk("#tahap .anak-kunci", { tunggu:1400 });
  const k = await pusat("#tahap .anak-kunci"); await a.seret(k.x, k.y, k.x, k.y + 140, { langkah:12 });
  await jeda(1200); await a.lanjut();

  if (await page.locator("#lampionG .lp").count()){
    a.bagian("lampion");
    await jeda(1000); await a.baca("#judulLampion");
    const n = await page.locator("#lampionG .lp").count();
    for (let i = 0; i < n; i++){ await a.ketuk(`#lampionG .lp >> nth=${i}`, { tunggu:800 }); await a.baca(`#lampionG .lp >> nth=${i} >> p`); }
    await a.lanjut();
  }

  a.bagian("surat");
  await jeda(1000); await a.baca("#judulLabel");
  await a.ketuk("#gbAkhir .label-g", { tunggu:900 });
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .kedua", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
