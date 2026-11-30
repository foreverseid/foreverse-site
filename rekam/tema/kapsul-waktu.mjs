/* Kapsul Waktu (Birthday) — detektor logam (3 catatan + kapsul), gosok ukiran kapsul,
   tarik tutup, bagikan foto cetak ke meja, putar tali amplop (surat). */
export const berkas = "kapsul-waktu-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const pusat = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  a.bagian("detektor");
  await jeda(1500); await a.baca("#judulGali");
  let catatan = 0;
  for (let i = 0; i < 4; i++){
    const d = await pusat("#detektor"), t = await pusat("#tanah .titik.aktif:not(.digali)");
    await a.seret(d.x, d.y, t.x, t.y, { langkah:30 }); await jeda(900);
    await a.ketuk("#tanah .titik.tampak", { tunggu:900 });
    if (catatan < 3 && await page.locator("#catatanL li:not(.kosong)").count() > catatan){ await a.baca(`#catatanL li >> nth=${catatan}`); catatan++; }
  }
  await a.lanjut();

  a.bagian("kapsul");
  await jeda(1200); await a.baca("#judulKapsul");
  for (let i = 0; i < 4 && !(await page.locator("#tutupK.ajak").count()); i++){ await a.gosok("#kotor", { baris:7 }); await jeda(1800); }
  await a.baca("#sapaK");
  const tp = await pusat("#tutupK"); await a.seret(tp.x, tp.y, tp.x, tp.y - 90, { langkah:10 });
  await jeda(800); await a.lanjut();

  a.bagian("foto");
  await jeda(1000); await a.baca("#judulFoto");
  const n = await page.locator("#tumpukF .cetak").count();
  for (let i = 0; i < n; i++){
    const c = await pusat("#tumpukF .cetak:last-child"), s = await pusat(`#meja .slot-f >> nth=${i}`);
    await a.seret(c.x, c.y, s.x, s.y, { langkah:16 }); await jeda(700);
    await a.baca(`#meja .slot-f >> nth=${i} >> .ket`);
  }
  await a.lanjut();

  a.bagian("surat");
  await jeda(1000); await a.baca("#judulSurat");
  const p = await pusat("#putar"), r = 46;
  a.stat.aksi++;
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  for (let k = 0; k <= 2.2 * 36; k++){ const s = k / 36 * Math.PI * 2; await page.mouse.move(p.x + Math.cos(s) * r, p.y + Math.sin(s) * r); await jeda(16); }
  await page.mouse.up();
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < 3; i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
