/* Balon Huruf (Birthday) — pompa balon angka, eja nama dengan balon huruf,
   tusuk 3 balon (kartu harapan), pecahkan balon bening (foto), tarik tali balon hati (surat). */
export const berkas = "balon-huruf-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const pusat = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  a.bagian("pompa");
  await jeda(1500); await a.baca("#judulPompa");
  for (let i = 0; i < 12 && !(await page.locator("#sapa.tampil").count()); i++){
    const g = await pusat("#gagang .pg"); await a.seret(g.x, g.y, g.x, g.y + 90, { langkah:8 }); await jeda(450);
  }
  await a.baca("#sapa"); await a.lanjut();

  a.bagian("eja");
  await jeda(1200); await a.baca("#judulEja");
  for (let i = 0; i < 10; i++){
    const h = await page.locator("#spanduk").getAttribute("data-berikut");
    if (!h) break;
    await a.ketuk(`#ruang .hb[data-h="${h}"]:not(.ambil)`, { tunggu:650 });
  }
  await jeda(1200); await a.lanjut();

  a.bagian("tusuk");
  await jeda(1200); await a.baca("#judulTusuk");
  for (let i = 0; i < 3; i++){
    const j = await pusat("#jarum"), b = await pusat(`#tiga .bb:not(.letus)`);
    await a.seret(j.x, j.y, b.x, b.y + 20, { langkah:16 }); await jeda(900);
    if (!(await page.locator(`#pitaL li >> nth=${i}`).evaluate(e => e.classList.contains("kosong")))) await a.baca(`#pitaL li >> nth=${i}`);
  }
  await a.lanjut();

  a.bagian("foto");
  await jeda(1000); await a.baca("#judulFoto");
  const n = await page.locator("#gelG .gel").count();
  for (let i = 0; i < n; i++){ await a.ketuk(`#gelG .gel >> nth=${i}`, { tunggu:700 }); await a.baca(`#gelG .gel >> nth=${i} >> p`); }
  await a.lanjut();

  a.bagian("surat");
  await jeda(1000); await a.baca("#judulHati");
  const u = await pusat("#ujung"); await a.seret(u.x, u.y, u.x, u.y + 130, { langkah:14 });
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < 3; i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .kedua", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
