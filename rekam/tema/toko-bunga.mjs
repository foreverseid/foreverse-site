/* Toko Bunga Kecil (Valentine) — papan TUTUP digeser, petik 3 bunga sesuai pesanan (ada pengecoh),
   tarik pita, putar rak kartu pos (foto), ketuk kartu di buket (surat). */
export const berkas = "toko-bunga-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const pusat = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  a.bagian("pintu");
  await jeda(1500); await a.baca("#judulPintu");
  const p = await pusat("#papan"); await a.seret(p.x - 40, p.y, p.x + 110, p.y, { langkah:12 });
  await jeda(900); await a.lanjut();

  a.bagian("petik");
  await jeda(1200); await a.baca("#judulPetik"); await a.baca("#pesananH");
  await a.ketuk('#emberG .ember[data-j="lavender"]', { tunggu:900 });
  for (const [i, j] of ["mawar", "matahari", "tulip"].entries()){
    await a.ketuk(`#emberG .ember[data-j="${j}"]`, { tunggu:900 });
    await a.baca(`#pesananL li >> nth=${i} >> span`);
  }
  await a.lanjut();

  a.bagian("pita");
  await jeda(1000); await a.baca("#judulPita");
  const u = await pusat("#pitaUjung"); await a.seret(u.x, u.y - 10, u.x, u.y + 90, { langkah:10 });
  await jeda(800); await a.lanjut();

  if (await page.locator("#putaran .kpos").count()){
    a.bagian("kartu-pos");
    await jeda(1000); await a.baca("#judulRak");
    const n = await page.locator("#putaran .kpos").count();
    await a.baca("#putaran .kpos >> nth=0 >> p");
    for (let i = 1; i < n; i++){
      const r = await pusat("#rak"); await a.seret(r.x + 70, r.y, r.x - 70, r.y, { langkah:12 }); await jeda(800);
      await a.baca(`#putaran .kpos >> nth=${n - i} >> p`);
    }
    await a.lanjut();
  }

  a.bagian("surat");
  await jeda(1000); await a.baca("#judulKartu");
  await a.ketuk("#pick", { tunggu:900 });
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
