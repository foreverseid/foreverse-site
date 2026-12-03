/* Buku Kita (Anniversary) — lepas karet, balik sampul, tempel foto dari meja ke pojok foto,
   tarik 3 catatan dari saku, tempel 2 foto lagi, buka amplop (surat), gambar halaman terakhir, pilih balasan. */
export const berkas = "buku-kita-demo.html";

export async function main(a){
  const { page, jeda } = a;
  const kotak = async sel => page.locator(sel).first().boundingBox();
  const pusat = async sel => { const b = await kotak(sel); return { x:b.x + b.width/2, y:b.y + b.height/2 }; };
  const halaman = ".lembar:not(.dibalik)";
  async function balik(){
    const s = await kotak(`${halaman} .sudut.tampil`), bk = await kotak("#buku");
    await a.seret(s.x + s.width - 10, s.y + s.height - 10, bk.x - bk.width * .2, s.y + s.height/2, { langkah:20 });
    await jeda(1400);
  }
  async function tempelFoto(){
    for (let i = 0; i < 2; i++){
      const f = await pusat("#meja .lepas-f");
      const bentuk = await page.locator("#meja .lepas-f").first().getAttribute("class");
      const s = await pusat(`${halaman} .slot-f.${bentuk.includes(" R") ? "R" : "T"}:not(.isi)`);
      await a.seret(f.x, f.y, s.x, s.y, { langkah:18 }); await jeda(900);
    }
    await jeda(800);
    for (let i = 0; i < 2; i++) await a.baca(`${halaman} .muka .ket-f >> nth=${i}`);
  }

  a.bagian("sampul");
  await jeda(1800);
  await a.ketuk(".karet", { tunggu:1000 });
  await balik();

  a.bagian("bab1");
  await a.baca(`${halaman} .muka .besar-h`); await a.baca(`${halaman} .muka .tanggal-h`);
  await tempelFoto();
  await page.locator(`${halaman} .sudut.tampil`).waitFor({ timeout:15000 });
  await balik();

  a.bagian("catatan");
  await a.baca(`${halaman} .muka .besar-h`);
  for (let i = 0; i < 3; i++){
    const c = await pusat(".ctt:not(.keluar)"); await a.seret(c.x, c.y, c.x, c.y - 170, { langkah:12 }); await jeda(900);
    await a.baca(`.daftar-k li >> nth=${i}`);
  }
  await page.locator(`${halaman} .sudut.tampil`).waitFor({ timeout:15000 });
  await balik();

  if (await page.locator("#meja .lepas-f").count()){
    a.bagian("bab3");
    await a.baca(`${halaman} .muka .besar-h`);
    await tempelFoto();
    await page.locator(`${halaman} .sudut.tampil`).waitFor({ timeout:15000 });
    await balik();
  }

  a.bagian("surat");
  await a.ketuk(".amplop .tutup", { tunggu:900 });
  const k = await pusat(".amplop .kertas"); await a.seret(k.x, k.y, k.x, k.y - 200, { langkah:14 });
  await page.locator("#ttdS.tampil").waitFor({ timeout:40000 });
  for (let i = 0; i < await page.locator("#isiS p").count(); i++) await a.baca(`#isiS p >> nth=${i}`);
  await a.lanjut();
  await page.locator(`${halaman} .sudut.tampil`).waitFor({ timeout:15000 });
  await balik();

  a.bagian("gambar");
  const kv = await kotak(".kanvas-w canvas"); const cx = kv.x + kv.width/2, cy = kv.y + kv.height/2, r = kv.width * .28;
  a.stat.aksi++; await page.mouse.move(cx + r, cy); await page.mouse.down();
  for (let i = 1; i <= 48; i++){ const t = i / 48 * Math.PI * 2.1; await page.mouse.move(cx + Math.cos(t) * r, cy + Math.sin(t) * r * .8); await jeda(16); }
  await page.mouse.up(); await jeda(1600);
  await a.lanjut();

  a.bagian("penutup");
  await jeda(1500); await a.baca("#judulAkhir"); await a.baca("#pilihan");
  await a.ketuk("#pilihan .utama", { tunggu:1400 });
  await page.locator("#akhir.tampil").waitFor({ timeout:8000 });
}
