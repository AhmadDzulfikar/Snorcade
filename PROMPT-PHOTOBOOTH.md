# PROMPT: Photobooth "Mulut Kuda Nil"

Sekarang kita buat mesin Photobooth (kuda nil). File ini menggantikan bagian 8.2 di `SPEC-ARCADE.md`. Tulisan di chat dan UI tanpa em-dash.

**Jangan mengubah balapan, lobby, atau suara yang sudah ada**, kecuali tombol di kuda nil dan dinding foto.

---

## 0. Aturan kerja: saya sedang tidur

**Kerjakan semuanya sampai selesai tanpa menunggu saya.** Jangan bertanya, jangan meminta persetujuan, dan jangan berhenti di antara tahap. File ini sudah lengkap dan mengalahkan file lain untuk urusan photobooth.

1. Kalau ada pekerjaan balapan yang belum di-commit: selesaikan yang sedang berjalan, jalankan tesnya, commit, lalu beri tag `sebelum-photobooth`
2. Kerjakan tahap di bagian 13 sesuai urutannya. Urutan itu sengaja mendahulukan yang paling penting, supaya tetap ada hasil kalau waktunya habis
3. Kalau ada yang kurang jelas: pilih opsi paling sederhana dan aman, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara yang berbeda: catat, buat versi sederhana yang tetap jalan, lalu kerjakan bagian lain
5. Kalau butuh sesuatu yang hanya bisa saya lakukan (kamera asli, MacBook, akun, pembayaran): siapkan semuanya, catat, lalu lanjut
6. Commit setiap bagian yang sudah jalan dan lolos tes. Jangan pernah meninggalkan project dalam keadaan rusak
7. Setelah setiap tahap, buka hasilnya di browser, ambil screenshot, dan nilai sendiri dengan jujur sebelum lanjut
8. **Jangan** deploy, push, memakai layanan berbayar, menghapus file di luar project, atau mengubah pengaturan akun
9. Tulis penjelasan singkat tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` (bertanya) dan `🧛🏻‍♂ Gw` (menjawab) di `docs/photobooth-dialog.md`, supaya saya bisa belajar besok pagi

Kalau sesi terputus lalu berjalan lagi: baca file ini dan `PROGRESS.md`, lalu lanjutkan dari yang terakhir.

Paling akhir, tulis `LAPORAN-PAGI.md`, maksimal satu halaman:

- Cara menjalankan dan perintah deploy yang tepat
- Yang sudah jadi, yang gagal, dan yang masih versi sederhana
- Yang belum bisa dites tanpa kamera asli atau MacBook
- 5 hal yang harus saya cek pertama
- Keputusan yang kamu ambil sendiri

---

## 1. Gambaran

- Hanya untuk **laptop**. Target: Windows dengan Chrome, dan MacBook dengan Chrome atau Safari
- Tetap **satu website dan satu deploy** dengan Snorcade. Semua file photobooth dimuat hanya saat mesinnya dibuka
- Tanpa login, tanpa pembayaran, tanpa watermark, tanpa batas waktu
- **Foto tidak pernah disimpan di server**

Alurnya terinspirasi dari website photobooth yang saya coba. Yang dipakai hanya ide fiturnya. **Jangan menyalin** logo, frame, background, ilustrasi, ikon, teks, atau tampilan dari website mana pun. Semua gambar harus original dengan gaya Snorcade.

---

## 2. Alur

```
Kuda nil di lobby
  └─ Pilih: Satu laptop | Dua laptop
       ├─ Satu laptop → isi nama (nama kedua opsional)
       └─ Dua laptop → halaman kode room → tunggu berdua masuk
  → Cek kamera
  → Pilih frame dan latar   (dua laptop: ada suit)
  → Studio: atur cahaya, posisi, efek
  → Foto satu per satu
  → Hasil keluar dari mulut kuda nil
  → Download PNG | Foto ulang | Pajang di dinding
