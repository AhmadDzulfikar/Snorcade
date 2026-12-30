# PROMPT: "Puzzle", game keempat dan terakhir

Puzzle jigsaw sungguhan untuk **1 sampai 5 orang**. Kepingannya tumpah berantakan di atas meja, lalu disusun bareng dengan drag and drop. Setiap orang terlihat sebagai tangan kecil yang bergerak langsung di layar semua orang.

Yang membuatnya beda: **bentuk kepingannya berganti-ganti**. Ada yang seperti ombak, hati, pecahan kaca, sampai kepingan kejutan berbentuk hewan.

Game ini **khusus laptop**. Tulisan di chat dan UI tanpa em-dash.

**Kerjakan setelah `PROMPT-RUANG-RAHASIA.md` selesai**, karena file ini memakai room 5 orang dan warna pemain dari sana. Jangan mengubah game lain, lobby, atau Kubah Laut, kecuali mesin barunya dan papan skor.

File pendamping, taruh di `docs/acuan/`:

- `ACUAN-POTONGAN.png`: contoh hasil semua gaya potongan
- `acuan-potongan.py`: rumus yang **sudah diuji** sampai 2.000 keping, tanpa celah dan tanpa tumpang tindih. Pindahkan logikanya ke TypeScript. Jangan ikut mengirim file Python ini ke hasil build

---

## 0. Aturan kerja

