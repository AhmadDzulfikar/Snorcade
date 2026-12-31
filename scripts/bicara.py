"""Dipanggil oleh scripts/bicara-build.ts dari venv Kokoro. Masukan: JSON daftar pembicara. Keluaran: satu MP3 per pembicara dan letak tiap kalimatnya."""
import hashlib
import json
import os
import sys

import lameenc
import numpy as np
import soundfile as sf

masuk, keluar, folder = sys.argv[1:4]
daftar = json.load(open(masuk, encoding="utf-8"))
SR = 24000
JEDA = int(0.16 * SR)
os.makedirs(os.path.join(folder, "mentah"), exist_ok=True)
os.makedirs(keluar, exist_ok=True)
kokoro = None


def ucap(p, teks):
    """Suara mentah disimpan, jadi yang teksnya tidak berubah tidak dibuat ulang."""
    global kokoro
    kunci = hashlib.sha1(json.dumps([p["suara"], p["laju"], p["nada"], teks]).encode()).hexdigest()[:20]
    f = os.path.join(folder, "mentah", kunci + ".wav")
    if not os.path.exists(f):
        if kokoro is None:
            from kokoro_onnx import Kokoro
            kokoro = Kokoro(os.path.join(folder, "model", "kokoro-v1.0.onnx"), os.path.join(folder, "model", "voices-v1.0.bin"))
        x, sr = kokoro.create(teks, voice=p["suara"], speed=max(0.5, min(2.0, p["laju"] / p["nada"])), lang="en-gb" if p["suara"][0] == "b" else "en-us")
        assert sr == SR
        sf.write(f, x, SR)
    x, _ = sf.read(f, dtype="float32")
    # Nada dinaikkan atau diturunkan dengan mempercepat gelombangnya. Lajunya sudah diimbangi di atas.
    n = int(len(x) / p["nada"])
    return np.interp(np.arange(n) * p["nada"], np.arange(len(x)), x).astype(np.float32)


def rekaman(f):
    x, sr = sf.read(f, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    return np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x).astype(np.float32)


def rapikan(x):
    """Potong bagian sunyi di ujung, samakan kerasnya, dan haluskan tepinya."""
    ambang = np.abs(x).max() * 0.025
    ada = np.nonzero(np.abs(x) > ambang)[0]
    x = x[max(0, ada[0] - 200): min(len(x), ada[-1] + 900)]
    x = x - x.mean()
    w = int(0.1 * SR)
    rms = np.sqrt(np.convolve(x * x, np.ones(w) / w, mode="same").max())
    x = x * min(0.16 / max(rms, 1e-6), 0.89 / max(np.abs(x).max(), 1e-6))
    m = min(len(x) // 3, 120)
    x[:m] *= np.linspace(0, 1, m)
    x[-m * 3:] *= np.linspace(1, 0, m * 3)
    return x


hasil = {}
for p in daftar:
    isi, letak, di = [np.zeros(JEDA, np.float32)], [], JEDA
    for k in p["kalimat"]:
        x = rapikan(rekaman(k["rekaman"]) if k.get("rekaman") else ucap(p, k["teks"]))
        letak.append([round(di / SR, 3), round(len(x) / SR, 3)])
        isi += [x, np.zeros(JEDA, np.float32)]
        di += len(x) + JEDA
    pcm = (np.concatenate(isi) * 32767).astype(np.int16)
    e = lameenc.Encoder()
    e.set_bit_rate(48)
    e.set_in_sample_rate(SR)
    e.set_channels(1)
    e.set_quality(2)
    data = bytes(e.encode(pcm.tobytes())) + bytes(e.flush())
    open(os.path.join(keluar, p["id"] + ".mp3"), "wb").write(data)
    hasil[p["id"]] = letak
    print(p["id"], len(letak), "kalimat", round(len(pcm) / SR, 1), "detik", round(len(data) / 1024), "KB", file=sys.stderr)
json.dump(hasil, sys.stdout)
