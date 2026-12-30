# PROMPT: Kode room, gerobak bunga, dan ruang rahasia "Kubah Laut"

Tiga hal baru untuk **Sepermainan**:

1. **Fondasi room:** masuk memakai kode pendek dari halaman depan, dan satu room muat sampai 5 orang
2. **Gerobak Bunga** di lobby. Bunga bisa dibawa, dikasih ke orang lain, atau disimpan
3. **Kubah Laut**, ruang rahasia untuk berdua, **tanpa password**: makan malam di dasar laut, hewan pemain musik, dansa, dan foto kami

Patokan mutu gambarnya adalah **lobby yang sekarang** dan **photobooth**. Dua-duanya sudah saya suka. Tulisan di chat dan UI tanpa em-dash.

**Jangan mengubah:** aturan dan rasa Balapan, Adu Kata, dan Photobooth. Desain hewan mesin yang sudah ada. Token warna dan font.

---

## 0. Aturan kerja

1. Kerjakan semua tahap di bagian 8 berurutan **tanpa bertanya dan tanpa berhenti**
2. Kalau ada pekerjaan yang belum di-commit, commit dulu. Beri tag `sebelum-ruang-rahasia`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara berbeda, buat versi sederhana yang jalan, catat, lalu lanjut
5. Commit setiap bagian yang jalan. **Jangan deploy, push, atau memakai layanan berbayar**
6. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` (bertanya) dan `🧛🏻‍♂ Gw` (menjawab) di `docs/ruang-rahasia-dialog.md`
7. Paling akhir, tulis `LAPORAN-RUANG-RAHASIA.md`, maksimal satu halaman: yang jadi, yang belum, dan 5 hal yang harus saya cek pertama

---

## 1. Fondasi room

### 1.1 Kode pendek

- Kode room baru menjadi **6 karakter** dari 31 huruf dan angka: tanpa `0 O 1 I L`. Ditampilkan `KM5 Y7T`
- Kode lama yang 10 karakter tidak perlu didukung. Kalau "room terakhir" masih memakai kode lama, hapus dari `localStorage`
- Pengecekan kode lewat endpoint yang hanya menjawab `ada`, `penuh`, atau `tidak ada`. **Mengecek kode tidak boleh membuat room baru**
- Batasi 10 percobaan per menit per IP dengan Rate Limiting binding. Hitungannya tidak persis, jadi server room juga membatasi sendiri

### 1.2 Halaman depan

Sekarang teman harus memakai link lengkap. Tambahkan cara masuk seperti game pada umumnya. Kalau tombol "Masuk room" sudah ada dari pekerjaan sebelumnya, tingkatkan menjadi seperti ini:

```
              Sepermainan
             (katak, animasi)

        [      Bikin room      ]     utama
        [   Masuk pakai kode   ]     sekunder
           Balik ke room terakhir     teks kecil
```

Setelah "Masuk pakai kode" ditekan, halamannya tidak berpindah. **Katak membuka papan hurufnya**, lalu muncul 6 ubin kosong, sama seperti ubin di Adu Kata:

```
        Kodenya apa?
     [K] [M] [5]  [Y] [ ] [ ]
        [ Masuk ]   Batal
