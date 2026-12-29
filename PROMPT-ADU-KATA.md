# PROMPT: "Adu Kata", pertarungan kosakata Inggris

Game **Adu Tepuk dihapus** dan diganti dengan **Adu Kata**: pertarungan per ronde di mana kita menyusun huruf menjadi kata bahasa Inggris. Makin panjang katanya, makin sakit serangannya. Lawannya bisa pasangan atau bot.

File ini mengalahkan file lain untuk urusan mesin katak. Nama app sekarang **Sepermainan**. Tulisan di chat dan UI tanpa em-dash.

Game ini **khusus laptop**, seperti photobooth. Jangan membuat tata letak HP.

**Jangan mengubah balapan, photobooth, atau lobby**, kecuali mesin katak, papan skor, dan semua sebutan "Adu Tepuk" di code, spec, dan teks.

---

## 0. Aturan kerja

Kerjakan semua tahap di bagian 12 berurutan **tanpa bertanya dan tanpa berhenti**.

1. Kalau ada pekerjaan yang belum di-commit, selesaikan dan commit dulu. Beri tag `sebelum-adu-kata`
2. Kalau kurang jelas, pilih opsi paling sederhana, catat di `PROGRESS.md`, lalu lanjut
3. Kalau buntu setelah 3 cara berbeda, buat versi sederhana yang jalan, catat, lalu kerjakan bagian lain
4. Commit setiap bagian yang jalan. Jangan deploy, push, atau memakai layanan berbayar
5. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` (bertanya) dan `🧛🏻‍♂ Gw` (menjawab) di `docs/adu-kata-dialog.md`
6. Paling akhir, tulis `LAPORAN-ADU-KATA.md`, maksimal satu halaman: yang jadi, yang gagal, yang belum dites di dua laptop asli, dan 5 hal yang harus saya cek pertama

---

## 1. Rasa yang dicari

Referensi rasa: **Bookworm Adventures**. Yang diambil hanya ide mekaniknya: kotak huruf 4x4 yang bebas dipilih tanpa harus bersebelahan, kata panjang lebih kuat, huruf spesial sebagai hadiah kata bagus, efek status, dan fitur kocok huruf.

**Jangan menyalin** nama, karakter cacing, musuh, item, gambar, suara, atau teks dari game itu. Semua gambar dan nama harus original.

Tujuan keduanya: **belajar kosakata tanpa terasa belajar.**

---

## 2. Konsep: Katak pemakan kata

"KATAK" berisi "KATA", dan itulah leluconnya. Mesin katak yang sudah ada dipakai lagi, tapi drum di perutnya diganti **papan huruf**. Papan nama mesinnya "ADU KATA".

Saat masuk, lidah katak menjulur, menempel ke karakter kita, lalu *hap*, kita tertelan. Di dalamnya ada **Perpustakaan Rawa**: pohon dari rak buku, bukit dari buku raksasa, daun teratai sebagai panggung, kunang-kunang, dan huruf yang mengambang di air.

---

## 3. Aturan main

### 3.1 Satu ronde

Dua-duanya menyusun kata **bersamaan**, supaya tidak ada yang menunggu:

1. **Susun (40 detik).** Masing-masing punya papan 4x4 sendiri. Saat mulai, isi papan keduanya sama supaya adil
2. **Kirim.** Setelah mengirim, pilihan terkunci. Kata lawan masih rahasia, hanya terlihat "Oyen sudah siap"
3. **Adu.** Kedua kata dibuka. Kata yang lebih kuat menyerang lebih dulu, lalu giliran lawannya
4. **Isi ulang.** Huruf yang dipakai diganti huruf baru

- Kalau waktu habis, kata terakhir yang valid otomatis dikirim. Kalau tidak ada, serangan ronde itu kosong
- Kalau keduanya kehabisan darah di ronde yang sama, pemenangnya yang sisa darahnya lebih baik sebelum adu. Kalau tetap sama, seri
- Satu pertarungan sekitar 7 sampai 10 ronde, atau 4 sampai 8 menit. Bos boleh sampai 13 ronde
- Melawan bot dan di Petualangan, ada pilihan **"Tanpa waktu"**, supaya bisa berpikir santai. Melawan pasangan selalu memakai waktu

### 3.2 Kata yang sah

- Minimal 3 huruf, ada di daftar kata, dan tiap kotak hanya dipakai sekali
- Kotak **Qu** dihitung dua huruf
- Kata yang sama tidak boleh dipakai dua kali oleh orang yang sama dalam satu pertarungan
- Tidak sah: nama orang, tempat, dan singkatan
- Kata tidak sah **tidak dihukum**. Kotaknya hanya bergetar pelan, dan waktu tetap berjalan

### 3.3 Kerusakan

Darah awal 100. Semua angka ada di satu file, `balance.ts`:

| Panjang | Dasar |
|---|---|
| 3 | 4 |
| 4 | 7 |
| 5 | 11 |
| 6 | 16 |
| 7 | 22 |
| 8 | 30 |
| 9 | 39 |
| 10 ke atas | 50 |

Tambahan huruf langka: +1 untuk B, C, F, H, M, P. +2 untuk V, W, Y, K. +4 untuk J, X, Z, Qu. Titik kecil di kotak menunjukkan nilainya. Semua bonus dihitung dulu, lalu hasil akhirnya dibulatkan. Contoh: HEAVY = 11 + 5 huruf langka = 16, ditambah bonus Kata Hidup 10% (bagian 5) = 18.

Tampilkan perkiraan kerusakan secara langsung saat menyusun, supaya terasa bedanya "HEAT" dan "HEATED".

### 3.4 Huruf spesial

Kata 5 huruf atau lebih memunculkan satu huruf spesial di papan kita untuk ronde berikutnya. Makin panjang katanya, makin bagus:

| Huruf | Didapat dari | Efek kalau dipakai |
|---|---|---|
| **Madu** | 5 huruf | Menyembuhkan 6 |
| **Cabai** | 6 huruf | Membakar 3 per ronde, selama 2 ronde |
| **Es** | 7 huruf | Waktu menyusun lawan berkurang 10 detik di ronde berikutnya |
| **Tempurung** | 8 huruf | Kerusakan yang kita terima ronde ini dikurangi separuh |
| **Emas** | 9 huruf | Kerusakan kata x1,5 |
| **Pelangi** | 10 huruf ke atas | Bisa menjadi huruf apa saja |

Kata 7 huruf atau lebih juga melempar **1 huruf lumpur** ke papan lawan. Lumpur tetap bisa dipakai, tapi tidak menambah kerusakan. Maksimal 3 lumpur di satu papan.

Jangan ada efek yang membuat pemain kehilangan giliran sepenuhnya.

### 3.5 Kocok

Tombol "Kocok" mengganti semua huruf. Satu kali gratis per pertarungan. Setelah itu, mengocok berarti tidak menyerang di ronde tersebut. Huruf spesial tidak ikut hilang.

### 3.6 Papan yang adil

- Setiap papan harus punya minimal 5 vokal dan **minimal satu kata umum 6 huruf** yang bisa dibuat. Periksa dengan solver sebelum ditampilkan
- Jangan memunculkan lebih dari 2 huruf yang sama, kecuali E, A, S, T, dan R
- Isi papan memakai seed, supaya bisa dites dan diulang

---

## 4. Arti kata dalam bahasa Indonesia

Ini permintaan khusus saya.

- Begitu huruf membentuk kata yang sah, muncul **arti singkat di bawahnya**: `HEAVY` lalu kecil di bawahnya `berat`
- Tampil tenang: ukuran 14 sampai 16px, warna `abu`, tanpa animasi. Kata Inggrisnya tetap yang utama
- Saat adu, kata kita **dan kata lawan** terlihat bersama artinya selama kurang lebih 2 detik. Jadi saya juga belajar dari kata pasangan atau bot
- Maksimal 2 arti yang paling umum, dipisah koma. Contoh: `LIGHT` menjadi `cahaya, ringan`
- Kata berimbuhan memakai kata dasarnya: `RUNNING` menjadi `berlari (run)`, `HEAVIER` menjadi `lebih berat (heavy)`
- Kalau artinya tidak ada, kata tetap sah, dan bagian artinya dikosongkan. **Jangan pernah mengarang arti**

### 4.1 Setelah ronde

Satu baris kecil: `Bisa juga: WEATHER · cuaca`. Isinya kata umum terbaik yang bisa dibuat dari papan kita tadi, bukan kata aneh.

### 4.2 Buku Kata

Setelah pertarungan, tampilkan semua kata yang keluar beserta artinya:

- Kata kita, kata lawan, dan kata yang baru pertama kali kita lihat diberi tanda "Baru"
- Tombol bintang untuk menyimpan, disimpan di `localStorage`
- Buku Kata bisa dibuka dari waiting room. Ada pencarian dan tombol "Salin semua" dalam format `heavy = berat`
- Tombol speaker kecil untuk mendengar pengucapannya lewat `speechSynthesis` bahasa Inggris, hanya saat ditekan dan hanya kalau didukung

### 4.3 Sumber data

| Kebutuhan | Sumber |
|---|---|
| Kata yang sah | Daftar kata **ENABLE** (public domain) |
| Arti Indonesia | **FreeDict English-Indonesian** dari freedict.org. Cek lisensinya di file unduhan, lalu ikuti syarat pencantuman nama dan pembagiannya |
| Tingkat umum tidaknya kata | Daftar frekuensi kata Inggris dengan lisensi jelas |

- Buat script `npm run kata:build` yang menggabungkan semuanya menjadi file kecil. Total unduhan di bawah 1,5 MB, dan dimuat hanya saat game ini dibuka
- Kamus itu tidak mencakup semua kata. Untuk sekitar 5.000 kata paling umum yang artinya kosong atau aneh, tulis sendiri arti yang kamu yakini benar di `content/arti-tambahan.csv`, terpisah dari data asli. Lewati yang tidak yakin
- Periksa ulang 300 kata paling umum satu per satu, karena itu yang paling sering muncul. Pastikan artinya memakai bahasa Indonesia sehari-hari yang baku
- Keluarkan kata hinaan rasial, seksual, dan sejenisnya dari daftar yang sah
- Catat semua sumber dan lisensi di `CREDITS.md`
- Kalau tidak bisa mengunduh, tulis link dan folder tujuannya di laporan, lalu pakai daftar kecil sementara berisi minimal 1.500 kata

---

## 5. Kata Hidup

Ini ciri khas game kita: **beberapa kata muncul sebagai wujud aslinya saat menyerang**, supaya artinya gampang diingat.

| Kelompok | Contoh kata | Wujud serangan |
|---|---|---|
| Api | FIRE, FLAME, BURN, HEAT | bola api kartun |
| Air | WATER, RAIN, WAVE, OCEAN | ombak menyapu panggung |
| Es | ICE, SNOW, COLD, FROZEN | bola salju besar |
| Batu | ROCK, STONE, HEAVY, BRICK | batu jatuh dari atas |
| Angin | WIND, STORM, BREEZE | pusaran angin |
| Petir | THUNDER, SHOCK, ELECTRIC | petir |
| Hewan | CAT, DOG, TIGER, BIRD, WHALE | hewannya melompat menyerang |
| Makanan | BREAD, APPLE, CAKE, NOODLE | makanan dilempar |
| Musik | SONG, DRUM, LOUD, GUITAR | gelombang nada |
| Cinta | LOVE, HEART, KISS, SWEET | hati besar yang memantul lucu |

- Minimal **80 kata** dalam 10 kelompok. Kelompok yang sama boleh berbagi animasi, dan hewan minimal punya 8 gambar berbeda
- Bonus kerusakan 10%. Kecil saja, supaya kata panjang tetap jadi pilihan utama
- Data ada di `content/kata-hidup.ts`, supaya mudah ditambah

Kata lain memakai serangan biasa: huruf-hurufnya terbang satu per satu dan menghantam lawan.

---

## 6. Mode

| Mode | Isi |
|---|---|
| **Lawan pasangan** | Butuh dua koin. Hasilnya masuk papan skor lobby |
| **Lawan bot** | Pilih satu lawan dan tingkatnya. Bisa dimainkan sendirian |
| **Petualangan** | Lawan 6 musuh berurutan, sendirian. Progres disimpan di `localStorage` |
| **Berdua lawan bos** | Kita dan pasangan bekerja sama. Kerusakan kata digabung, dan ada bonus 25% kalau dua kata kita diawali huruf yang sama |

### 6.1 Lawan

Pakai lagi bot dari balapan, supaya terasa satu dunia:

| Lawan | Darah | Ciri khas |
|---|---|---|
| Bebi si bebek | 60 | Baik hati. Memuji kata kita, dan menyembuhkan diri sedikit |
| Tapi si tapir | 75 | Tidur dua ronde, lalu menyerang dengan kata panjang |
| Cici si cicak | 85 | Mencuri satu huruf spesial setiap 3 ronde |
| Kambing Joni | 95 | Menyeruduk lebih keras kalau kata kita 4 huruf atau kurang |
| Oyen si kucing | 105 | Mencakar 1 kotak, sehingga terkunci selama satu ronde |
| **Profesor Uhu**, burung hantu penjaga perpustakaan | 130 | Bos. Setiap 3 ronde memberi tantangan, misalnya "pakai huruf W". Berhasil: kerusakan x1,5 |

- Darah di atas untuk Petualangan. Di mode Lawan bot, semua lawan punya darah 100
- Serangan spesial selalu diberi tanda satu ronde sebelumnya
- Celetukan memakai sifat dan sistem suara dari balapan, dalam bahasa Inggris dengan terjemahan kecil. Tulis minimal 8 kalimat baru per lawan

### 6.2 Kepintaran bot

Bot menyusun kata sungguhan dari papannya sendiri:

| Tingkat | Kosakata | Panjang yang disukai |
|---|---|---|
| Santai | 1.500 kata paling umum | 3 sampai 4 |
| Seru | 6.000 kata paling umum | 4 sampai 6 |
| Jago | 20.000 kata | 5 sampai 8 |

- Bot tidak selalu memilih kata terbaik, dan butuh waktu yang wajar sebelum "siap"
- Bot tidak memakai kata yang tidak punya arti Indonesia, supaya setiap kata lawan bisa dipelajari
- Target menang untuk pemain dengan kosakata menengah: Santai 85%, Seru 60%, Jago 30%

### 6.3 Jimat

Sebelum bertarung, pilih satu:

| Jimat | Efek |
|---|---|
| Kacamata Baca | Satu petunjuk per pertarungan: menyorot 4 huruf awal dari kata yang bagus |
| Pulpen Merah | Kata 5 huruf +3 kerusakan |
| Pembatas Buku | Satu huruf pilihan bisa disimpan dan tidak ikut dikocok |
| Teh Hangat | Mulai dengan darah 110 |
| Tip-Ex | Mengubah satu huruf menjadi huruf vokal, dua kali per pertarungan |

---

## 7. Gambar

Target: **terlihat seperti game indie yang jadi**, dan menyatu dengan lobby.

### 7.1 Gaya

- Pakai token warna, font, outline, dan bentuk yang sudah ada. Tambahkan suasana rawa saat senja: hijau tua, `kunyit` dari kunang-kunang, dan air `karpet`
- Kotak huruf seperti **ubin kayu bercat krem** yang tebal. Detailnya di bagian 7.5
- Latar punya 4 lapis kedalaman yang bergerak pelan. Panggung tetap paling jelas
- Tiga suasana latar: Perpustakaan Rawa, Dapur Kata, dan Menara Uhu untuk bos

### 7.2 Karakter

Pakai karakter dari wardrobe dalam ukuran besar, saling berhadapan, lengkap dengan baju yang sedang dipakai. Kalau pose samping belum ada, pakai pose depan yang badannya dimiringkan dan mukanya digeser ke arah lawan. Jangan menggambar ulang semua baju.

Lawan di balapan mungkin hanya punya model 3D. Buat versi 2D-nya dengan warna dan ciri yang sama, memakai outline karakter kita. Setiap lawan harus dikenali dari **siluetnya saja**.

Gerakan: siaga, berpikir, menyerang, menyerang kuat, kena, bertahan, sembuh, menang, dan kalah.

### 7.3 Tingkat serangan

| Panjang kata | Pertunjukan |
|---|---|
| 3 sampai 4 | Lemparan kecil, 0,6 detik |
| 5 sampai 6 | Serangan penuh, layar bergetar tipis, 0,9 detik |
| 7 sampai 8 | Karakter melompat, latar menggelap, 1,3 detik |
| 9 ke atas | **Jurus pamungkas:** kamera mendekat, setiap huruf menghantam bergantian, lalu ledakan. Maksimal 2 detik |

- Angka kerusakan memantul. Darah turun dengan jeda, supaya terlihat besar serangannya
- Semua animasi bisa dipercepat dengan klik atau Spasi
- Hormati `prefers-reduced-motion`

### 7.4 Warna Rawa

Tambahan untuk token yang sudah ada:

| Token | Hex | Dipakai untuk |
|---|---|---|
| `rawa` | `#1E4638` | latar terjauh dan bayangan |
| `lumut` | `#3C7657` | pohon, bukit, dan daun |
| `kayu` | `#C98B4F` | sisi ubin, papan kata, dan rak |
| `kayu-tua` | `#8A5A2E` | sisi bawah ubin dan papan |
| `embun` | `#CBE7F0` | ubin Es dan pantulan air |
| `lumpur` | `#6E5340` | ubin Lumpur |