1. Kerjakan semua tahap di bagian 13 berurutan **tanpa bertanya dan tanpa berhenti**
2. Kalau ada pekerjaan yang belum di-commit, commit dulu. Beri tag `sebelum-puzzle`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara berbeda, buat versi sederhana yang jalan, catat, lalu lanjut
5. Commit setiap bagian yang jalan. **Jangan deploy, push, atau memakai layanan berbayar**
6. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` (bertanya) dan `🧛🏻‍♂ Gw` (menjawab) di `docs/puzzle-dialog.md`
7. Paling akhir, tulis `LAPORAN-PUZZLE.md`, maksimal satu halaman: yang jadi, yang belum, dan 5 hal yang harus saya cek pertama

---

## 1. Konsep: Gajah yang ingat segalanya

Mesin terakhir yang tertutup kain bertitik kuning akhirnya dibuka. Isinya **gajah**, hewan yang ingatannya kuat, tapi selalu lupa menaruh satu kepingan.

- Kain kuningnya menjadi **syal** di lehernya. Warna badannya mengikuti telapak yang sudah terlihat di bawah kain
- Perutnya kotak puzzle yang terbuka. Belalainya memegang satu kepingan dan mencoba memasangnya di tempat yang salah
- Saat didekati, dia bangun, lalu menyodorkan kepingan itu ke kita
- Sudutnya di lobby: karpet berbentuk empat kepingan yang tersambung, rak berisi kotak puzzle, dan lampu meja
- Tulisan "Segera" hilang. Tidak ada lagi mesin yang tertutup

Desain gajahnya original. Badannya polos, **jangan bermotif kotak-kotak tambal sulam**, supaya tidak mirip gajah terkenal dari buku anak.

Di dalamnya ada **Loteng Gajah**: malam hujan, jendela besar, rak penuh kotak puzzle, dan satu meja kayu besar dengan lampu hangat.

---

## 2. Alur

```
Mesin gajah → Ruang tunggu (1 sampai 5 kursi) → pilih gambar, jumlah,
potongan, dan mode → kotaknya ditumpahkan → main → selesai → rekor
```

### 2.1 Ruang tunggu

Pakai komponen ruang tunggu yang sama dengan Garasi Tempurung, dengan isi berbeda: meja bundar dengan 5 kursi, dan karakter kita duduk di sana.

- **Boleh mulai dengan 1 koin.** Yang lain boleh menyusul kapan saja, termasuk di tengah permainan
- Yang datang pertama menjadi "pemegang kotak" dan menentukan pilihan. Yang lain bisa menekan "Mau yang ini" pada gambar, dan muka karakternya muncul di gambar itu
- Kalau pemegang kotak pergi, orang berikutnya menggantikan
- Rak atas berisi **"Belum selesai"**: kotak yang tersimpan, dengan persentase dan waktunya

### 2.2 Halaman pilihan

```
┌──────────────────────────────────────────────────────────────┐
│ <               Puzzle                          baju  suara  │
├───────────────────────────────────────┬──────────────────────┤
│ Semua  Lukisan  Tempat  Sepermainan   │   ┌──────────────┐   │
│ Foto kita                  + Unggah   │   │  KOTAK besar │   │
│                                       │   │  dari depan  │   │
│ [kotak] [kotak] [kotak] [kotak]       │   └──────────────┘   │
│ [kotak] [kotak] [kotak] [kotak]       │  Keping   500        │
│ [kotak] [kotak] [kotak] [kotak]       │  60 150 300 ... 2000 │
│                                       │  Potongan  Ombak     │
│                                       │  (6 contoh kepingan) │
│                                       │  Mode  Garis | Polos │
│                                       │  Rekor 1j 42m        │
├───────────────────────────────────────┴──────────────────────┤
│  5 kursi pemain                       [ TUMPAHKAN ]          │
└──────────────────────────────────────────────────────────────┘
```

- Gambar tampil sebagai **kotak puzzle di rak**: tegak, punya punggung dan ketebalan, sedikit miring saat disentuh kursor. Bukan deretan kartu
- Kotak besar di kanan ikut berubah: jumlah kepingnya tercetak di pojok, dan pola potongannya tergambar tipis di atas gambar
- Mengganti gaya potongan langsung memperlihatkan 6 contoh kepingan dari gambar itu

---

## 3. Jumlah keping

| Pilihan | Label | Perkiraan |
|---|---|---|
| 60 | Pemanasan | |
| 150 | Sekali duduk | |
| 300 | Satu malam | |
| 500 | Kencan panjang | 2 sampai 6 jam |
| 1.000 | Proyek berdua | 5 sampai 10 jam |
| 1.500 | Nekat | di atas 10 jam |
| 2.000 | Nggak tidur | 15 sampai 20 jam |

- Perkiraan di atas berasal dari puzzle fisik. Tampilkan sebagai "kira-kira", lalu ganti dengan rekor sendiri kalau sudah ada
- Pilihan awal: 150
- Jumlah aslinya mengikuti rasio gambar, supaya kepingannya tetap mendekati persegi: `kolom = round(sqrt(n × rasio))`, `baris = round(n / kolom)`. Contoh untuk gambar 3:2: 1.000 menjadi 39 x 26 = 1.014. **Tampilkan jumlah yang sebenarnya**
- Mulai 500 keping, tampilkan sekali: "Yang ini lama. Tenang, otomatis tersimpan"

---

## 4. Gaya potongan

Bagian ini yang paling penting. Lihat `ACUAN-POTONGAN.png`.

| Gaya | Bentuk | Rasa |
|---|---|---|
| **Klasik** | Tonjolan bulat, tapi ukuran, letak, dan kemiringannya beda semua | Gampang dikenali |
| **Ombak** | Sisi bergelombang tanpa tonjolan | Cocok untuk Van Gogh dan laut |
| **Hati** | Tonjolannya berbentuk hati | Buat berdua |
| **Balok** | Tonjolan bersudut seperti tangga | Terasa seperti blok mainan |
| **Liar** | Tidak ada baris dan kolom. Kepingan bersisi 4 sampai 7 | Paling seru |
| **Beling** | Pecahan kaca dengan sisi lurus | Paling sulit, karena tidak ada tonjolan |

Tambahan yang bisa dinyalakan untuk Klasik, Ombak, Hati, dan Liar: **Kepingan kejutan**. Beberapa kepingan berbentuk benda: katak, kura-kura, kuda nil, gajah, hati, bintang, bunga, dan kart. Jumlahnya sekitar 1 per 40 keping. Tetangganya otomatis mengikuti lekuknya.

- Setiap gambar punya gaya bawaan yang paling cocok, dan pemain boleh menggantinya
- Tombol dadu memilih gaya secara acak

### 4.1 Cara membuatnya

1. Buat jaring sel: kotak yang titiknya digeser sedikit, atau Voronoi yang dirapikan 2 sampai 3 kali untuk Liar dan Beling
2. **Setiap sisi dibuat satu kali dan dipakai oleh dua tetangganya**, satu maju dan satu mundur. Inilah yang menjamin kepingannya pas
3. Bentuk sisi memakai angka acak miliknya sendiri, sehingga tidak ada dua sisi yang sama persis
4. Sisi di tepi gambar selalu lurus. Sisi yang terlalu pendek di Liar juga lurus
5. Periksa tabrakan antarsisi. Kalau bertabrakan, kecilkan 14% atau balik arahnya, lalu ulangi maksimal 14 kali. Setelah itu, jadikan lurus
6. Kepingan kejutan dipotong terakhir, **satu per satu**. Serpihan yang terlalu kecil digabung ke tetangga dengan batas terpanjang. Kalau gabungannya tidak menjadi satu bentuk utuh, pindahkan bendanya ke tempat lain dan coba lagi
7. Dua sisi yang bukan pasangan tidak boleh terlalu mirip. Bandingkan bentuknya, lalu ganti angka acaknya kalau bedanya di bawah batas

### 4.2 Jangan mengandalkan seed antarlaptop

Hitungan desimal bisa sedikit berbeda antara Chrome dan Safari. Jadi **pemegang kotak yang memotong**, lalu mengirim hasilnya ke pemain lain dalam bentuk ringkas (koordinat dibulatkan ke `Int16`, dikompresi). Data yang sama dipakai untuk simpanan.

Pemotongan berjalan di Web Worker, dengan target di bawah 4 detik untuk 2.000 keping. Selama menunggu, tampilkan gajah menggunting.

---

## 5. Gambar

### 5.1 Pilihan bawaan

Minimal **16 gambar**. Pilih yang ramai detail, karena bidang polos yang luas membosankan untuk disusun.

**Lukisan**, semuanya domain publik:

| Gambar | Potongan bawaan |
|---|---|
| *The Starry Night*, Van Gogh, 1889 | Ombak |
| *Café Terrace at Night*, Van Gogh, 1888 | Klasik |
| *Almond Blossom*, Van Gogh, 1890 | Liar |
| *The Great Wave off Kanagawa*, Hokusai, sekitar 1831 | Ombak |
| *The Kiss*, Klimt, 1908 | Hati |
| *Children's Games*, Bruegel, 1560. Ratusan orang kecil, sangat seru | Liar + kejutan |
| Peta dunia kuno abad ke-17 | Klasik + kejutan |
| Satu lembar dari *Kunstformen der Natur*, Haeckel, 1904 | Beling |

**Tempat**, foto berlisensi CC0 atau domain publik:

- Kastil di pegunungan, kota tepi laut saat malam, Gunung Bromo saat matahari terbit, dan pasar atau kota yang ramai warna

**Sepermainan**, ilustrasi original buatan sendiri. Kerjakan dengan serius, karena ini milik kita:

- **Toko Mainan Gajah:** rak penuh ratusan mainan, dan semua karakter kita bersembunyi di dalamnya
- **Peta Pulau Tempurung:** seluruh pulau dari atas, lengkap dengan makhluk dan trek
- **Pesta di Lobby:** semua hewan mesin, bot balapan, dan warga Kubah Laut
- **Pasar Malam Sepermainan:** lampion, jajanan, dan wahana

Aturan sumber:

- Ambil dari koleksi akses terbuka museum atau Wikimedia Commons berstatus domain publik. Simpan 3.000px di sisi terpanjang, kualitas yang membuat tiap file di bawah 2,5 MB, ditambah gambar kecil untuk rak
- Catat judul, pembuat, tahun, sumber, dan lisensi di `CREDITS.md`. Kalau lisensinya tidak jelas, jangan dipakai
- **Jangan memasukkan** gambar anime, film, kartun, game, atau merek orang lain, termasuk versi yang digambar ulang. App ini terbuka untuk siapa saja yang punya link
- Kalau sebuah gambar tidak bisa diunduh, tulis link dan nama filenya di laporan, lalu lanjut

### 5.2 Foto kita

Kategori ini berisi hasil photobooth yang dipajang di lobby, langsung dari browser. Fotonya tidak dikirim ke mana pun sampai puzzle dimulai bersama orang lain.

### 5.3 Unggah sendiri

1. Tarik file ke halaman atau tekan "+ Unggah". Menerima JPG, PNG, dan WebP, maksimal 25 MB. Untuk HEIC, coba dibuka. Kalau browsernya tidak bisa, minta diubah ke JPG
2. Potong gambar: bebas, 3:2, 4:3, 1:1, atau 16:9
3. Pilih jumlah keping, gaya potongan, dan mode, dengan contoh langsung di atas gambarnya
4. Beri nama kotaknya

- Semua diproses di laptop sendiri: diputar sesuai arah foto, dikecilkan ke 3.000px, dan **metadatanya dihapus**
- Ukuran kepingan minimal 40px dari gambar aslinya. Jumlah yang terlalu banyak untuk gambar itu diberi tanda "Gambarnya kurang tajam"
- Hitung bagian yang polos. Kalau lebih dari 40%, tampilkan: "Gambar ini banyak bagian polosnya. Mulai dari 150 dulu?" Pemain tetap boleh lanjut
- Gambarnya tersimpan di browser pengunggah. Kepada pemain lain, gambar dikirim **lewat** server dalam potongan 200 KB dan **tidak disimpan di server**. Penerima memeriksa bahwa hasilnya utuh dan benar-benar gambar
- Tampilkan persentase pengiriman di kursi masing-masing pemain

---

## 6. Mode

| | **Ada Garis** (gampang) | **Polos** (sulit) |
|---|---|---|
| Papan | Bentuk semua kepingan tergambar tipis | Hanya bingkai kosong |
| Cara memasang | Kepingan mengunci kalau ditaruh di tempatnya | Kepingan **menempel ke kepingan lain** yang cocok, di mana saja di meja |
| Kepingan yang sudah pas | Terkunci di papan | Menjadi satu kelompok yang bisa digeser bersama |
| Selesai saat | Semua terkunci | Semua menjadi satu kelompok, lalu meluncur ke bingkai |

Di mode Polos, papan **tidak** mengunci kepingan. Kalau mengunci, orang bisa menemukan tempatnya dengan coba-coba.

Pilihan tambahan:

- **Kepingan terputar** (mati): kepingan bisa miring 90, 180, atau 270 derajat. Tekan `R` untuk memutar
- **Gambar contekan** (nyala): tutup kotak kecil yang bisa dibesarkan. Di mode Ada Garis, bisa juga dibuat bayangan tipis di papan

Taruh di tempat yang salah: kepingan hanya diam di atas meja. **Jangan pernah memberi tahu bahwa itu salah.**

---

## 7. Cara main

### 7.1 Tumpah

Kotak dimiringkan, lalu semua kepingan tumpah dengan suara gemericik, sekitar 2 detik. Hasilnya berantakan di sekitar papan, tapi **tidak ada kepingan yang tertutup lebih dari setengahnya**. Area papannya sendiri dibiarkan kosong.

### 7.2 Kontrol

| Aksi | Mouse | Keyboard |
|---|---|---|
| Ambil dan taruh | drag | |
| Ambil lalu lepas tanpa menahan | klik, gerakkan, klik lagi | |
| Zoom | roda mouse atau cubit trackpad | `+` dan `-` |
| Geser meja | drag di tempat kosong, atau geser dua jari | tahan `Spasi` lalu drag |
| Pilih banyak | `Shift` + drag di tempat kosong | |
| Putar kepingan | klik kanan | `R` |
| Lihat seluruh meja | | `0` |
| Intip gambar | | tahan `Q` |
| Hanya pinggiran | | `P` |

- **Zoom wajib enak.** Di layar 1366x625, papan 1.000 keping yang terlihat utuh membuat tiap kepingan hanya selebar 12px. Kepingan nyaman dipegang di sekitar 56px, jadi pemain akan bekerja di zoom 3 sampai 5 kali
- Zoom mengarah ke kursor. Saat menyeret kepingan ke tepi layar, meja ikut bergeser
- Peta kecil di pojok memperlihatkan seluruh meja dan posisi semua pemain
- Memilih kepingan berdasarkan **bentuk aslinya**, bukan kotak di sekelilingnya. Yang diambil adalah yang paling atas

### 7.3 Alat

Bar bawah, ikon dengan label singkat:

| Alat | Fungsi |
|---|---|
| **Pinggiran** | Kepingan yang bukan pinggiran memudar dan tidak bisa diambil. Hanya berlaku di layar sendiri |
| **Ratakan** | Kepingan lepas di layar disusun supaya tidak bertumpuk. Yang sedang dipegang orang lain tidak bergerak |
| **Nampan** | Sampai 6 nampan bersama dengan warna dan nama, misalnya "langit". Pilih banyak kepingan, lalu tarik ke nampan. Buka untuk melihat isinya |
| **Contekan** | Tutup kotak yang bisa digeser dan dibesarkan |
| **Petunjuk** | Menyorot satu kepingan dan daerah asalnya selama 4 detik. Maksimal 3 kali per puzzle, dan tercatat di rekor |
| **Meja** | 4 warna kain. Warna awal dipilih otomatis yang paling beda dari gambarnya |

### 7.4 Menempel

- Jarak menempel 22% dari ukuran kepingan, minimal 10px di layar
- Saat cocok: kepingan ditarik ke posisinya dalam 90 ms, celahnya menyala sesaat, dan berbunyi **"klik"**. Suara dan rasa ini yang membuat orang ketagihan, jadi kerjakan paling teliti
- Klik beruntun dalam 10 detik membuat nadanya naik sedikit
- Dua kelompok besar yang menyatu: bunyi lebih dalam, dan kilau berjalan di sepanjang sambungannya
- Seluruh pinggiran selesai: bingkai papan menyala keliling satu kali

---

## 8. Main bareng

- Setiap pemain adalah **tangan kecil** dengan lengan baju sewarna warna pemainnya dan nama di bawahnya. Tangannya membuka, menjepit, dan menunjuk
- Kepingan yang dipegang orang lain terangkat, dengan outline warna orang itu
- Satu kepingan hanya bisa dipegang satu orang. Yang pertama sampai ke server yang mendapatkannya. Yang kalah cepat: kepingannya lepas pelan dari tangannya
- Terputus saat memegang: kepingan turun di tempat terakhirnya
- **Tunjuk:** klik kanan di tempat kosong memberi tanda selama 3 detik, "Coba lihat sini"
- Emote tetap bisa dipakai, dan muncul di samping tangan
- Kalau satu pemain meratakan kepingan, yang lain melihat animasinya dan tidak kehilangan kepingan yang sedang dilihat

### 8.1 Pengiriman data

- Posisi tangan dan kepingan yang sedang diseret digabung dalam satu pesan, 12 kali per detik, hanya saat bergerak. Haluskan di layar penerima
- Mengambil, menaruh, menempel, dan nampan dikirim sebagai pesan pasti, dengan nomor urut
- Tampilkan gerakan sendiri langsung, tanpa menunggu server
- Perkiraan paling berat: 5 orang terus bergerak menghasilkan 216.000 pesan per jam. Pesan WebSocket masuk dihitung 20 banding 1, jadi sekitar 10.800 permintaan per jam, dari batas gratis 100.000 per hari. Tulis hasil hitungan yang sebenarnya di README
- Server tidak menghitung bentuk kepingan. Server hanya memastikan bahwa kepingan memang dipegang pengirimnya, posisinya masuk akal, dan nomor kelompoknya konsisten

---

## 9. Simpan dan lanjutkan

Puzzle 1.000 keping bisa butuh berjam-jam, jadi progres **tidak boleh hilang**.

- Simpan otomatis di browser **semua pemain** dengan IndexedDB: setiap 10 detik kalau ada perubahan, dan saat keluar. Isinya gambar, potongan, posisi, kelompok, nampan, waktu, dan pilihan mode
- Siapa pun yang punya simpanannya bisa melanjutkan di room mana pun, kapan pun. Kalau dua pemain punya versi berbeda, pakai yang progresnya paling jauh
- Maksimal 8 simpanan. Sebelum menghapus yang lama, tanya dulu
- **Unduh simpanan** menjadi satu file `.sepermainan`, dan bisa dibuka lagi. Ini penting untuk Safari, yang bisa menghapus data situs yang tidak dibuka selama seminggu. Tampilkan saran ini hanya di Safari
- Minta `navigator.storage.persist()` saat simpanan pertama dibuat

Server room bisa tertidur saat semua orang diam berpikir, dan isi memorinya hilang. Jadi simpan juga posisi kepingan di penyimpanan Durable Object, paling cepat setiap 5 detik kalau berubah. Isinya hanya posisi dan nomor, **bukan gambar**, dan dihapus otomatis 24 jam setelah room kosong. Ini bukan database pemain.

---

## 10. Waktu dan rekor

### 10.1 Waktu

- Dihitung **naik dari 0**, mulai saat kepingan pertama digerakkan
- Berhenti kalau semua pemain keluar, atau tidak ada gerakan selama 3 menit: "Masih di sana?"
- Waktu dilanjutkan dari simpanan
- Tampil kecil di atas, dan bisa disembunyikan untuk yang mau santai

### 10.2 Selesai

1. Kepingan terakhir berdenyut pelan. Musik mengecil
2. Klik. Hening setengah detik, lalu cahaya menyapu seluruh gambar mengikuti garis potongannya
3. Semua tangan bertepuk, kelopak dan kepingan kecil beterbangan
4. Gajah keluar membawa bingkai, lalu memasangnya

Layar hasil: gambar besar, waktu, dan perbandingan dengan sebelumnya, misalnya **"12 menit lebih cepat dari terakhir"**. Di bawahnya ada kontribusi yang lucu, bukan peringkat: "Delf paling banyak memasang pinggiran", "Dia pemegang kepingan terakhir".

Tombol: **Main lagi**, **Simpan gambar** (PNG dengan garis potongan, nama, dan waktu), **Pajang di lobby**, **Keluar**.

### 10.3 Papan rekor

Bentuknya buku catatan gajah. Bisa dibuka dari ruang tunggu.

- Rekor dibandingkan **hanya untuk yang setara**: gambar, jumlah keping, gaya potongan, mode, dan pilihan putar yang sama. Ada juga tab "Semua gambar" untuk jumlah keping yang sama
- Kolom: peringkat, waktu, selisih dengan percobaan sebelumnya, pemain, tanggal, dan jumlah petunjuk
- Grafik garis kecil menunjukkan waktu dari percobaan pertama sampai terakhir
- Disimpan di browser setiap pemain. Saat berada dalam satu room, catatan untuk puzzle yang sama **disamakan otomatis**, supaya semua melihat daftar yang sama
- Puzzle tidak menambah poin di papan skor lobby. Ini kerja sama

---

## 11. Gambar dan rasa

### 11.1 Loteng Gajah

| Token | Hex | Dipakai untuk |
|---|---|---|
| `meja` | `#6B4429` | kayu meja |
| `beludru` | `#2F5D50` | kain papan |
| `kertas` | `#F3E3C3` | buku rekor, label nampan |

