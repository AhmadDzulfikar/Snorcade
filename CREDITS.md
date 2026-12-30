# Credits

- Font **Lilita One** dan **Nunito**: SIL Open Font License. Teks lisensi ada di `client/fonts/`.
- Font **Caveat** (tulisan tangan di frame photobooth): SIL Open Font License, teksnya di `client/fonts/LICENSE-caveat.txt`.
- **Phaser** dan **Three.js**: MIT.
- **MediaPipe Tasks Vision** 1.5.0 dan modelnya (selfie multiclass, selfie segmenter, BlazeFace, gesture recognizer, face landmarker) dari Google: Apache License 2.0. Filenya disimpan di `public/foto/m1/`.
- Semua gambar dibuat sendiri di project ini.
- Suara mesin, nitro, gacha, notifikasi, musik, dan UI dibuat sendiri dari rumus di `client/audio/resep/`. Semua lagunya buatan sendiri.

## Rekaman

Semua rekaman berasal dari Freesound dengan lisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), jadi bebas dipakai tanpa syarat. Lisensinya dicek di halaman aslinya pada 28 Desember 2026. File asli ada di `audio-source/`, hasil olahannya di `public/audio/`. Tabel ini dibuat oleh `npm run audio:build`.

<!-- rekaman -->
| File | Rekaman asli | Pembuat | Lisensi |
|---|---|---|---|
| `penonton.sorak-0.wav` | [BerlinGameScene.com Crowd Cheer 1](https://freesound.org/s/267249/) | BerlinGameScene | CC0 1.0 |
| `penonton.sorak-1.wav` | [Group_Yay_Cheer.wav](https://freesound.org/s/393402/) | Stevedrums | CC0 1.0 |
| `penonton.sorak-2.wav` | [yay.wav](https://freesound.org/s/353923/) | dr_skitz | CC0 1.0 |
| `penonton.ramai-0.wav` | [Crowd.Yay.Applause.25ppl.Long.wav](https://freesound.org/s/139973/) | jessepash | CC0 1.0 |
| `cebur-0.wav` | [Big Water Splash](https://freesound.org/s/442773/) | qubodup | CC0 1.0 |
| `makhluk.camar-0.wav` | [Gaivota.wav](https://freesound.org/s/392027/) | rafaelpicoli | CC0 1.0 |
| `mulai.ombak-0.wav` | [QUERRE_Meline_2020_2021_OceanSide.mp3](https://freesound.org/s/542183/) | mlnqr | CC0 1.0 |
<!-- /rekaman -->

## Foto

Semua foto di bawah ini berlisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Lisensinya dibaca dari halaman sumbernya pada 29 Desember 2026.

### Latar photobooth (`public/foto/latar/`)

| File | Foto asli | Lisensi |
|---|---|---|
| `pustaka.jpg` | [Abbotsford House Study Room](https://commons.wikimedia.org/wiki/File:Abbotsford_House_Study_Room.jpg), Wikimedia Commons | CC0 1.0 |
| `kafe.jpg` | [Mawson Cafe, Meadows](https://commons.wikimedia.org/wiki/File:Mawson_Cafe,_Meadows_20250128-104348.jpg), Wikimedia Commons | CC0 1.0 |
| `stasiun.jpg` | [廃止後の山部駅駅舎 (bangunan bekas Stasiun Yamabe)](https://commons.wikimedia.org/wiki/File:%E5%BB%83%E6%AD%A2%E5%BE%8C%E3%81%AE%E5%B1%B1%E9%83%A8%E9%A7%85%E8%88%8E.jpg), Wikimedia Commons | CC0 1.0 |
| `taman.jpg` | [Harburg, park, young trees on lawn](https://commons.wikimedia.org/wiki/File:Harburg,_park,_young_trees_on_lawn.jpg), Wikimedia Commons | CC0 1.0 |
| `atap.jpg` | [Toronto skyline, at night](https://commons.wikimedia.org/wiki/File:Toronto_skyline,_at_night,_2023_05_30_(52939252504).jpg), Wikimedia Commons | CC0 1.0 |
| `tirai.jpg` | Dirender sendiri dari rumus, bukan foto | Milik project |

Semuanya dipotong ke 16:9 dan diperkecil ke 2560 x 1440. File `-kecil.jpg` adalah versi kecilnya untuk rak.

### Contoh kamera untuk tes (`tests/bahan/`), tidak ikut ter-deploy

| File | Foto asli | Lisensi |
|---|---|---|
| `kamera-satu.mjpeg` | [Woman Business](https://stocksnap.io/photo/woman-business-WL2CO0KNZD), StockSnap | CC0 1.0 |
| `kamera-dua.mjpeg` | [Friends Hiking](https://stocksnap.io/photo/friends-hiking-WQE4AZ2BPU), StockSnap | CC0 1.0 |
| `kamera-peluk.mjpeg` | [Cheerful smiling couple in love hugging](https://commons.wikimedia.org/wiki/File:Cheerful_smiling_couple_in_love_hugging_in_nature_on_a_beautiful_flower_background._Bali_island._(47757527242).jpg), Wikimedia Commons | CC0 1.0 |
| `kamera-kerudung.mjpeg` | [Woman-1439745](https://commons.wikimedia.org/wiki/File:Woman-1439745_1920.jpg), Wikimedia Commons | CC0 1.0 |
| `kamera-tunjuk.mjpeg` | Woman Business di atas, ditambah [pointing_up.jpg](https://storage.googleapis.com/mediapipe-assets/pointing_up.jpg) dari contoh MediaPipe | CC0 1.0, dan Apache 2.0 |
| `tangan.json` | Titik tangan yang dibaca dari contoh MediaPipe dan tiga foto CC0 di Wikimedia Commons ([Action!](https://commons.wikimedia.org/wiki/File:Action!_(Unsplash).jpg), [Podocarpus laetus2](https://commons.wikimedia.org/wiki/File:Podocarpus_laetus2_by_Peter_de_Lange.jpg), [OK Hand Gesture](https://commons.wikimedia.org/wiki/File:OK_Hand_Gesture_(cropped).jpg)). Fotonya sendiri tidak disimpan | Apache 2.0 dan CC0 1.0 |

## Kata dan arti di Adu Kata

| Dipakai untuk | Sumber | Pembuat | Lisensi |
|---|---|---|---|
| Kata yang sah | ENABLE, diunduh dari [dolph/dictionary](https://github.com/dolph/dictionary) | Mendel Cooper, Alan Beale, dan kontributornya | Public domain |
| Arti Indonesia | [FreeDict + WikDict English-Indonesian](https://freedict.org/), edisi 2026.12.07 | Karl Bartel (WikDict), kontributor Wiktionary, lewat [DBnary](http://kaiko.getalp.org/about-dbnary/) (Gilles Sérasset) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Urutan umum tidaknya kata | [FrequencyWords](https://github.com/hermitdave/FrequencyWords), en 2018 | Hermit Dave, dari subtitle OpenSubtitles | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Arti tambahan dan perbaikan, `content/arti-tambahan.csv` | Ditulis sendiri di project ini | Sepermainan | Ikut CC BY-SA 4.0 saat digabung |

Yang diubah dari aslinya: artinya disaring, dipendekkan jadi paling banyak dua, sebagian diganti dengan tulisan sendiri, dan kata kasar dikeluarkan. Hasil gabungannya, `public/kata/v1/arti.txt`, dibagikan dengan lisensi yang sama, **CC BY-SA 4.0**. Keterangan ini ikut terbit di `/kata/v1/LISENSI.txt` dan disebut di Buku Kata.

## Kubah Laut

Semua gambar, karakter, kartu, dan bunyi pendek di ruangan ini dibuat sendiri. Yang berasal dari luar:

| Bahan | Pembuat | Sumber | Lisensi |
|---|---|---|---|
| Sampel biola, cello, harpa, dan triangle | Versilian Studios, VSCO 2 Community Edition | https://github.com/sgossner/VSCO-2-CE | CC0 1.0 |
| Not *Je te veux* (1903) | Erik Satie. Transkripsi OpenScore Lieder Corpus | https://github.com/OpenScore/Lieder | komposisi domain publik, transkripsi CC0 1.0 |
| Not *Clair de lune* (1905), 27 bar pertama | Claude Debussy. Penulisan not Mutopia Project | https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/ | domain publik |
| Not *Salut d'amour* (1888), tema utama | Edward Elgar. Nadanya kubaca dari rekaman Latvijas Nacionala biblioteka, iringannya disusun sendiri. Rekamannya tidak dipakai di app | https://commons.wikimedia.org/wiki/File:M%C4%ABlas_sveiciens3555.wav | domain publik |
| Not *Canon in D* (sekitar 1680) | Johann Pachelbel, disusun sendiri untuk kuartet ini | tidak ada | komposisi domain publik |
| *Starry Night Over the Rhone* (1888) | Vincent van Gogh | https://commons.wikimedia.org/wiki/File:Starry_Night_Over_the_Rhone.jpg | domain publik |
| *The Great Wave off Kanagawa* (sekitar 1831) | Katsushika Hokusai | https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg | domain publik |
| *The Kiss* (1908) | Gustav Klimt | https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg | domain publik |

Musiknya tidak memakai rekaman siapa pun: browser memainkan notnya sendiri dengan sampel di atas. Disusun oleh `scripts/kubah-build.ts`.