- Teks `abu` di atas `rawa` **tidak terbaca** (kontras 1,7). Arti kata selalu berada di papan `susu` (kontras 6,1)
- Teks langsung di atas latar memakai `susu`
- `tomat` hanya untuk tombol SERANG, ubin Cabai, dan kerusakan yang kita terima
- Senja dibuat dari bentuk datar berlapis, bukan gradasi ungu atau efek neon

### 7.5 Ubin huruf

Ubin adalah benda yang paling sering dilihat dan dipakai, jadi kerjakan paling teliti.

- Muka `susu`, outline `tinta` 3px, sudut membulat 12px, sisi bawah `kayu` setebal 6px sehingga terlihat seperti balok
- Huruf Lilita One warna `tinta`, setinggi 55% ubin. Titik nilai ada di pojok kanan bawah
- Miringkan setiap ubin secara acak antara -1,5 dan 1,5 derajat, supaya terasa ditata tangan

| Jenis | Warna muka | Huruf | Pembeda selain warna |
|---|---|---|---|
| Madu | `kunyit` | `tinta` | madu menetes di sisi atas, ikon tetesan |
| Cabai | `tomat` | `susu` | tangkai hijau di atas, ikon cabai |
| Es | `embun` | `tinta` | sudut retak, ikon kristal |
| Tempurung | `mint` | `tinta` | pola tempurung di tepi, ikon perisai |
| Emas | `#FFE08A` | `tinta` | bingkai ganda dan kilau setiap 3 detik |
| Pelangi | 4 garis warna | `tinta` di lingkaran `susu` | bintang di pojok |
| Lumpur | `lumpur` | `susu` | tepi tidak rata, tanpa titik nilai |