```

### 2.1 Pilihan perangkat

- Dua kartu bergambar: **"Satu laptop"** (sendiri atau berdua di depan satu kamera) dan **"Dua laptop"** (masing-masing pakai laptopnya, walaupun berjauhan)
- "Satu laptop" tidak butuh dua koin dan bisa dipakai saat pasangan offline
- "Dua laptop" membuka **halaman kode room**:
  - Kode room besar di tengah dengan tombol salin, link ajakan dengan tombol "Salin link", dan tombol "Keluar"
  - Dua kotak pemain: "✓ Delf, sudah di room" dan "Nunggu pasangan...". Status berubah langsung tanpa refresh
  - Tombol "Siapin kamera" terkunci sampai dua-duanya masuk
  - **Kodenya sama dengan kode room Snorcade yang sedang aktif**, jadi tidak ada dua sistem room. Kalau kami sudah satu room di lobby, dua kotak langsung tercentang dan bisa langsung lanjut
  - Link ajakan langsung membawa pasangan ke photobooth, bukan ke lobby. Kalau dia belum punya karakter, cukup isi nama dulu
  - Kolom kecil "Punya kode?" untuk masuk ke room lain
  - Orang ketiga melihat "Room-nya sudah penuh"

### 2.2 Nama

- Otomatis terisi dari nama karakter, dan bisa diubah. Maksimal 14 huruf
- Satu laptop: kolom **"Nama kamu"** wajib, dan **"Nama pasangan"** opsional. **Tidak ada halaman pilihan 1 orang atau 2 orang**
- Nama tercetak di frame. Satu nama: "Delf". Dua nama: "Delf ♥ [nama pasangan]". Hati digambar dalam SVG, dan teks mengecil otomatis supaya selalu muat

### 2.3 Kalau dibuka di HP

Tampilkan "Photobooth cuma bisa dibuka di laptop", dengan tombol kembali ke lobby. Fitur lain tetap jalan di HP.

---

## 3. Desain

### 3.1 Acuan

**Acuan gayanya adalah project ini sendiri.** Sebelum menggambar apa pun, jalankan lobby, waiting room, wardrobe, dan balapan, ambil screenshot, lalu catat di `docs/photobooth-desain.md`: tebal outline, bentuk sudut, bayangan tombol, cara mewarnai, dan bentuk mata hewan. Photobooth harus terasa dibuat oleh orang yang sama.

Hindari tampilan jendela komputer retro, latar kertas kotak-kotak, dan font pixel. Itu ciri website lain, bukan Snorcade.

### 3.2 Warna

Pakai token yang sudah ada: `krem`, `susu`, `tinta`, `abu`, `karpet`, `tomat`, `kunyit`, `mint`, `permen`. Tambah dua token khusus photobooth:

| Token | Hex | Dipakai untuk |
|---|---|---|
| `lidah` | `#C2476B` | tirai lidah, lantai mulut (teks putih) |
| `gusi` | `#8E2F4E` | bagian dalam yang gelap, bayangan (teks putih) |

- Halaman sebelum studio: ramai dan pink, di dalam mulut kuda nil
- **Studio: tenang.** Latar halaman `krem`, panel `susu`, area di sekitar preview `tinta`. Pink hanya muncul di aksen kecil, supaya warna kulit di foto tidak terpengaruh
- Satu tombol `tomat` per layar, untuk aksi utama

### 3.3 Halaman demi halaman

| Halaman | Gambaran |
|---|---|
| Pilih perangkat | Kita berdiri di dalam mulut. Gigi besar membingkai atas dan bawah, tirai lidah di kiri dan kanan. Dua kartu besar: satu kuda nil dengan satu kamera, dan dua kuda nil yang saling melambai dari dua laptop |
| Kode room | Kode dicetak di **tiket besar** yang keluar dari sela gigi. Dua kursi kosong di bawahnya. Saat pemain masuk, karakternya duduk di kursi |
| Cek kamera | Preview berbentuk cermin rias dengan lampu bulat. Lampunya menyala satu per satu setiap kali pengecekan berhasil |
| Frame dan latar | Preview besar di kiri. Di kanan, dua rak: rak frame dan rak latar, dengan gambar kecil yang jelas |
| Suit | Dua tangan kartun besar saling berhadapan. Kuda nil jadi wasit |
| Studio | Lihat 3.4 |
| Hasil | Kuda nil besar di tengah, dengan mulut di garis sepertiga atas layar, supaya strip punya ruang untuk turun |

### 3.4 Tata letak studio