```

- Ketik langsung mengisi ubin satu per satu. Backspace mundur. Huruf kecil otomatis menjadi besar
- **Tempel (paste)** menerima kode polos, kode dengan spasi, atau link lengkap
- Begitu ubin keenam terisi, langsung masuk tanpa menekan tombol
- Setiap keadaan punya tampilan sendiri:

| Keadaan | Tampilan |
|---|---|
| Mengecek | Ubin bergelombang pelan |
| Benar | Ubin berubah `mint`, katak melompat senang, lalu masuk |
| Tidak ada | Ubin bergetar sekali, tulisan "Kodenya nggak ketemu. Cek lagi ya" |
| Penuh | "Room-nya sudah penuh, isinya 5 orang" |
| Terlalu sering mencoba | "Pelan-pelan, coba lagi sebentar" |

- Link `?room=KODE` tetap berfungsi seperti sekarang
- Di lobby, kode tampil besar. Klik kodenya untuk menyalin kode, dan tombol di sampingnya untuk menyalin link

### 1.3 Satu room, maksimal 5 orang

Puzzle (file berikutnya) dimainkan sampai 5 orang, jadi room harus muat 5. Bagian lain menyesuaikan:

| Tempat | Kapasitas |
|---|---|
| Lobby | 5 |
| Balapan, Adu Kata, Photobooth | 2, seperti sekarang. Siapa yang memasukkan koin duluan |
| Kubah Laut | 2 |
| Puzzle | 1 sampai 5 |

- Cari semua code yang menganggap lawan cuma satu orang ("pasangan"), lalu ubah menjadi daftar pemain. Tulis tesnya **sebelum** mengubah
- Mesin yang sedang dipakai berdua menampilkan "Lagi dipakai Delf dan Dia" untuk orang ketiga. Dia tetap bebas di lobby
- Papan skor menampilkan semua nama, maksimal 5 baris, diurutkan dari poin tertinggi. Kalau hanya dua orang, tampilannya tetap seperti sekarang
- Papan nama ruangan: satu nama, "Delf & Dia", atau "Delf, Dia, +2"
- Chip kiri atas: "Sendirian dulu", "Berdua", "Bertiga", dan seterusnya
- Setiap pemain punya warna nama sendiri yang sama di semua tempat, termasuk kursor di puzzle: `tomat`, `kunyit`, hijau `#2E7D5B`, biru `#2B6CB0`, dan ungu `#7A4E9E`

---

## 2. Barang yang bisa dibawa

Satu sistem untuk bunga **dan** minuman. Jangan membuat dua sistem terpisah.

### 2.1 Aturan

- Satu orang membawa **satu barang**. Mengambil yang baru otomatis menyimpan yang lama
- Barang terlihat di tangan karakter dari semua arah jalan, dan orang lain juga melihatnya
- Barang tetap dipegang sampai dikasih atau disimpan. Hapus batas waktu 30 detik pada minuman
- Barang ikut terbawa ke Kubah Laut
- Kalau sedang bergandengan, barang berpindah ke tangan sebelah luar

### 2.2 Tombol

| Aksi | Keyboard | HP | Kapan muncul |
|---|---|---|---|
| Ambil | `E` | tombol aksi | dekat gerobak atau mesin minuman |
| **Kasih** | `F` | tombol "Kasih" | membawa barang, dan ada orang dalam jarak 1,5 badan |
| **Terima** | `F` | tombol "Terima" | ada yang menawari |
| **Simpan** | `X` | tombol "Simpan" | sedang membawa barang |

Periksa dulu tombol yang sudah dipakai di lobby. Kalau bentrok, pilih tombol lain yang kosong dan catat di laporan.

**Simpan** hanya nama yang lebih enak dari "buang". Barangnya hilang, dan tidak masuk ke tas atau daftar mana pun. Animasinya: karakter memasukkan barang ke balik bajunya, ditepuk dua kali, lalu muncul kilau kecil. Jangan pernah memakai kata "buang" di UI.

### 2.3 Memberi

1. Penawar mengulurkan tangan. Di atas kepala penerima muncul balon berisi gambar barangnya
2. Penerima punya waktu 8 detik. Menerima: barang melayang ke tangannya. Diam atau menjauh: penawar menarik tangannya, tanpa pesan yang menyedihkan
3. Kalau penerima sedang membawa barang, keduanya **bertukar**
4. Kalau ada beberapa orang di dekatnya, pilih yang paling dekat dengan arah hadap. Lingkaran tipis di kakinya menunjukkan siapa yang akan diberi

| Diberi | Reaksi |
|---|---|
| Bunga | Pipi penerima memerah, kelopak beterbangan, satu hati kecil |
| Buket | Penerima berputar sekali, hujan kelopak selama 2 detik |
| Minuman | Penerima menyeruput sekali, lalu tersenyum |

Server yang memutuskan siapa pemegang barang, supaya satu bunga tidak pernah ada di dua tangan.

---

## 3. Gerobak Bunga

### 3.1 Letak

- **Mesin minuman pindah** dari dinding kanan ke area kosong di kanan bawah, di atas keset dan tombol emote
- **Gerobak Bunga** berdiri di sebelahnya. Dua-duanya menjadi "pojok jajan" dengan satu karpet kecil
- Tempat lama mesin minuman di dinding kanan dipakai **pintu ruang rahasia** (bagian 4)
- Aturan lobby tetap berlaku: semua terlihat dalam satu layar di 1366x625 dan 1911x907, tidak ada yang terpotong, tombol tidak menutupi benda, dan semua tempat bisa dicapai