| Keadaan | Tampilan |
|---|---|
| Kursor di atasnya | naik 2px |
| Ditekan | turun 4px, sisi bawahnya menipis |
| Terpilih | ubin terbang ke papan kata, dan tempatnya menjadi lubang gelap |
| Terkunci cakaran Oyen | tiga goresan dan gembok kecil, tidak bisa ditekan |
| Kata tidak sah | ubin di papan kata bergetar 0,2 detik, tanpa warna merah |
| Kata sah | papan kata terangkat 4px, artinya muncul, dan SERANG menyala |
| Huruf baru | jatuh dari atas berurutan, jeda 40 ms |

### 7.6 Papan kata

Ini pusat perhatian layar: papan `kayu` yang digantung dua tali, dengan bidang `susu` di tengahnya.

- Baris 1: kata Inggris. Baris 2: arti, 14 sampai 16px, `abu`. Baris 3: perkiraan kerusakan dan sisa waktu
- Tinggi papan **tetap**, walaupun artinya kosong atau katanya 16 huruf. Kata panjang mengecil, tidak turun baris
- Waktu ditampilkan sebagai angka dan lilin kecil yang memendek

### 7.7 Arena

- Kita selalu di kiri dan lawan di kanan, masing-masing di atas daun teratai besar yang sedikit tenggelam saat terkena serangan
- Bar darah berada di atas karakter, dengan angka. Bagian yang baru hilang berwarna `kunyit` dulu, lalu menyusut
- Efek yang aktif (terbakar, dingin, terlindungi) tampil sebagai ikon kecil di bawah bar darah, dengan sisa rondenya
- Saat adu, kedua kata dan artinya muncul sebagai dua papan kecil di atas masing-masing karakter, dan **tidak tertutup efek serangan**