```
┌──────────────────────────────────────────────────────────────┐
│ ←   Lidah Kuda Nil · Teras Hujan        ● Bagus   🔊   Keluar │
├───────────────────────────────────────┬──────────────────────┤
│                                       │ [ Atur ] [ Efek ]    │
│                                       │                      │
│            PREVIEW                    │ Rapikan otomatis     │
│      (sekitar 70% lebar)              │ Terang     ──●────   │
│                                 ┌───┐ │ Kontras    ────●──   │
│                                 │ 1 │ │ Hangat     ───●───   │
│                                 │ 2 │ │ Zoom       ─────●─   │
│                                 │ 3 │ │ ...                  │
│                                 └───┘ │                      │
├───────────────────────────────────────┴──────────────────────┤
│ Kamera ▾   Mirror   Jungkir   Mic            [  ● JEPRET  ]  │
└──────────────────────────────────────────────────────────────┘
```

- Ikon di gambar ini hanya contoh posisi. Gambar ikonnya sendiri dalam SVG, bukan emoji
- Panel kanan memakai dua tab, supaya tidak penuh
- Mini frame melayang di pojok preview dan bisa dipindahkan ke kiri atau kanan
- Tombol Jepret selalu paling mencolok. Saat countdown, panel meredup

### 3.5 Bentuk dan gerak

- Tombol gemuk dengan outline `tinta` dan bayangan bawah tebal, yang turun saat ditekan
- Setiap kontrol punya tampilan normal, disentuh, ditekan, fokus keyboard, aktif, dan mati
- Masuk photobooth: mulut kuda nil membuka, kamera maju, tirai lidah tersibak. Total 1,2 detik dan hanya penuh di kunjungan pertama
- Gerakan lain 150 sampai 250 ms. Tidak ada hiasan yang bergerak terus di dekat preview

---

## 4. Cek kamera

- Kamera **mati** sampai tombol "Nyalain kamera" ditekan, dengan penjelasan singkat sebelum izin diminta
- Setelah aktif: preview, pilihan kamera, dan tombol Mirror
- Tiga pengecekan otomatis: kamera aktif, wajah terlihat, dan cahaya cukup. Kalau gelap, beri saran seperti "Coba hadap jendela atau nyalain lampu di depan muka"
- **Jumlah orang dideteksi otomatis** dengan model deteksi wajah yang ringan. Tidak perlu memilih mode
  - Dua nama diisi, tapi baru satu wajah terlihat: "Ajak dia masuk frame dong"
  - Dua wajah, tapi salah satunya terpotong: "Rapat dikit, muka kalian belum muat"
  - Satu nama diisi, tapi ada dua wajah: tawarkan menambah nama kedua
  - Semua ini hanya saran dan tidak pernah menghalangi
- Tombol "Sip, lanjut" aktif setelah kamera jalan. Cahaya kurang hanya peringatan, tidak menghalangi
- Tangani: izin ditolak, kamera dipakai app lain, tidak ada kamera, dan kamera dicabut. Setiap kasus punya cara memperbaikinya untuk Chrome dan Safari

---

## 5. Memisahkan orang dari latar