### 3.2 Bentuk

Gerobak kayu kecil beroda dua dengan atap kain belang `permen` dan `susu`. Ember-ember berisi bunga dengan tinggi berbeda, dan papan tulis kecil bertuliskan "Ambil aja".

Penjualnya **lebah gendut bernama Melati**, memakai celemek. Dia tidur di atas bunga matahari, bangun saat didekati, dan bergumam pelan sambil merapikan bunga.

### 3.3 Mengambil

Tekan `E`, lalu gerobaknya membesar menjadi panel kecil berisi 7 pilihan. Pilih dengan panah, angka 1 sampai 7, atau klik:

| Bunga | Kalimat kecil di bawahnya |
|---|---|
| Mawar merah | "Yang ini klasik" |
| Tulip merah muda | "Buat yang lagi kangen" |
| Bunga matahari | "Buat yang bikin hari cerah" |
| Lavender | "Buat yang capek hari ini" |
| Daisy | "Buat yang bikin ketawa" |
| Melati | "Wangi, kayak yang dikasih" |
| **Buket campur** | "Kalau satu nggak cukup" |

Setiap bunga dikenali dari siluetnya, bukan hanya warnanya, dan tetap jelas saat dipegang karakter.

---

## 4. Pintu rahasia

### 4.1 Bentuk

**Pintu palka kapal selam** yang bulat, dari logam `kunyit` dengan roda pemutar, menempel di dinding kanan. Lewat jendela bundarnya terlihat air biru gelap dan gelembung. Cahaya air bergerak pelan di lantai depannya.

Penjaganya **gurita kecil bernama Guri**. Yang terlihat biasanya cuma satu matanya di jendela. Saat didekati, dia menempelkan muka ke kaca dan mengembunkannya.

### 4.2 Masuk

**Tidak ada password.** Siapa pun di room boleh masuk, maksimal 2 orang sekaligus.

Tekan `E`, lalu Guri memberi hormat dengan delapan tangannya, roda berputar, palka terbuka, dan cahaya biru keluar.

| Keadaan | Reaksi |
|---|---|
| Kosong atau baru satu orang | Pintu langsung terbuka |
| Sudah ada dua orang | Guri menempelkan satu tangan ke mulutnya, "Sst, lagi pada dinner". Pintu tetap tertutup |
| Salah satu keluar | Jendelanya menyala lagi, tanda sudah bisa dimasuki |

### 4.3 File pribadi

Walaupun tidak ada password, foto kami tidak boleh bisa dibuka lewat alamat langsung:

- File pribadi hanya dilayani di `/rahasia/*`, dengan `run_worker_first: ["/rahasia/*"]`
- Saat pemain masuk Kubah Laut, server room memberi tiket acak sekali pakai lewat WebSocket. App menukarnya **otomatis** lewat `POST /api/kubah/masuk`, dan jawabannya memasang cookie `HttpOnly`, `Secure`, `SameSite=Strict` yang berlaku 12 jam. Di `localhost`, `Secure` boleh dimatikan
- Tanda masuk disimpan di Durable Object room, jadi **tidak ada secret yang perlu saya pasang**
- Tanpa tanda masuk, jawabannya 404. Respons memakai `Cache-Control: private, no-store`
- Pesan untuk Kubah Laut hanya diterima dari dua orang yang sedang di dalam

### 4.4 Foto kami

- Cari file `GAMBARR.jpg` di folder project. **Itu foto pribadi**
- Pindahkan ke folder `privat/`, lalu masukkan `privat/` ke `.gitignore`. Pastikan file itu tidak ada di `public/`, di git, atau di hasil build selain `/rahasia/`
- Kalau ternyata sudah pernah ikut commit, keluarkan dari git, lalu tulis dengan jelas di bagian atas laporan supaya saya bisa memutuskan soal riwayatnya
- Script build membuat salinan WebP maksimal 1400px dan **menghapus metadata**, termasuk lokasi
- Tampilkan fotonya apa adanya. Jangan mengubah, menggambar ulang, atau memotong wajah
- Kalau filenya tidak ada, tampilkan pigura "Fotonya nyusul" dan lanjutkan pekerjaan