### 7.8 Layar lain

| Layar | Desain |
|---|---|
| **Pilih mode** | Rak berisi 4 buku tebal. Buku yang dipilih maju dan terbuka |
| **Petualangan** | Peta rawa dengan 6 daun teratai menuju Menara Uhu. Lawan yang kalah melambaikan tangan dari daunnya |
| **Pilih jimat** | 5 benda di atas meja baca, masing-masing dengan satu kalimat penjelasan |
| **Hasil** | Karakter pemenang, lalu "Kata terbaikmu" dan artinya dalam ukuran besar. Tombol: Main lagi, Buku Kata, Keluar |
| **Buku Kata** | Buku terbuka dua halaman |

### 7.9 Yang harus dihindari

- Kartu putih polos dengan bayangan lembut, gradasi ungu, dan emoji sebagai ikon
- Semua hal bergerak terus-menerus. Saat menyusun kata, hanya latar dan karakter yang bergerak, dan pelan
- Efek yang menutupi kata, arti, atau huruf
- Tulisan yang menjelaskan hal yang sudah terlihat dari gambarnya

---

## 8. Tata letak dan kontrol

Hanya laptop, landscape:

```
┌──────────────────────────────────────────────────┐
│ Delf ██████████                 ██████████  Oyen │
│                                                  │
│   (kita)              ARENA             (lawan)  │
│             ┌────────────────────┐               │
│             │     H E A V Y      │               │
│             │       berat        │               │
│             │ 18 kerusakan  0:27 │               │
├─────────────┴────────────────────┴───────────────┤
│  Jimat         [ ] [ ] [ ] [ ]          SERANG   │
│                [ ] [ ] [ ] [ ]          Hapus    │
│  Buku Kata     [ ] [ ] [ ] [ ]          Kocok    │
│                [ ] [ ] [ ] [ ]                   │
└──────────────────────────────────────────────────┘
```