- Meja memenuhi layar saat bermain. Di tepinya terlihat cangkir teh, gunting, dan **ujung belalai gajah** yang kadang mengintip atau menyodorkan kepingan yang jatuh
- Cahaya lampu dari kiri atas. Semua bayangan mengikuti arah yang sama
- Selama bermain, latar hampir tidak bergerak. Mata harus bebas mencari kepingan
- Hujan di jendela, musik santai, dan bunyi kayu. Bisa dimatikan terpisah

### 11.2 Kepingan

- Terasa seperti **karton tebal**: sisi terang di kiri atas, sisi gelap di kanan bawah, dan bayangan tipis
- Saat diangkat: membesar 4%, bayangannya menjauh dan melembut, dan miring sedikit mengikuti arah gerak
- Saat menyatu, garis di antara dua kepingan menipis, tapi tetap terlihat
- Di zoom jauh, sederhanakan garisnya supaya gambarnya tidak terlihat kotor

### 11.3 Tata letak bermain

```
┌──────────────────────────────────────────────────────────────┐
│ <   Starry Night · 500    ◷ 0:42:10     63%     5 pemain   ♪ │
│                                                   ┌────────┐ │
│    kepingan        ┌──────────────────┐           │contekan│ │
│      lepas         │                  │  kepingan └────────┘ │
│                    │      PAPAN       │   lepas              │
│                    │                  │                      │
│                    └──────────────────┘           ┌────────┐ │
│              kepingan lepas                       │  peta  │ │
│  Pinggiran  Ratakan  Nampan  Petunjuk  Meja       └────────┘ │
└──────────────────────────────────────────────────────────────┘
```

