/* Komputer Lama (Nyatakan Perasaan) — nyalakan, ketik sandi, lihat Foto Kita, seret 3 draf keluar
   dari Tempat Sampah, buka berkas tersembunyi (surat), peringatan, kotak dialog jawaban. */
export const berkas = "komputer-lama-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const kotak = async sel => page.locator(sel).first().boundingBox();

  a.bagian("nyala");
  await jeda(1500);
  await a.ketuk("#daya", { tunggu:1200 });
  await page.locator("#muatBoot.jalan").waitFor({ timeout:15000 }); await a.baca("#teksBoot");
  await page.locator("#s1.aktif").waitFor({ timeout:10000 });

  a.bagian("masuk");
  await jeda(900); await a.baca("#clue");
  while (await page.locator("#tMasuk").isDisabled()){ await a.ketuk("#papan .kunci >> nth=" + Math.floor(Math.random() * 26), { tunggu:260 }); }
  await a.ketuk("#tMasuk", { tunggu:900 });

  a.bagian("foto");
  await page.locator("#s2.aktif").waitFor({ timeout:8000 }); await jeda(900);
  await a.ketuk(".ikon:has-text('Foto Kita')", { tunggu:900 });
  const nf = await page.locator(".j-foto .strip .mini").count();
  for (let i = 0; i < nf; i++){ await a.baca(".j-foto .ket-f"); if (i < nf - 1) await a.ketuk(".j-foto .nav-f .utama", { tunggu:700 }); }
  await a.ketuk(".j-foto .tbl-j", { tunggu:900 });

  a.bagian("sampah");
  await a.ketuk(".ikon:has-text('Tempat Sampah')", { tunggu:900 });
  const nd = await page.locator(".j-sampah .berkas").count();
  for (let i = 0; i < nd; i++){
    const r = await kotak(".j-sampah .berkas"), w = await kotak(".j-sampah");
    await a.seret(r.x + 40, r.y + r.height/2, r.x + 40, w.y + w.height + 60, { langkah:16 });
    await page.locator(".j-draf").waitFor({ timeout:5000 }); await jeda(600); await a.baca(".j-draf .teks-c");
    await a.ketuk(".j-draf .tombol-os", { tunggu:800 });
  }

  a.bagian("surat");
  await page.locator(".dialog .tombol-os").waitFor({ timeout:8000 }); await a.baca(".dialog .baris-d p");
  await a.ketuk(".dialog .tombol-os", { tunggu:900 });
  const sel = ".j-surat .kertas-c p";
  await page.locator(".j-surat .ttd.tampil").waitFor({ timeout:60000 });
  for (let i = 0; i < await page.locator(sel).count(); i++) await a.baca(`${sel} >> nth=${i}`);
  await a.lanjut();
  await page.locator(".dialog .tombol-os").waitFor({ timeout:8000 }); await a.baca(".dialog .baris-d p");
  await a.ketuk(".dialog .tombol-os", { tunggu:900 });

  a.bagian("jawaban");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