- Papan kata menempel di bagian bawah arena
- Hitung dari tinggi yang benar-benar terlihat di browser. Acuan terkecil 1366x625: arena 325px, papan huruf 258px (ubin 60px, jarak 6px). Di layar besar, ubin boleh sampai 84px
- Kalau mesin katak dibuka dari HP, katak menggeleng dan muncul pesan: "Adu Kata lebih enak di laptop, soalnya ngetik." Lobby tetap normal. Kalau pasangan sedang di HP, beri tahu kita sebelum koin dimasukkan

| Aksi | Keyboard | Mouse |
|---|---|---|
| Pilih huruf | **ketik langsung** | klik ubin |
| Batalkan satu | Backspace | klik huruf di papan kata |
| Batalkan semua | Esc | tombol Hapus |
| Serang | Enter | tombol SERANG |
| Kocok | Tab | tombol Kocok |

Keyboard adalah cara utama. Tulis nama tombolnya kecil di samping tombol SERANG, Hapus, dan Kocok.

- Kalau ada dua kotak dengan huruf yang sama, mengetik memilih yang spesial lebih dulu
- Huruf di kata bisa digeser untuk mengubah urutan
- Tombol SERANG hanya aktif kalau katanya sah.
- Mainkan emote seperti biasa. Karena huruf dipakai untuk mengetik, buka emote lewat tombol, bukan `G`. Matikan juga shortcut huruf lain seperti `M` dan `C` selama menyusun kata