Bar atas 56px dan bar bawah 72px, melayang di atas meja. Keduanya memudar saat menyeret kepingan di dekatnya.

### 11.4 Yang harus dihindari

- Kepingan datar tanpa ketebalan, atau bayangan yang arahnya berbeda-beda
- Daftar kartu putih, gradasi ungu, dan emoji sebagai ikon
- Efek besar setiap kali satu kepingan terpasang. Itu terjadi ratusan kali
- Pesan yang menutupi meja

---

## 12. Teknis

- Pakai Phaser yang sudah ada, dengan WebGL. Jangan menambah mesin game baru
- Setiap kepingan dipanggang sekali ke texture atlas, lengkap dengan sisi terang dan gelapnya. Maksimal 2 halaman 4096x4096. Gambar 3.000 x 2.000 dengan 2.000 keping butuh sekitar 16 juta piksel, jadi satu halaman hampir penuh
- Bayangan memakai sprite yang sama dengan warna gelap, bukan filter blur setiap frame
- Hanya kepingan yang terlihat di layar yang digambar
- Target: 60 fps dengan 1.000 keping dan minimal 45 fps dengan 2.000 keping di laptop biasa, di Chrome dan Safari
- Aturan menempel, kelompok, waktu, dan rekor ditulis sebagai fungsi murni di `shared/puzzle/`, supaya bisa dites tanpa layar
- Ikuti kontrak game: `mount`, `pause`, `resume`, `destroy`. Dimuat hanya saat dibuka
- Buat `/dev/puzzle` (hanya di development): ganti gaya, jumlah, dan seed, lihat kepingan yang direnggangkan, dan tombol "Selesaikan sampai tersisa 5"
- Bot (`npm run bot`) bisa ikut menyusun, untuk mengetes 5 pemain

