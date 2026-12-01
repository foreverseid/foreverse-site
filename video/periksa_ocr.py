"""Periksa video jadi dengan OCR: tiap 0,25 detik satu frame dibaca tesseract, lalu dicari teks yang
dilarang standar (tanggal, harga, "AI"). Pakai: python3 video/periksa_ocr.py rekaman/video/<id>.mp4
Keluar dengan kode 1 kalau ada temuan. OCR bisa luput pada teks miring/terlipat: tetap lihat lembar frame."""
import re, subprocess, sys, tempfile, os

BULAN = r"(JAN|FEB|MAR|APR|MEI|JUN|JUL|AGU|AGS|SEP|OKT|NOV|DES)[A-Z]*"
LARANG = [
    ("tanggal", re.compile(r"\bTANGGAL\b|\b\d{1,2}\s+" + BULAN + r"\s+20\d\d\b|\b" + BULAN + r"\s+20\d\d\b")),
    ("harga",   re.compile(r"\bRP\s?\d|\b\d{1,3}\.000\b")),
    ("AI",      re.compile(r"\bAI\b")),
]
video = sys.argv[1]
lama = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]))
temuan, n = [], 0
with tempfile.TemporaryDirectory() as d:
    subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", "fps=4", os.path.join(d, "%05d.png")], check=True)
    for f in sorted(os.listdir(d)):
        t = (int(f[:5]) - 1) / 4
        teks = subprocess.run(["tesseract", os.path.join(d, f), "-", "--psm", "11"], capture_output=True, text=True).stdout.upper()
        n += 1
        for nama, pola in LARANG:
            m = pola.search(teks)
            if m: temuan.append(f"{t:6.2f} s  {nama}: {m.group(0)!r}")
print(f"OCR {n} frame (tiap 0,25 s, {lama:.1f} s)")
print("\n".join(temuan) if temuan else "tidak ada tanggal, harga, atau AI terbaca")
sys.exit(1 if temuan else 0)