---

## 9. Suara

Pakai sistem suara yang sudah ada:

- Memilih huruf: bunyi ketukan kayu yang nadanya **naik setiap huruf**. Membatalkan: nadanya turun
- Kata menjadi sah: satu nada lembut. Kata panjang mendapat nada yang lebih kaya
- Kirim: *hap* katak. Serangan sesuai tingkat di bagian 7.3 dan wujud Kata Hidup
- 10 detik terakhir: detak pelan yang tidak bikin panik
- Musik santai dengan nuansa rawa. Bertambah satu lapisan saat darah salah satu di bawah 30%

---

## 10. Teknis

- Ikuti kontrak game yang sudah ada: `mount`, `pause`, `resume`, `destroy`, dimuat hanya saat dibuka
- Aturan pertarungan ditulis sebagai fungsi murni di `shared/adu-kata/`, terpisah dari gambar, supaya bisa dites dan dipakai bot, server, serta layar
- Pencarian kata harus terasa instan: di bawah 5 ms per pengecekan di laptop biasa
- Solver untuk papan dan bot berjalan di Web Worker

### 10.1 Mode berdua

- Server menentukan ronde, waktu, seed, dan darah. **Kata lawan tidak dikirim ke laptop kita sebelum dua-duanya terkunci**
- Server memeriksa bahwa hurufnya memang ada di papan pemain dan belum dipakai. Pengecekan daftar kata dilakukan di laptop masing-masing dengan versi data yang sama, supaya server tetap ringan di paket gratis. Laptop penerima mengecek ulang kata lawannya
- Kalau versi data berbeda, minta pemain memuat ulang sebelum mulai
- Terputus: waktu dijeda maksimal 30 detik. Refresh mengembalikan pemain ke ronde yang sama dengan papan yang sama
- Bot untuk mengetes (`npm run bot`) harus bisa memainkan mode ini