---

## 13. Tahap

| Tahap | Isi |
|---|---|
| **1** | Mesin pemotong dengan 6 gaya dan kepingan kejutan, `/dev/puzzle`, dan tesnya |
| **2** | Main sendiri sampai selesai: tumpah, drag, zoom, dua mode, alat, dan waktu |
| **3** | Rasa: tampilan kepingan, suara klik, dan layar selesai |
| **4** | Simpan dan lanjutkan |
| **5** | Main bareng sampai 5 orang |
| **6** | Gambar bawaan, 4 ilustrasi original, dan unggah sendiri |
| **7** | Gajah, ruang tunggu, Loteng Gajah, dan buku rekor |
| **8** | Pemeriksaan tampilan, tes, dan laporan |

Setelah Tahap 3 dan di Tahap 8, ambil screenshot di 1366x625, 1440x780, dan 1911x907: ruang tunggu, baru ditumpahkan, setengah jadi, zoom dekat, 5 tangan sekaligus, dan selesai. Beri nilai 1 sampai 5 untuk kejelasan, kerapian, ketebalan kepingan, dan kecocokan dengan lobby. Perbaiki yang di bawah 4, minimal 2 putaran. Simpan di `docs/visual/puzzle/`.

---

## 14. Tes yang wajib lolos

