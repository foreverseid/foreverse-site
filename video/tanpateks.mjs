/* Penjaga frame terlarang: setiap frame potongan rekaman yang dipakai dibaca dengan OCR (tesseract)
   dan ditolak kalau memuat kata di "tanpaTeks" berkas konten (mis. ["TANGGAL", "DES 20"] untuk boarding
   pass bertanggal). OCR bisa luput pada teks miring atau terlipat, jadi lembar frame tetap diperiksa mata. */
import { execFileSync } from "node:child_process";
import { join } from "node:path";

export function periksaTanpaTeks(daftar, potongan){
  if (!daftar || !daftar.length) return 0;
  let n = 0;
  for (const p of potongan){
    for (const f of p.frame.slice(0, Math.ceil(p.lama * 30) + 1)){
      const teks = execFileSync("tesseract", [join(p.dir, f), "-", "--psm", "11"], { stdio:["ignore","pipe","ignore"] }).toString().toUpperCase();
      const kena = daftar.find(k => teks.includes(k.toUpperCase()));
      if (kena) throw new Error(`frame terlarang: "${kena}" terbaca di ${join(p.dir, f)}`);
      n++;
    }
  }
  console.log(`✓ OCR ${n} frame: tidak ada ${daftar.map(k => `"${k}"`).join(", ")}`);
  return n;
}