---

## 11. Aturan rasa

- Kalah harus tetap terasa menyenangkan: tampilkan "Kata terbaikmu: BLANKET · selimut"
- Tidak ada ejekan soal kemampuan bahasa Inggris pemain
- Pembuka hanya 3 langkah bergambar, bisa dilewati, dan tidak muncul lagi setelah itu

---

## 12. Tahap

| Tahap | Isi |
|---|---|
| **1** | Hapus Adu Tepuk, siapkan data kata dan arti, solver, dan aturan pertarungan dengan tesnya |
| **2** | Satu pertarungan lawan bot sampai selesai, dengan arti kata dan kontrol keyboard. Gambar boleh sederhana |
| **3** | Gambar final: arena, ubin, karakter, tingkat serangan, dan mesin katak di lobby |
| **4** | Lawan pasangan |
| **5** | Huruf spesial, semua lawan, Kata Hidup, dan jimat |
| **6** | Petualangan, bos berdua, Buku Kata, suara |
| **7** | Penyeimbangan, semua tes, dan laporan |

Setelah Tahap 3, ambil screenshot di 1366x625, 1440x780, dan 1920x910: menyusun kata, kata sah dengan artinya, adu, serangan 9 huruf, dan semua jenis ubin. Beri nilai 1 sampai 5 untuk kejelasan, kecocokan dengan lobby, kerapian, dan kelucuan. Perbaiki yang di bawah 4, minimal 2 putaran. Simpan di `docs/visual/adu-kata/`.

---

## 13. Tes yang wajib lolos

1. 1.000 papan acak: semuanya memenuhi aturan di bagian 3.6
2. HEAVY sah dan menampilkan "berat". RUNNING menampilkan kata dasarnya. Kata tanpa arti tetap sah dan tidak menampilkan teks kosong yang aneh
3. 300 kata paling umum sudah diperiksa, dan semuanya punya arti
4. Simulasi 500 pertarungan: rata-rata 7 sampai 10 ronde (bos maksimal 13), dan urutan kesulitan bot benar
5. Pemain pertama dan kedua punya peluang menang yang sama, selisih maksimal 3%
6. Kata lawan tidak bisa dilihat lewat pesan jaringan sebelum ronde dibuka
7. Terputus dan refresh di tengah ronde: papan, darah, dan waktu kembali benar
8. Mengetik cepat di laptop tidak pernah memilih kotak yang salah atau memicu shortcut lain
9. Semua tombol, papan kata, dan arena muat tanpa scroll di 1366x625, di Chrome dan Safari
10. Tidak ada kata hinaan yang sah atau dipakai bot
11. Buka dan tutup 20 kali tanpa memori yang terus bertambah
12. Semua tes balapan, photobooth, dan lobby tetap lolos
13. Setiap jenis ubin masih bisa dibedakan di screenshot hitam putih
14. Arti kata tidak pernah tertutup efek serangan, dan papan kata tidak pernah berubah tinggi