1. Setiap gaya dengan 60, 500, dan 2.000 keping, masing-masing 20 seed: jumlah luasnya sama dengan luas gambar, tidak ada tumpang tindih, dan setiap kepingan satu bentuk utuh. Bulatkan koordinat ke grid sebelum mengukur, karena library geometri bisa salah hitung tanpa itu
2. Hal yang sama dengan kepingan kejutan
3. Puzzle bisa diselesaikan otomatis dari awal sampai akhir di kedua mode
4. Kepingan hanya menempel ke tetangga aslinya, termasuk saat diputar
5. Lima bot menyusun 300 keping bersamaan dengan delay 200 ms: tidak ada kepingan hilang, kembar, atau dipegang dua orang
6. Dua orang mengambil kepingan yang sama dalam waktu yang sama: hanya satu yang mendapatkannya
7. Tutup semua tab di tengah permainan, lalu lanjutkan dari simpanan salah satu pemain: posisi, kelompok, nampan, dan waktunya sama
8. Server tertidur saat semua orang diam, lalu lanjut tanpa ada yang berubah
9. Pemain Chrome dan Safari melihat potongan yang sama persis
10. Unggah foto dari HP: arahnya benar, lokasinya terhapus, dan gambarnya tidak tersimpan di server
11. File yang bukan gambar, terlalu besar, atau rusak ditolak dengan pesan yang jelas
12. Rekor tidak pernah membandingkan mode atau jumlah keping yang berbeda
13. 1.000 keping: zoom, geser, dan drag tetap 60 fps
14. Buka dan tutup 20 kali tanpa memori yang terus bertambah
15. Semua tes game lain, lobby, dan Kubah Laut tetap lolos
