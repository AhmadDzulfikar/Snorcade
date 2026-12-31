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

## Suara bicara

Celetukan lawan dan seruan pemain di balapan dibuat dengan **Kokoro-82M v1.0** (model TTS dari hexgrad, Apache License 2.0) lewat **kokoro-onnx** (MIT). Naskahnya tulisan sendiri, di `content/voice-lines.ts` dan `content/player-lines.ts`. Nadanya digeser supaya tiap tokoh berbeda. Dibuat pada 31 Desember 2026 di laptop sendiri dengan `npm run bicara:build`. Modelnya tidak ikut di repo ini dan tidak ikut di-deploy.

| File | Pembicara | Suara Kokoro |
|---|---|---|
| `bicara/oyen.mp3` | Oyen | am_puck |
| `bicara/bebi.mp3` | Bebi | af_sky |
| `bicara/joni.mp3` | Kambing Joni | am_onyx |
| `bicara/tapi.mp3` | Tapi | am_echo |
| `bicara/cici.mp3` | Cici | af_aoede |
| `bicara/cowok.mp3` | Pemain cowok | am_michael |
| `bicara/cewek.mp3` | Pemain cewek | af_heart |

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

### Gambar puzzle (`public/puzzle/v1/`)

Dua belas gambar dari Wikimedia Commons. Status dan pembuatnya dibaca dari halaman filenya pada 30 Desember 2026. Diperkecil ke 3.000 piksel di sisi terpanjang, dan versi raknya ada di `kecil/`. `bromo.webp` dipotong bagian tengahnya, 3.000 x 1.740 piksel.

| File | Judul | Pembuat | Tahun | Lisensi |
|---|---|---|---|---|
| `starry-night.webp` | [The Starry Night](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) | Vincent van Gogh | 1889 | Domain publik |
| `cafe-terrace.webp` | [Café Terrace at Night](https://commons.wikimedia.org/wiki/File:Vincent_Willem_van_Gogh_-_Cafe_Terrace_at_Night_%28Yorck%29.jpg) | Vincent van Gogh | 1888 | Domain publik |
| `almond-blossom.webp` | [Almond Blossom](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Almond_blossom_-_Google_Art_Project.jpg) | Vincent van Gogh | 1890 | Domain publik |
| `great-wave.webp` | [The Great Wave off Kanagawa](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) | Katsushika Hokusai | sekitar 1831 | Domain publik |
| `the-kiss.webp` | [The Kiss](https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg) | Gustav Klimt | 1907 sampai 1908 | Domain publik |
| `childrens-games.webp` | [Children's Games](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_Children%E2%80%99s_Games_-_Google_Art_Project.jpg) | Pieter Bruegel the Elder | 1560 | Domain publik |
| `peta-dunia.webp` | [Nova totius Terrarum Orbis geographica ac hydrographica tabula](https://commons.wikimedia.org/wiki/File:Nova_totius_Terrarum_Orbis_geographica_ac_hydrographica_tabula_%28Hendrik_Hondius%29_balanced.jpg) | Henricus Hondius II | 1630 | Domain publik |
| `haeckel.webp` | [Actiniae, dari Kunstformen der Natur](https://commons.wikimedia.org/wiki/File:Haeckel_Actiniae.jpg) | Ernst Haeckel | 1904 | Domain publik |
| `kastil.webp` | [Castle](https://commons.wikimedia.org/wiki/File:Castle_unsplash.jpg) | Ashley Knedler | 2016 | CC0 1.0 |
| `kota-laut.webp` | [Foto tepi laut, 20 Januari 2017](https://commons.wikimedia.org/wiki/File:Ciprian_Boiciuc_2017-01-20_%28Unsplash%29.jpg) | Ciprian Boiciuc | 2017 | CC0 1.0 |
| `bromo.webp` | [Mt. Bromo Peak Point, Probolinggo, Indonesia](https://commons.wikimedia.org/wiki/File:Mt._Bromo_Peak_Point%2C_Probolinggo%2C_Indonesia_%28Unsplash%29.jpg) | Harman Abiwardani | 2014 | CC0 1.0 |
| `pasar-lampu.webp` | [Lanterns at a bazaar](https://commons.wikimedia.org/wiki/File:Lanterns_at_a_bazaar_%28Unsplash%29.jpg) | Wei Pan | 2016 | CC0 1.0 |
| `toko-mainan.webp`, `pulau-tempurung.webp`, `pesta-lobby.webp`, `pasar-malam.webp` | Toko Mainan Gajah, Pulau Tempurung, Pesta di Lobby, Pasar Malam Sepermainan | Digambar sendiri di `scripts/ilustrasi/` | 2026 | Milik project |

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
| Level B2 (dan tiga kata B1) di kosakata Naik Kelas | [CEFR-J Vocabulary Profile 1.5](https://github.com/openlanguageprofiles/olp-en-cefrj) | Yukio Tono, Tono Laboratory, Tokyo University of Foreign Studies | Bebas dipakai dengan menyebut sumbernya |
| Level C1 dan C2 di kosakata Naik Kelas | [Octanove Vocabulary Profile C1/C2 1.0](https://github.com/openlanguageprofiles/olp-en-cefrj) | Octanove Labs | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Cara baca | [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), ditulis ulang dengan huruf biasa | Carnegie Mellon University | BSD 2-Clause |
| Pembanding saat memeriksa arti, isinya tidak ikut dibagikan | [Wordnet Bahasa](http://wn-msa.sourceforge.net/) dan Princeton WordNet | Francis Bond, Nurril Hirfana Mohamed Noor, dan lainnya | MIT dan lisensi WordNet |
| Arti, contoh kalimat, dan terjemahannya, `content/kosakata/arti.csv` | Ditulis sendiri di project ini | Sepermainan | CC BY-SA 4.0 |

Yang diubah dari aslinya: artinya disaring, dipendekkan jadi paling banyak dua, sebagian diganti dengan tulisan sendiri, dan kata kasar dikeluarkan. Hasil gabungannya, `public/kata/v1/arti.txt`, dibagikan dengan lisensi yang sama, **CC BY-SA 4.0**. Keterangan ini ikut terbit di `/kata/v1/LISENSI.txt` dan disebut di Buku Kata.

Daftar kosakata Naik Kelas, `content/kosakata/` dan `public/kata/v1/sulit.txt`, adalah **hasil olahan** dari dua profil kosakata itu: hanya kata yang bisa dibentuk di papan yang diambil, kata yang tidak pantas dikeluarkan, lalu arti dan contohnya ditambahkan. Turunannya tetap **CC BY-SA 4.0**. Enam kata yang levelnya perkiraan kami sendiri ditandai di kolom `perkiraan`: compelling, deteriorate, juristic, allocate, validate, optimize.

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
