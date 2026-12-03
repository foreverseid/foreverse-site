/* Rekap Umurmu (Ulang Tahun) — tahan tombol putar, usap angka umur, buka 3 hal teratas (3→1),
   geser foto satu per satu, gosok kartu pendengar teratas, pesan bergaya lirik, kartu rekap + ucapan. */
export const berkas = "rekap-umurmu-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const kotak = async sel => page.locator(sel).first().boundingBox();

  a.bagian("putar");
  await jeda(1500); await a.baca("#s0 .raksasa"); await a.baca("#subIntro");
  await a.tahan("#putar", 1700, { tunggu:1600 });

  a.bagian("angka");
  await jeda(900); await a.baca("#angkaAtas");
  const g = await kotak("#gulung"); await a.seret(g.x + g.width/2, g.y + g.height*.7, g.x + g.width/2, g.y - g.height*.2, { langkah:12 });
  await jeda(2900); await a.baca("#angkaBawah");
  for (let i = 0; i < 3; i++){ await page.locator(`#stat li >> nth=${i}`).and(page.locator(".tampil")).waitFor({ timeout:8000 }); await a.baca(`#stat li >> nth=${i}`); }
  await a.lanjut();

  a.bagian("teratas");
  await jeda(900); await a.baca("#s2 .judul-r");
  const n = await page.locator("#lagu .tutupan").count();
  for (let i = n - 1; i >= 0; i--){ await page.locator(`#lagu .tutupan >> nth=${i}`).and(page.locator(".ajak")).waitFor({ timeout:8000 }); await a.ketuk(`#lagu .tutupan >> nth=${i}`, { tunggu:600 }); await a.baca(`#lagu .tutupan >> nth=${i} >> .asli`); }
  await a.lanjut();

  a.bagian("foto");
  await jeda(900); await a.baca("#judulFoto");
  const nf = await page.locator("#tumpuk .foto-r").count();
  for (let i = 0; i < nf; i++){
    if (await page.locator("#ketFoto").innerText()) await a.baca("#ketFoto");
    const k = await kotak(`#tumpuk .foto-r >> nth=${i}`);
    await a.seret(k.x + k.width*.5, k.y + k.height*.5, k.x + k.width*.5 + (i % 2 ? -1 : 1) * k.width * .8, k.y + k.height*.45, { langkah:14 });
    await jeda(700);
  }
  await a.baca("#ketFoto"); await a.lanjut();

  a.bagian("gosok");
  await jeda(900); await a.baca("#s4 .judul-r");
  const c = await kotak("#kanvasG"); a.stat.aksi++;
  await page.mouse.move(c.x + 10, c.y + 10); await page.mouse.down();
  for (let r = 0; r < 7; r++){ const y = c.y + c.height * (r + .5) / 7; await page.mouse.move(c.x + (r % 2 ? 8 : c.width - 8), y, { steps:10 }); await page.mouse.move(c.x + (r % 2 ? c.width - 8 : 8), y + c.height/14, { steps:10 }); }
  await page.mouse.up();
  await page.locator("#gosok.terbuka").waitFor({ timeout:8000 }); await jeda(800); await a.baca("#namaTop");
  await a.lanjut();

  a.bagian("pesan");
  await page.locator("#ttdS.tampil").waitFor({ timeout:60000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("rekap");
  await jeda(1000); await a.baca("#ringkas .grid-r");
  await a.ketuk("#ringkas .putar-k", { tunggu:4600 });
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
