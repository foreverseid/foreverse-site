/* Potongan rekaman di video konten dipatok ke sebuah momen rekaman, bukan ke detik mutlak:
   waktu adegan bergeser tiap kali tema direkam ulang, jadi detik mutlak bisa memunculkan frame
   terlarang (mis. boarding pass bertanggal di K05). Momen = tanda (a.tanda di skrip rekam) atau
   awal bagian (a.bagian). Di berkas konten: { "patok": "<nama>", "dari": <detik sesudah momen itu, boleh negatif> }. */
export function patok(data, x, apa){
  if (!x.patok) throw new Error(`${apa} tanpa "patok": potongan harus dipatok ke tanda atau bagian rekaman, bukan detik mutlak (dari ${x.dari})`);
  const m = (data.tanda || []).find(t => t.nama === x.patok) || (data.bagian || []).find(b => b.nama === x.patok);
  if (!m) throw new Error(`patok "${x.patok}" tidak ada di rekaman; tanda: ${(data.tanda || []).map(t => t.nama).join(", ")}; bagian: ${data.bagian.map(b => b.nama).join(", ")}`);
  return Math.max(0, +((m.t ?? m.mulai) + (x.dari || 0)).toFixed(3));
}