---

## 5. Kubah Laut

### 5.1 Suasana

Restoran kecil untuk dua orang di dalam **kubah kaca di dasar laut, malam hari**. Cahaya bulan turun dari permukaan. Di luar kaca ada taman karang yang menyala, ikan-ikan kecil, dan ubur-ubur yang melayang seperti lampion.

Saat masuk: karakter naik gelembung besar dan turun perlahan melewati ikan, sekitar 2,5 detik. Bisa dilewati dengan klik.

| Token | Hex | Dipakai untuk |
|---|---|---|
| `palung` | `#0D2440` | laut terjauh |
| `laut` | `#17496B` | laut dekat kaca dan lantai |
| `biolum` | `#7FE3E0` | karang, ubur-ubur, dan garis cahaya |
| `koral` | `#FF8C7A` | karang, kain, dan bunga |
| `lilin` | `#FFD58A` | cahaya meja dan lampu |

- Teks di atas `palung` dan `laut` memakai `susu`. Teks di atas `biolum`, `koral`, dan `lilin` memakai `tinta`
- **Dua sumber cahaya saja:** `lilin` yang hangat dari meja, dan `biolum` yang dingin dari luar. Meja makan selalu menjadi titik paling terang
- Outline, bentuk, dan karakternya tetap gaya Sepermainan. Yang berbeda hanya suasananya

### 5.2 Denah

```
┌──────────────────────────────────────────────────────────┐
│      ~  kubah kaca, laut malam, bulan, ubur-ubur  ~      │
│   [lukisan]      [ FOTO KAMI ]      [lukisan] [lukisan]  │
│                                                          │
│  KUARTET KARANG                            BANGKU KACA   │
│  (panggung kerang)      MEJA MAKAN         (lihat laut)  │
│                       kursi  O  kursi                    │
│                                                          │
│   botol pesan      LANTAI DANSA mutiara     periskop     │
│                                                          │
│                       palka keluar                       │
└──────────────────────────────────────────────────────────┘
```

- Seluruh ruangan terlihat dalam satu layar di 1366x625 dan 1911x907
- Karakter 25% lebih besar daripada di lobby, supaya ekspresinya terlihat
- Tombol UI seminimal mungkin. Setelah 5 detik diam, semuanya memudar

### 5.3 Dinding

- **Foto kami** di tengah, paling besar, dalam pigura kerang dan mutiara dengan lampu kecil di atasnya
- **Tiga lukisan** domain publik, dalam pigura gaya kita:
  1. *Starry Night Over the Rhône*, Vincent van Gogh, 1888
  2. *The Great Wave off Kanagawa*, Katsushika Hokusai, sekitar 1831
  3. *The Kiss*, Gustav Klimt, 1908
- Ambil dari koleksi akses terbuka museum (The Met, Art Institute of Chicago) atau Wikimedia Commons yang berstatus domain publik. Maksimal 2000px. Catat sumbernya di `CREDITS.md`
- Klik foto atau lukisan: kamera mendekat sampai memenuhi layar, dengan judul, pelukis, dan tahunnya

---

## 6. Yang bisa dilakukan di dalam

Semua kegiatan **bisa dimulai sendirian**, tapi paling seru berdua. Tidak ada skor, tidak ada kalah, dan tidak ada yang bisa gagal.

### 6.1 Makan malam

1. Dua-duanya duduk. Lilin menyala dan kamera mendekat pelan ke meja
2. **Pelayan ikan buntal** membawa buku menu. Masing-masing memilih satu makanan dan satu minuman, dan pilihan lawan terlihat
3. Makanan datang di bawah tudung saji, lalu dibuka bersamaan. Kalau dua-duanya memesan hal yang sama: "Wah, samaan"
4. Aksi di meja:

| Aksi | Yang terjadi |
|---|---|
| Makan | Satu suap, isi piring berkurang, maksimal 6 suap |
| **Suapin** | Sendok menyeberang meja. Pasangan membuka mulut kalau menerima |
| **Cheers** | Dua-duanya menekan dalam 1,5 detik. Gelas beradu, dan ubur-ubur di luar menyala bersama |
| Taruh bunga | Bunga yang dibawa masuk ke vas di meja, dan tetap di sana sampai room ditutup |

