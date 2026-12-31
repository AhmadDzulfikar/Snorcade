# Merekam suara kalian sendiri

Seruan pemain di balapan ("Woohoo!", "Ouch!", dan seterusnya) sekarang dibuat komputer. Kalian bisa menggantinya dengan suara sendiri. Boleh sebagian dulu, sisanya tetap memakai suara komputer.

> **Ingat:** rekaman ini ikut terunggah saat deploy, dan bisa diunduh siapa pun yang tahu alamat situsnya. Kalau di-commit, ikut juga ke GitHub yang terbuka untuk umum.

## Caranya

1. Rekam di tempat yang sepi, mulut kira-kira sejengkal dari HP. Pendek saja, sekitar satu detik
2. Simpan sebagai `.wav`, `.flac`, `.ogg`, atau `.mp3`. Rekaman `.m4a` dari iPhone harus diubah dulu
3. Taruh di `audio-source/players/cowok/` atau `audio-source/players/cewek/`, dengan nama persis seperti di bawah
4. Jalankan `npm run bicara:build`. Bagian sunyi dipotong dan volumenya disamakan otomatis

Tidak perlu memotong atau mengatur volumenya sendiri.

## Nama filenya

Tiap baris punya tiga variasi: `-1`, `-2`, dan `-3`. Contoh kalimatnya boleh diganti apa saja, termasuk bahasa Indonesia.

| Nama file | Kapan bunyinya | Contoh |
|---|---|---|
| `boost-1.wav` | Dapat boost | Woohoo! / Wheee! / Let's go! |
| `loncat-1.wav` | Lepas dari ramp | Yeah! / Whoa! / Yippee! |
| `mantap-1.wav` | Mendarat mantap | Nice! / Perfect! / So smooth! |
| `kena-1.wav` | Kena serangan | Ouch! / Ow, ow! / Oh no! |
| `mengenai-1.wav` | Mengenai orang | tertawa kecil / Gotcha! |
| `nyalip-1.wav` | Menyalip | See ya! / Bye bye! / Coming through! |
| `disalip-1.wav` | Disalip | Hey! / Hey, wait! / No way! |
| `dikejar-1.wav` | Dikejar item | Uh oh! / Oh no, no, no! / Behind me! |
| `menang-1.wav` | Juara satu | Yes! I did it! |
| `kalah-1.wav` | Tidak naik podium | Aww... / Oh well. / Next time! |

Emote punya enam file, satu per emote: `emote-1` Hai, `emote-2` Sayang, `emote-3` Ngakak, `emote-4` Ngambek, `emote-5` Joget, `emote-6` Kejar aku.

## Kalau perintahnya bilang Kokoro belum ada

Kokoro adalah pembuat suara komputernya. Di laptop Syafiq sudah ada di folder `kokoro-tts` di dalam folder pengguna, di luar project ini. Di laptop lain:

```
python -m venv ~/kokoro-tts/venv
~/kokoro-tts/venv/Scripts/python -m pip install kokoro-onnx soundfile lameenc
```

Lalu unduh `kokoro-v1.0.onnx` dan `voices-v1.0.bin` dari [rilis kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) ke `~/kokoro-tts/model/`. Totalnya sekitar 340 MB. Folder itu boleh dihapus kapan saja, permainannya tidak membutuhkannya.
