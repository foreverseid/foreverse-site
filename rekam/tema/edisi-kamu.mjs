/* Edisi Kamu (Wisuda) — robek segel plastik, buka sampul dari sudut, stabilo 3 sorotan,
   tarik lipatan poster tengah, surat dari redaksi, balasan. */
export const berkas = "edisi-kamu-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const kotak = async sel => page.locator(sel).first().boundingBox();

  a.bagian("segel");
  await jeda(1600);
  const s = await kotak("#sobek"), t = await kotak("#tarik");
  await a.seret(t.x + t.width/2, t.y + t.height/2, s.x + s.width - 4, t.y + t.height/2, { langkah:22 });
  await page.locator("#majalah.terbuka").waitFor({ timeout:5000 }); await jeda(900);

  a.bagian("sampul");
  await a.baca("#edisiM"); await a.baca(".judul-m"); await a.baca("#barisM");
  const c = await kotak("#sudutM");
  await a.seret(c.x + c.width*.75, c.y + c.height*.75, c.x - c.width*1.5, c.y + c.height*.5, { langkah:14 });
  await page.locator("#s1.aktif").waitFor({ timeout:6000 });

  a.bagian("sorotan");
  await jeda(900); await a.baca("#judulA"); await a.baca("#leadA");
  const n = await page.locator(".kutip").count();
  for (let i = 0; i < n; i++){
    const k = page.locator(`.kutip >> nth=${i}`); await k.scrollIntoViewIfNeeded();
    const b = await k.boundingBox();
    await a.seret(b.x + b.width*.2, b.y + b.height/2, b.x + b.width*.98, b.y + b.height/2, { langkah:16 });
    await jeda(500); await a.baca(`.kutip >> nth=${i} >> .isi-k`);
  }
  await a.lanjut();

  a.bagian("poster");
  await jeda(900);
  const l = await kotak("#lipatBawah");
  await a.seret(l.x + l.width/2, l.y + l.height*.3, l.x + l.width/2, l.y + l.height*2.2, { langkah:16 });
  await page.locator("#posterW.terbuka").waitFor({ timeout:5000 }); await jeda(1200);
  await a.baca(".nama-p"); await a.baca(".sub-p");
  await a.lanjut();

  a.bagian("redaksi");
  await page.locator("#ttdS.tampil").waitFor({ timeout:60000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
