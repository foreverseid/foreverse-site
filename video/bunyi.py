"""Bunyi untuk video gaya obrolan: ketik, kirim, pesan masuk, ketuk, tahan, geser, nada penutup.
Semuanya dibuat dari kode (bukan bunyi milik aplikasi mana pun), jadi bebas hak cipta.
Pakai: python3 video/bunyi.py kejadian.json keluar.wav <detik>
kejadian.json = [{"t": detik, "jenis": "ketik|kirim|masuk|ketuk|tahan|geser|penutup"}, …]"""
import sys, json, wave, numpy as np
SR = 44100
kejadian = json.load(open(sys.argv[1])); keluar = sys.argv[2]; dur = float(sys.argv[3])
x = np.zeros(int(SR * dur) + SR)
acak = np.random.default_rng(7)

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
    if j == "ketik":        # klik tombol: desis sangat pendek + badan rendah, tiap ketukan sedikit beda
        f = acak.uniform(170, 260); v = acak.uniform(1.3, 1.75)
        taruh(t, desis(.018, .20 * v, 260, 3)); taruh(t, nada(f, .045, .16 * v, 90, .001)); taruh(t, nada(f * 11, .012, .05 * v, 300, .001))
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