Menu, minimal 10 makanan yang akrab: nasi goreng, sate, bakso, indomie telur, steak, sushi, pasta, pizza, martabak, dan es krim. Semua digambar dengan gaya yang sama.

### 6.2 Kuartet Karang

Empat hewan di panggung kerang. Semuanya desain original:

| Hewan | Alat | Tingkah |
|---|---|---|
| **Kepiting** | Biola | Penggeseknya dipegang capit. Matanya merem saat nada tinggi |
| Anjing laut | Cello | Mengantuk, tapi nadanya selalu tepat |
| Ubur-ubur | Harpa | Senarnya adalah tentakelnya sendiri |
| Ikan badut | Triangle | Hanya memukul sekali tiap beberapa bar, dan bangga sekali |

- Gerakan mereka mengikuti nada, bukan animasi berulang yang asal
- Klik hewan: dia solo sebentar. Klik kepiting 5 kali: dia bermain sangat cepat sampai berasap
- Papan lagu berisi 4 karya yang komposisinya sudah domain publik: *Je te veux* (Satie), *Clair de lune* (Debussy), *Salut d'amour* (Elgar), dan *Canon in D* (Pachelbel)
- Buat musiknya sendiri dari not dan sampel alat musik CC0, misalnya VSCO 2 Community Edition. Atau pakai rekaman yang **jelas** domain publik atau CC0. Domain publiknya lagu tidak otomatis berlaku untuk rekamannya. Catat semuanya di `CREDITS.md`
- Biola dari synth mentah terdengar jelek. Kalau sampelnya tidak bisa didapat, pakai suara harpa atau kotak musik yang lembut

### 6.3 Dansa

Berdiri di lantai mutiara dan ajak pasangan. Setelah dia menerima, keduanya berpegangan dan musik berganti waltz.

- Di setiap ketukan muncul jejak kaki yang menyala dengan arah panah. Tekan panahnya sesuai irama
- Kalau **dua-duanya** tepat, garis cahaya di lantai menyambung. Enam kali menyambung: putaran. Dua belas kali: karakter diangkat, dan paus melintas di atas kubah
- Terlambat atau salah: kakinya terinjak sedikit, keduanya tertawa, lalu lanjut. Tidak ada tulisan "Miss"
- Tersedia "Dansa santai" tanpa panah: tinggal bergerak bersama
- Irama dihitung dari jam audio, toleransi 180 ms, dan dinilai di laptop masing-masing supaya jarak jauh tidak merusaknya

### 6.4 Kartu Ngobrol

Tumpukan kartu di meja. Tarik satu, dua-duanya membacanya, lalu bergantian menjawab dengan mengobrol langsung. Tiga tumpukan: **Ringan**, **Kenangan**, dan **Dalam**.

- Minimal 25 kartu per tumpukan, ditulis sendiri dalam bahasa Indonesia sehari-hari. **Jangan menyalin** daftar pertanyaan terkenal
- Contoh rasa: "Kebiasaan kecil gw yang diam-diam lu suka?", "Kalau besok libur mendadak, kita ngapain?"
- Hindari topik yang bisa memicu pertengkaran: mantan, uang, dan membanding-bandingkan

### 6.5 Pesan dalam Botol

Tulis pesan maksimal 300 huruf di kertas, gulung, masukkan ke botol, lalu lempar. Botolnya mengapung ke arah pasangan. Dia membukanya sendiri.

- Pesan hanya lewat server dan **tidak disimpan**. Penerima bisa menyimpannya sebagai gambar PNG
- Tampilkan selalu sebagai teks biasa, tidak pernah sebagai HTML

### 6.6 Ubur-ubur Harapan

Tulis satu harapan pendek, maksimal 60 huruf. Harapannya masuk ke ubur-ubur yang menyala, lalu naik melewati kaca sampai ke permukaan. Setelah berdua melepas ubur-ubur, seluruh taman karang menyala selama 10 detik.

### 6.7 Bangku Kaca dan foto

