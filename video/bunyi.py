"""Bunyi untuk video gaya obrolan: ketik, kirim, pesan masuk, ketuk, tahan, geser, nada penutup.
Ketikan memakai bunyi tombol asli Android open source (video/bunyi-hp, Apache 2.0);
sisanya dibuat dari kode. Tidak ada bunyi milik aplikasi chat mana pun.
Pakai: python3 video/bunyi.py kejadian.json keluar.wav <detik>
kejadian.json = [{"t": detik, "jenis": "ketik|spasi|hapus|kirim|masuk|ketuk|tahan|geser|penutup"}, …]"""
import sys, json, wave, subprocess, os, numpy as np
SR = 44100
kejadian = json.load(open(sys.argv[1])); keluar = sys.argv[2]; dur = float(sys.argv[3])
x = np.zeros(int(SR * dur) + SR)
acak = np.random.default_rng(7)

def rekaman(nama, saring="highpass=f=2500,highpass=f=2500"):
    """Bunyi tombol dibuat tipis ("trek", bukan "druk"): frekuensi rendah dibuang dengan high-pass dua tahap,
    ekornya dipotong jadi 40 ms dengan fade out cepat."""
    berkas = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bunyi-hp", nama + ".ogg")
    mentah = subprocess.run(["ffmpeg", "-v", "error", "-i", berkas, "-ac", "1", "-ar", str(SR),
                             "-af", saring, "-f", "f32le", "-"], check=True, capture_output=True).stdout
    y = np.frombuffer(mentah, "<f4").astype(float)
    y = y[np.argmax(np.abs(y) > .05 * np.max(np.abs(y))):][:int(SR * .04)]      # mulai dari klik, total 40 ms
    turun = int(SR * .025); y[-turun:] *= np.cos(np.linspace(0, np.pi / 2, turun)) ** 2
    return y / np.max(np.abs(y))
TOMBOL = {"ketik": rekaman("KeypressStandard"), "hapus": rekaman("KeypressDelete"),
          "spasi": rekaman("KeypressSpacebar", "highpass=f=2500,highpass=f=2500,highpass=f=3000")}   # spasi aslinya lebih berat

def waktu(d): return np.arange(int(SR * d)) / SR
def nada(f, d, vol, luruh, naik=.004):
    t = waktu(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * luruh) * np.minimum(1, t / naik) * vol
def desis(d, vol, luruh, halus=1):
    t = waktu(d); y = acak.standard_normal(len(t))
    if halus > 1: y = np.convolve(y, np.ones(halus) / halus, "same")
    return y * np.exp(-t * luruh) * vol
def geseran(f0, f1, d, vol):
    t = waktu(d); fase = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR
    return np.sin(fase) * np.sin(np.pi * t / d) ** 2 * vol
def taruh(t0, y):
    i = int(t0 * SR); e = min(len(x), i + len(y))
    if e > i: x[i:e] += y[:e - i]

for k in kejadian:
    t, j = k["t"], k["jenis"]
    if j in TOMBOL:         # tiap ketukan sedikit beda keras dan tinggi nadanya, seperti jempol sungguhan
        y = TOMBOL[j]; laju = acak.uniform(.96, 1.045)
        y = np.interp(np.arange(0, len(y) - 1, laju), np.arange(len(y)), y)
        taruh(t, y * .09 * acak.uniform(.75, 1.05))
    elif j == "kirim":
        taruh(t, geseran(420, 1150, .13, .24))
    elif j == "masuk":
        taruh(t, nada(784, .35, .20, 11)); taruh(t + .09, nada(1175, .45, .17, 9))
    elif j == "ketuk":
        taruh(t, desis(.02, .14, 220, 5)); taruh(t, nada(320, .07, .18, 60, .002))
    elif j == "tahan":      # dengung naik selama jari menahan, diakhiri klik "terdeteksi"
        d = k["lama"]; tt = waktu(d); fase = 2 * np.pi * np.cumsum(np.linspace(150, 330, len(tt))) / SR
        taruh(t, np.sin(fase) * np.linspace(.02, .15, len(tt)) * np.minimum(1, (d - tt) / .05))
        taruh(t + d, nada(1320, .16, .20, 22)); taruh(t + d, nada(1976, .12, .08, 30))
    elif j == "geser":      # layar berganti
        t_ = waktu(.3); y = desis(.3, .20, 0, 24) * np.sin(np.pi * t_ / .3) ** 2; taruh(t, y)
    elif j == "penutup":    # tiga nada kotak musik
        for n, f in enumerate([523.25, 659.25, 783.99]):
            taruh(t + n * .14, nada(f, 1.6, .17, 3)); taruh(t + n * .14, nada(f * 2, 1.0, .05, 4.5))

x = x[:int(SR * dur)]
puncak = np.max(np.abs(x))
if puncak > .95: x *= .95 / puncak
w = wave.open(keluar, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((x * 32767).astype("<i2").tobytes()); w.close()