- Pakai **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision`). Semua diproses di laptop masing-masing
- Simpan model dan file WASM di project sendiri. Tampilkan **satu progress bar yang jujur** dengan ukuran download, misalnya "Menyiapkan studio, 18 dari 32 MB". Cache supaya kunjungan berikutnya cepat
- Tidak ada satu file yang melebihi 25 MB, karena itu batas Cloudflare
- Bandingkan model selfie biasa dan model multiclass untuk rambut dan **kerudung**. Pilih yang tepinya paling rapi
- Ada laporan bug bahwa model multiclass bisa kacau di Safari dengan GPU. Uji hasil mask saat mulai. Kalau tidak masuk akal, pindah ke CPU atau model selfie biasa secara otomatis
- Haluskan tepi antar frame supaya tidak berkedip, dan hilangkan sisa warna latar lama di pinggir rambut
- Preview memakai mask cepat. Saat foto diambil, hitung ulang mask yang lebih rapi dari frame resolusi penuh
- Dua orang di satu kamera harus sama-sama terpotong rapi, termasuk saat berpelukan, bersandar, atau tangannya saling menutupi. Jangan sampai salah satunya hilang
- Tidak boleh ada bayangan abu-abu buram di pinggir rambut, seperti yang saya lihat di website lain
- Kalau laptop berat: turunkan resolusi pemrosesan dulu, bukan resolusi foto
- "Hapus latar" bisa dimatikan. Latar asli kamera tetap boleh dipakai di mode satu laptop

---

## 6. Frame dan latar

Halaman ini berisi preview besar, panel **Frame**, dan panel **Latar**. Pilihan langsung terlihat di preview.

### 6.1 Frame

Buat 16 frame original dalam bentuk SVG:

| Bentuk | Ukuran PNG | Frame |
|---|---|---|
| Strip, 4 foto | 1200 x 3600 | Karpet Arcade, Lidah Kuda Nil, Tiket Bioskop, Taman Kapuk, Roll Film, Surat Cinta |
| Lebar, 3 foto | 3600 x 1200 | Arena Tempurung, Kereta Malam, Warung Kopi, Pantai Sore |
| Grid, 4 foto | 2400 x 2400 | Kotak Bekal, Majalah Remaja, Stiker Buku Tulis, Batik Modern |
| Tunggal, 1 foto | 2400 x 3000 | Polos Klasik, Sampul Album |

Arahan tiap frame:

| Frame | Bentuk dan hiasan |
|---|---|
| Karpet Arcade | Dasar `karpet` dengan konfeti geometris. Koin besar di sudut, nama di papan skor |
| Lidah Kuda Nil | Seluruh strip adalah lidah yang menjulur, ujungnya membulat. Gigi di atas, nama di ujung lidah |
| Tiket Bioskop | Tepi kiri dan kanan bergerigi, garis sobekan di antara foto, nomor kursi memakai tanggal |
| Taman Kapuk | Tepi awan yang tidak rata. Kelinci dan bunga mengintip dari belakang foto |
| Roll Film | Hitam hangat dengan lubang film. Catatan tangan putih di pinggirnya |
| Surat Cinta | Amplop terbuka, foto seperti kartu yang keluar. Segel lilin dan perangko berisi inisial |
| Arena Tempurung | Tepi lintasan `tomat` dan `krem`. Kart kecil melewati sudut, nama di bendera finish |
| Kereta Malam | Tiga foto menjadi tiga jendela gerbong. Bulan di luar, nama di papan tujuan |
| Warung Kopi | Spanduk warung di atas. Bekas gelas kopi dan kerupuk di sudut |
| Pantai Sore | Pasir di bawah dan ombak melintas di depan tepi foto. Nama ditulis di pasir |
| Kotak Bekal | Empat sekat kotak bekal dengan ukuran sedikit berbeda. Sosis gurita dan nasi berbentuk hewan |
| Majalah Remaja | Sampul majalah dengan judul buatan sendiri. Foto miring dan stiker harga |
| Stiker Buku Tulis | Kertas bergaris, selotip, coretan pulpen, dan stiker hewan Snorcade |
| Batik Modern | Motif batik buatan sendiri yang disederhanakan, dua warna, rapi dan elegan |
| Polos Klasik | Putih gading dengan ruang bawah lebar. Nama tulisan tangan, tanpa hiasan lain |
| Sampul Album | Judul besar, daftar "lagu" berisi momen kami, dan stiker bulat |

- Setiap frame harus bisa dikenali **dari siluetnya saja**. Jangan hanya mengganti warna
- Hiasan boleh sedikit menimpa foto, tapi tidak boleh menutupi area muka
- Ada tempat untuk nama dan tanggal. Tanggal bisa dimatikan
- Setiap frame dijelaskan lewat satu file data: ukuran, posisi foto, rasio, posisi teks, dan lapisan hiasan. Menambah frame baru tidak perlu mengubah code

### 6.2 Latar

| Kategori | Isi |
|---|---|
| **Snorcade** | Lobby, Dalam Mulut Kuda Nil, Pulau Tempurung, Ruang Koin |
| **Ilustrasi** | Teras Hujan, Kebun Teh, Angkringan Malam, Gerbong Kereta, Festival Lampion, Kasur di Awan |
| **Nyata** | Studio Tirai, Kafe, Stasiun Tua, Perpustakaan, Taman Kota, Atap Gedung Malam |
| **Polos** | 6 warna dengan bayangan studio, dan pemilih warna bebas |
| **Punya kita** | Foto dari laptop sendiri, misalnya tempat yang pernah kami datangi |

Arahan latar ilustrasi:

| Latar | Isi dan cahaya |
|---|---|
| Lobby | Lobby kita dilihat dari depan. Katak dan kura-kura tidur di kejauhan |
| Dalam Mulut Kuda Nil | Gigi di atas dan bawah, tirai lidah, cahaya pink lembut |
| Pulau Tempurung | Kepala kura-kura raksasa di belakang, laut sore, cahaya hangat dari kanan |
| Ruang Koin | Tumpukan koin berisi wajah hewan, cahaya emas dari bawah |
| Teras Hujan | Teras rumah, hujan di luar, lampu kuning, dan dua gelas teh |
| Kebun Teh | Bukit bertingkat, kabut pagi, cahaya dingin yang terang |
| Angkringan Malam | Gerobak, lampu minyak, tikar, cahaya jingga dari samping |
| Gerbong Kereta | Bangku berhadapan, jendela besar, sawah yang lewat |
| Festival Lampion | Lampion di beberapa jarak, langit biru tua, cahaya hangat dari atas |
| Kasur di Awan | Kasur besar di atas awan, bintang, dan bantal hewan |

- Semua ilustrasi punya tiga lapis kedalaman: depan, tengah, dan belakang. Lapis depan boleh sedikit menutupi badan, supaya kami terlihat **berada di dalam** tempatnya
- Latar tidak boleh lebih ramai atau lebih tajam daripada orangnya
- Latar nyata memakai foto yang lisensinya jelas membolehkan. Catat sumber dan lisensinya di `CREDITS.md`. Jangan memakai foto yang memperlihatkan orang
- Latar dibuat minimal 2560 px, dengan ruang kosong di tengah untuk dua orang, dan garis lantai yang masuk akal
- Setiap latar menyimpan data cahaya: arah, warna, dan terang. Data ini dipakai di bagian 7
- "Punya kita" diperkecil di laptop. Di mode dua laptop, gambarnya hanya dikirim ke pasangan

---

## 7. Studio

### 7.1 Atur cahaya dan posisi

Slider: Terang, Kontras, Hangat, Zoom, Geser X, Geser Y, dan Ketebalan tepi. Ada tombol reset per slider dan reset semua.

Tombol di bawah preview: pilihan kamera, **Mirror**, **Jungkir** (balik atas-bawah), **Atur**, **Mic**, dan **Jepret**.

**Ukuran dan posisi harus bebas dan gampang dimainkan,** karena ini bagian paling lucunya:

- Orang bisa langsung **ditarik dengan mouse** di preview, dan diperbesar atau diperkecil dengan scroll
- Zoom dari 0,4x sampai 2,5x, jadi salah satu bisa jadi raksasa dan yang lain jadi mungil
- Orang boleh keluar sebagian dari area cetak. Bagian di luar area cetak terlihat lebih gelap
- Badan yang terpotong tepi kamera tidak boleh terlihat melayang dengan garis lurus di dalam area cetak. Beri garis bantu saat mendekati batasnya, dan sediakan "Tempel ke bawah"

**"Rapikan otomatis"** harus benar-benar membuat foto lebih bagus:

1. Ukur terangnya **muka**, bukan seluruh gambar
2. Samakan warna supaya kulit terlihat wajar
3. Atur posisi dan ukuran: kepala tidak terpotong, dan badan menyentuh bagian bawah
4. Kalau ada dua orang di satu kamera: jadikan **titik tengah kedua wajah** sebagai pusat, pastikan dua-duanya masuk area cetak, dan ukur terang tiap wajah terpisah supaya yang duduk lebih jauh dari lampu tidak gelap

**"Samakan cahaya dengan latar"** punya slider kekuatan, default 35%. Aturan penting: **muka tidak boleh menjadi gelap atau berubah warna** demi menyamakan latar. Di website yang saya coba, muka saya jadi gelap dan kebiruan di latar biru. Jangan sampai terjadi di sini.

Tambahkan bayangan tipis di belakang badan, supaya orangnya tidak terlihat seperti tempelan.

### 7.2 Efek

Efek dipicu oleh **gestur** dan bergerak langsung di preview. Setiap efek punya kartu berisi gambar gestur, cara pakai, tombol hidup atau mati, dan pilihan gaya **Pixel** atau **Kartun**.

**Empat efek utama. Kerjakan ini dulu sampai bagus:**

| Efek | Cara pakai | Hasil |
|---|---|---|
| **Petir** | Tunjuk dengan satu jari, tahan 0,3 detik | Petir bercabang keluar **dari ujung jari, searah tunjukannya**, dengan percikan dan tulisan "ZAP!". Bentuknya berubah terus, bukan gambar diam |
| **Pistol** | Telunjuk dan jari tengah rapat, jempol terbuka, tahan 0,3 detik | Pistol mainan berwarna muncul di tangan dan mengikuti arahnya. Menembakkan bintang dengan tulisan "PEW!" |
| **Love** | Cukup wajah terlihat | Hati kecil dan besar melayang naik di sekitar kepala, sebagian lewat di belakang orang |
| **Cium** | Bibir mengerucut, atau tangan melepas ciuman | Jejak bibir dan hati terbang ke arah pasangan |

**Efek mengenai pasangan.** Ini yang membuatnya seru:

- Petir yang menyentuh pasangan membuat percikan di sekelilingnya dan garis luarnya menyala sebentar
- Bintang dari pistol memantul saat mengenai pasangan
- Ciuman mendarat di pipi dan meninggalkan jejak bibir selama 3 detik
- Love dari dua orang yang berdekatan menyatu menjadi lebih banyak

**Efek tambahan,** setelah empat yang utama bagus:

| Efek | Gestur | Hasil |
|---|---|---|
| Konfeti | dua jari (peace) | konfeti meledak dari jari |
| Gelembung | telapak terbuka | gelembung keluar dari telapak |
| Bintang | jempol ke atas | bintang berputar |
| Saranghae | jempol dan telunjuk menyilang | satu hati dari jari |
| **Hati Berdua** | dua orang masing-masing membentuk setengah hati | kalau bertemu, muncul satu hati besar |

Aksesori yang mengikuti kepala: telinga kuda nil, helm kura-kura, mahkota koin, kacamata, dan bando katak. Aksesori harus tetap pas untuk rambut maupun kerudung, dan ikut miring bersama kepala.

Aturan:

- Petir, peace, telapak, dan jempol memakai Gesture Recognizer bawaan MediaPipe. Sisanya dihitung dari titik tangan atau wajah
- Bedakan dengan tegas antara Petir (satu jari), Pistol (dua jari rapat dan jempol), dan Konfeti (dua jari terbuka)
- Efek mati secara default. Beberapa efek boleh aktif bersamaan
- Efek berhenti setelah gesturnya dilepas, dengan jeda memudar 0,4 detik
- Model tangan dan wajah baru dimuat saat efek pertama dinyalakan, dengan progress yang jelas
- Di satu laptop dengan dua orang, setiap orang memicu efeknya sendiri. Aksesori dipilih per orang, dan tetap ikut pemiliknya saat bertukar tempat
- Semua efek ikut tercetak di foto, persis seperti saat dijepret
- Gambar tangan di kartu dibuat sendiri dengan gaya Snorcade

---

## 8. Mengambil foto

- Foto diambil **satu per satu**. Setiap foto menunggu tombol **"Jepret"** atau Spasi. Tidak pernah lanjut sendiri
- Countdown 3 detik, bisa diganti 5 atau 10. Angkanya besar di atas preview, tapi tidak menutupi muka
- Tanda area yang akan tercetak selalu terlihat, sesuai rasio frame
- Setelah jepret: kilatan lembut dan bunyi, lalu pita di bawah preview: **"Foto 1 tersimpan. Tekan Jepret buat foto 2"**, dengan tombol kecil "Ulang foto 1". Tidak ada pop-up yang memutus keseruan
- Di antara foto, kami bebas mengubah posisi, ukuran, dan efek
- Isi frame di pojok bertambah satu per satu, dengan tanda foto berikutnya
- Tantangan pose bisa dinyalakan: "muka kaget", "pura-pura mewek", "tunjuk ke samping". Bisa dilewati

---

## 9. Hasil: dicetak dari mulut kuda nil

Ini momen utamanya, jadi kerjakan dengan serius.

1. Lampu meredup dan muncul "Kuda nil lagi ngunyah foto kalian..." dengan progres asli. Kuda nil mengunyah sambil berbunyi "nyam nyam", dan pipinya bergerak
2. Mulutnya terbuka sedikit. Strip keluar **pelan dan bertahap** di atas lidahnya
3. Kertas keluar per bagian: maju, berhenti sebentar, lalu maju lagi, dengan bunyi motor printer dan getaran kecil. Total 6 sampai 8 detik
4. Foto awalnya agak pucat, lalu warnanya muncul
5. Setelah selesai, strip berayun, dan kuda nil bersendawa kecil dengan malu
6. Strip bisa ditarik dengan mouse untuk dilepaskan

Ada tombol "Lewati". Dengan `prefers-reduced-motion`, strip langsung muncul dengan fade.

Setelah itu:

- **Download PNG** dengan ukuran penuh dan nama file `snorcade-[nama]-[tanggal].png`. Tidak ada watermark. Nama kecil "Snorcade" di frame bisa dimatikan
- **Foto ulang:** pilih satu atau beberapa foto saja, tanpa mengulang semuanya
- **Ganti frame atau latar** tanpa foto ulang, karena potongan orangnya masih tersimpan di memori
- **Pajang di dinding** lobby, kalau dua-duanya setuju
- **Salin ajakan** untuk mengundang pasangan ke room
- Peringatan sebelum keluar kalau foto belum di-download

---

## 10. Dua laptop

### 10.1 Sambungan

- Video dikirim **langsung antar laptop dengan WebRTC**. Durable Object yang sudah ada hanya dipakai untuk mempertemukan kedua laptop dan menyamakan status
- Gunakan `stun.cloudflare.com`. Siapkan dukungan TURN yang **mati secara default**, dengan kredensial berumur pendek yang dibuat server. Beri tahu saya kalau perlu dinyalakan, lengkap dengan syarat akunnya
- Tombol **Mic** untuk ngobrol, mati secara default. Pakai peredam gema bawaan browser
- Tampilkan kualitas sambungan dengan jelas: Bagus, Kurang stabil, atau Terputus

### 10.2 Kami terlihat di tempat yang sama

- Setiap laptop memisahkan **orangnya sendiri**, lalu mengirim video berisi gambar di bagian atas dan mask di bagian bawah. Laptop penerima menggabungkannya. Jadi setiap laptop hanya memproses satu orang
- **Tata letak otomatis:** ukuran kepala kami disamakan, garis mata disejajarkan, dan bahu saling mendekat. Default-nya saya di kiri dan dia di kanan
- Itu hanya posisi awal. Setelahnya, masing-masing bebas menarik dan mengubah ukuran dirinya sendiri (bagian 7.1), dan perubahannya langsung terlihat di dua layar
- Setiap laptop mengenali gestur orangnya sendiri, lalu mengirim jenis efek, posisi, arah, dan seed. Kedua layar menggambar efek yang sama, termasuk saat mengenai pasangan
- Tombol "Di depan" untuk menentukan siapa yang menutupi siapa, dan tombol tukar posisi
- Cahaya disamakan di antara kami berdua, bukan hanya dengan latar
- Kalau tepi kamera memotong bahu, beri saran untuk bergeser

### 10.3 Memilih bersama: suit

1. Masing-masing memilih frame dan latar, tanpa melihat pilihan pasangan
2. Kalau sama, langsung lanjut
3. Kalau berbeda: **suit** batu, gunting, kertas. Pilihan dibuka bersamaan, dan server memastikan tidak ada yang mengintip. Seri diulang
4. **Pemenang mendapat frame-nya, yang kalah mendapat latarnya.** Jadi pilihan dua-duanya terpakai
5. Tombol "Terserah kamu" untuk menyerahkan pilihan tanpa suit

### 10.4 Foto dan hasil

- **Salah satu** menekan "Jepret", lalu countdown yang sama muncul di dua layar, memakai jam server. Pasangannya bisa menekan **"Tunggu!"** untuk membatalkan
- Setiap laptop mengambil fotonya sendiri dalam resolusi penuh, lalu mengirim potongannya lewat data channel. **Jangan mengambil foto dari video yang sudah dikompres**
- Kedua laptop menyusun hasil dari data yang sama, sehingga PNG-nya sama
- "Ulang foto" cukup ditekan salah satu
- Kedua laptop melihat animasi cetak bersamaan, dan masing-masing bisa download

### 10.5 Kalau ada masalah

| Masalah | Yang terjadi |
|---|---|
| Sambungan langsung gagal | Coba lagi, lalu TURN kalau aktif, lalu **mode tanpa video**: countdown tetap sama, foto dikirim lewat WebSocket, dan hasil tetap jadi |
| Terputus di tengah sesi | Foto yang sudah jadi tetap aman di dua laptop. Sambung lagi otomatis |
| Refresh halaman | Kembali ke langkah terakhir. Foto disimpan sementara di IndexedDB dan dihapus setelah sesi selesai |
| Satu laptop lemah | Preview-nya diturunkan, foto tetap resolusi penuh |
| Pengiriman foto gagal | Kirim ulang hanya bagian yang hilang, dan tampilkan progresnya |

---

## 11. Privasi

- Kamera berhenti sepenuhnya saat keluar, ganti mode, atau menutup tab. Lampu kamera harus mati
- Foto, video, dan titik wajah tidak pernah masuk ke server, log, atau analytics
- Untuk cadangan lewat WebSocket: server hanya meneruskan, tidak menyimpan
- Hapus semua metadata dari PNG

---

## 12. Teknis

- Gambar preview memakai WebGL. Jangan mengandalkan `filter` pada canvas atau ekspor WebP, karena dukungannya berbeda di Safari
- Preview dan hasil PNG memakai **satu renderer yang sama**, supaya yang terlihat sama dengan yang tercetak
- Pemrosesan AI tidak boleh membuat tombol terasa macet
- Target preview: 30 fps, minimal 20 fps di laptop biasa
- Saat keluar: bersihkan kamera, WebRTC, model, WebGL, dan object URL
- Pakai sistem suara yang sudah ada

---

## 13. Tahap

Kerjakan berurutan tanpa berhenti:

| Tahap | Isi |
|---|---|
| **1** | Alur satu laptop, cek kamera, hapus latar, studio, tarik dan ubah ukuran |
| **2** | 4 frame (satu per bentuk), 4 latar (satu per kategori), jepret, animasi cetak, dan PNG |
| **3** | Dua laptop: kode room, video langsung, posisi bersama, suit, foto bersama, dan penanganan masalah |
| **4** | Empat efek utama, termasuk efek yang mengenai pasangan |
| **5** | Sisa frame dan latar |
| **6** | Efek tambahan, aksesori, dinding foto, dan suara |
| **7** | Semua tes, performa, perbaikan, dan `LAPORAN-PAGI.md` |

Syarat sebelum lanjut dari Tahap 2: cek sendiri **kerapian potongan rambut, warna muka, dan animasi cetak** dari screenshot, dan perbaiki minimal 2 putaran. Kualitas di sini menentukan semua tahap berikutnya.

**Cara menilai desain.** Ambil screenshot setiap halaman di 1280x720 dan 1920x1080, lalu beri nilai 1 sampai 5 untuk: kecocokan dengan lobby, kejelasan aksi utama, kerapian jarak, keterbacaan, dan kelucuan. Perbaiki yang di bawah 4. Simpan hasil akhirnya di `docs/visual/photobooth/`, supaya saya bisa melihat semuanya besok pagi tanpa menjalankan app.

Untuk setiap frame dan latar, lihat hasil gambarnya dengan foto contoh sebelum dianggap selesai. Lebih baik 8 frame yang bagus daripada 16 yang asal jadi. Yang belum sempat, catat saja.

Untuk contoh dan kamera palsu, pakai video atau foto orang yang lisensinya jelas, atau siluet buatan sendiri. Jangan memakai screenshot dari website lain.

---

## 14. Tes yang wajib lolos

1. Alur satu laptop selesai dari awal sampai PNG dengan kamera palsu di Chrome
2. PNG punya ukuran yang benar, tanpa metadata, dan cocok dengan preview
3. Muka tidak lebih gelap dari batas minimal di semua latar, termasuk latar biru dan malam, untuk kulit terang sampai gelap
4. Dua browser: countdown berselisih di bawah 150 ms, hasil PNG sama, dan efek muncul di tempat yang sama
5. WebRTC diblokir: mode tanpa video tetap menghasilkan foto
6. Terputus 10 detik di tengah sesi: tidak ada foto yang hilang
7. Pilihan suit tidak bisa dilihat pasangan sebelum dibuka
8. Buka dan tutup 20 kali: kamera mati, dan memori tidak terus bertambah
9. Lobby dan balapan tidak ikut memuat file photobooth
10. Periksa log server: tidak ada data foto
11. Satu laptop dengan dua orang: dua-duanya terpotong rapi saat berjauhan, berdempetan, dan berpelukan. Nama di frame selalu muat, termasuk 14 huruf + 14 huruf
12. Satu laptop dengan nama kedua kosong: tidak ada hati atau ruang kosong yang aneh di frame
13. Link ajakan membawa pemain kedua langsung ke photobooth, dan orang ketiga ditolak
14. Ukuran 0,4x dan 2,5x: potongan tetap tajam, dan PNG sama dengan preview
15. Satu jari, dua jari rapat, dan dua jari terbuka tidak tertukar pada gambar tangan contoh
16. Semua tes balapan dan lobby yang lama tetap lolos

Tulis di `PROGRESS.md` apa yang belum dites di MacBook asli. Jangan menganggap Safari aman hanya karena Chrome berhasil.