- **Duduk menyender** berdua di bangku. UI hilang, musik mengecil, dan kamera menjauh sampai laut memenuhi layar. Kadang lewat penyu, pari manta, atau paus
- **Foto malam ini:** kamera tua di dekat bangku mengambil gambar ruangan dan karakter kami dengan bingkai Polaroid, nama, dan tanggal. Hasilnya PNG, dan bisa dipajang di dinding foto lobby

### 6.8 Periskop: ganti pemandangan

Putar periskop untuk mengganti pemandangan di luar kubah. Furnitur dan kegiatannya tetap sama:

1. **Dasar Laut** (utama)
2. **Puncak Malam:** bukit di atas lampu kota, langit penuh bintang, sesekali bintang jatuh

Kerjakan yang kedua paling akhir. Yang pertama harus sempurna dulu.

### 6.9 Tanggal kami

File `privat/kami.json` berisi `{ "tanggalJadian": "" }`. Kalau saya isi, muncul ukiran kecil di bawah foto: "Hari ke-512". Kalau kosong, jangan tampilkan apa pun.

---

## 7. Suara dan teknis

- Pakai sistem suara yang sudah ada. Di Kubah Laut, semua suara diberi gema tipis, dan ada suara laut yang sangat pelan
- Kubah Laut dimuat hanya saat pintunya dibuka. Ukuran tambahan di bawah 6 MB, termasuk musik
- 60 fps di laptop biasa. Lapisan laut yang diam digambar sekali, lalu dipakai ulang
- Hormati `prefers-reduced-motion`
- Kalau salah satu terputus, kursinya tetap ditahan selama 60 detik
- Aturan barang, tempat duduk, dan ajakan ditulis sebagai fungsi murni di `shared/`, supaya bisa dites
- Di HP, lobby dan barang tetap bisa dipakai. Kubah Laut boleh memakai kamera yang mengikuti karakter

---

## 8. Tahap

| Tahap | Isi |
|---|---|
| **1** | Tes untuk room 2 orang yang sekarang, lalu ubah menjadi 5 orang |
| **2** | Kode 6 huruf dan halaman depan |
| **3** | Barang yang dibawa, Gerobak Bunga, dan pindahnya mesin minuman |
| **4** | Pintu dan keamanan foto |
| **5** | Kubah Laut: ruangan, foto, lukisan, dan makan malam |
| **6** | Kuartet Karang dan dansa |
| **7** | Kartu Ngobrol, botol, ubur-ubur, bangku, dan foto |
| **8** | Puncak Malam, pemeriksaan tampilan, tes, dan laporan |

Di Tahap 8, ambil screenshot halaman depan, lobby, dan Kubah Laut di 1366x625, 1440x780, dan 1911x907. Beri nilai 1 sampai 5 untuk kejelasan, kerapian, kehangatan, dan kecocokan dengan lobby. Perbaiki yang di bawah 4, minimal 2 putaran. Simpan di `docs/visual/ruang-rahasia/`. **Screenshot yang memuat foto kami disimpan di `privat/`**, bukan di `docs/`.

---

## 9. Tes yang wajib lolos

1. Lima orang masuk satu room. Orang keenam melihat "penuh"
2. Kode salah, kode penuh, kode dengan spasi, dan link lengkap semuanya benar. Mengecek kode tidak membuat room
3. Dua orang mengambil dan menerima bunga bersamaan: jumlah bunganya selalu benar
4. Simpan menghilangkan barang di semua layar
5. Membuka `/rahasia/` dan alamat foto lewat link langsung atau jendela Incognito, tanpa masuk Kubah Laut, menghasilkan 404
6. Foto dan isi `privat/` tidak ada di git dan tidak ada di file JavaScript hasil build
7. Pintu terbuka tanpa mengetik apa pun, dan app berjalan tanpa secret tambahan
8. Refresh di dalam Kubah Laut mengembalikan pemain ke kursinya
9. Orang ketiga tidak bisa masuk Kubah Laut, dan tidak menerima pesan apa pun dari dalamnya
10. Isi botol, harapan, dan nama yang memuat kode HTML tampil sebagai teks biasa
11. Dansa tetap enak dengan delay 200 ms
12. Masuk dan keluar Kubah Laut 20 kali tanpa memori yang terus bertambah
13. Semua tes Balapan, Adu Kata, dan Photobooth tetap lolos dengan 2 orang, dan tidak rusak saat ada 5 orang di room
