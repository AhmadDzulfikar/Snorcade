# PROMPT: Perbaiki bug kart, lalu main rame-rame sampai 6 orang

Empat pekerjaan untuk **Sepermainan**:

1. **Bug:** gambar kart di Garasi menumpuk saat ganti kart
2. **Room 6 orang:** Balapan 6, Puzzle 6, dan Photobooth **maksimal 4 laptop**
3. **Hompimpa** untuk memilih frame kalau orangnya lebih dari dua
4. **Kubah Laut** bisa dimasuki semua orang, tapi meja makannya tetap untuk berdua

Tulisan di chat dan UI tanpa em-dash. Kalau bertentangan dengan file lama, **ikuti file ini**.

---

## 0. Aturan kerja

1. Kerjakan semua tahap di bagian 8 berurutan **tanpa bertanya dan tanpa berhenti**
2. Commit dulu kalau ada pekerjaan yang belum di-commit. Beri tag `sebelum-rame-rame`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara berbeda, buat versi sederhana yang jalan, catat, lalu lanjut
5. Commit setiap bagian yang jalan. **Jangan deploy, push, atau memakai layanan berbayar**
6. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` dan `🧛🏻‍♂ Gw` di `docs/rame-rame-dialog.md`
7. Paling akhir, tulis `LAPORAN-RAME-RAME.md`, maksimal satu halaman: yang jadi, yang belum, angka pengukuran, dan 5 hal yang harus saya cek pertama

### 0.1 Yang tidak berubah

| Bagian | Kapasitas |
|---|---|
| **Adu Kata** | tetap 2 |
| **Meja makan** dan **bangku kaca** di Kubah Laut | tetap 2 |
| Sofa lobby | tetap 2 |

Kapasitas baru: Balapan 6, Puzzle 6, dan **Photobooth 4**. **Kubah Laut tidak punya batas sendiri**: siapa pun yang ada di room boleh masuk.

Rasa bermain **berdua** harus persis seperti sekarang di semua game. Tampilan dan aturan baru hanya muncul mulai dari 3 orang.

---

## 1. Bug: kart menumpuk di Garasi

**Yang terjadi:** buka Garasi, kart terlihat normal. Klik kart lain, lalu kart berputar dan **setiap frame lama tetap tertinggal**, sampai bentuknya menjadi tumpukan melingkar. Kart berikutnya juga digambar di atas tumpukan yang sama. Latar garasi tidak ikut rusak.

**Kemungkinan penyebab:** canvas kart tidak dibersihkan sebelum frame berikutnya. Periksa:

- `autoClear = false` tanpa memanggil `clear()` di awal setiap frame, terutama kalau ada tahap outline
- `preserveDrawingBuffer`, latar transparan, dan render target yang tidak dibersihkan warna **dan** kedalamannya
- `setScissor` atau viewport yang hanya membersihkan sebagian area
- Kart lama yang tidak dilepas dari scene, atau dua loop animasi yang berjalan bersamaan

Cari penyebab aslinya dan jelaskan di dialog. Jangan menutupinya dengan mematikan animasi putar.

**Selesai kalau:**

1. Ganti kart 20 kali dengan cepat, ganti semua warna, dan ganti baju: selalu hanya ada satu kart yang utuh
2. Tes otomatis: ambil gambar setelah putaran selesai, lalu bandingkan dengan gambar kart yang sama saat baru dibuka. Harus sama
3. Periksa tempat lain yang memakai cara gambar yang sama: podium, layar hasil, Ghost kecil di panel, dan kart pasangan
4. Jalan di Chrome dan WebKit

Commit terpisah dengan tag `perbaikan-kart`, supaya bisa saya deploy duluan.

---

## 2. Room 6 orang

- Kapasitas room menjadi **6**. Orang ketujuh melihat "Room-nya sudah penuh, isinya 6 orang"
- Tulis kapasitas di satu tempat: `ROOM_MAX = 6`, dan batas setiap mesin di datanya masing-masing. Jangan ada angka 2 atau 5 yang tersebar
- Warna pemain keenam: merah muda tua `#B8437A`, dengan teks putih
- Papan skor lobby memuat 6 nama tanpa berubah ukuran
- Papan nama ruangan: "Delf, Dia, +4"
- Lobby dengan 6 karakter: label nama tidak bertumpuk. Kalau berdekatan, label yang lebih jauh memudar
- Cari kata "pasangan", "dia", dan "berdua" di UI Balapan, Photobooth, dan Puzzle. Mulai dari 3 orang, pakai nama atau "teman". Di Adu Kata, meja makan Kubah Laut, dan mode berdua, biarkan
- Jangan menunggu orang yang diam. Setiap layar yang butuh semua orang punya batas waktu

---

## 3. Balapan sampai 6 orang

### 3.1 Aturan

- Lintasan tetap berisi **6 kart**. Pemain mengisi dulu, dan bot mengisi sisanya: 2 pemain berarti 4 bot, 6 pemain berarti tanpa bot
- Sakelar **"Isi sisa dengan bot"**, awalnya nyala. Kalau dimatikan, hanya pemain yang balapan
- Semua jurus dan item berlaku ke semua pemain. **Boost Gandengan** bisa terjadi antara dua pemain mana pun yang berdampingan
- Papan skor lobby: pemain tercepat mendapat 1 poin, seperti sekarang
- Ghost tetap satu, yaitu pembalap tercepat dari balapan sebelumnya
- Setiap pemain punya label nama dan panah tepi layar. Kalau lebih dari 2 pemain di luar layar, tampilkan panah untuk 2 yang terdekat saja
- Kart pemain tetap bisa saling menembus dan menjadi transparan saat berdekatan, supaya delay tidak membuat tabrakan aneh

### 3.2 Garasi untuk 3 sampai 6 orang

```
┌────────────────────────────────────────┬──────────────────┐
│   [kart]   [kart]   [kart]   [kart]    │                  │
│    Dia      Kai     Zhafif   kosong    │   papan pilihan  │
│                                        │   (tetap sama)   │
│         [ KART KITA, BESAR ]           │                  │
│               Delf                     │                  │
├────────────────────────────────────────┴──────────────────┤
│ Cara main      [ SIAP ]  4 dari 5 siap        Salin link   │
└───────────────────────────────────────────────────────────┘
```

- Berdua: tetap dua podium besar seperti sekarang
- Tiga orang ke atas: kart kita besar di depan, dan yang lain berjajar lebih kecil di belakang. Kursi kosong **tidak** memakai kain besar, cukup lingkaran podium yang redup
- Gambar semua kart dengan **satu** renderer. Kart di belakang tidak berputar terus, cukup saat berubah
- Setiap orang memilih kart, warna, jurus, dan Ghost sendiri. Map dan tingkat bot dipilih oleh orang pertama yang masuk. Yang lain bisa memberi usul dengan menekan gambar map

### 3.3 Mulai

- Setelah minimal 2 orang siap, muncul hitungan 20 detik. Kalau semua siap, langsung mulai
- Yang belum siap saat hitungan habis tetap di Garasi, dan kursinya diisi bot
- Yang datang saat balapan berjalan melihat "Balapan lagi jalan, lap 2 dari 3", lalu ikut di balapan berikutnya
- Balapan selesai 30 detik setelah pemain pertama finish. Yang belum sampai diberi tanda "Belum finish"

### 3.4 Jaringan

- Setiap laptop tetap menghitung kart-nya sendiri dan mengirim posisi 15 kali per detik
- Server menggabungkan posisi semua orang menjadi **satu paket** 15 kali per detik, bukan meneruskan satu per satu. Untuk 6 pemain, pesan keluar turun dari 450 menjadi 90 per detik
- Host bot dipilih dari pemain dengan sambungan paling stabil. Kalau terputus, server memilih yang berikutnya. Tanpa bot, tidak perlu host
- Autopilot 20 detik berlaku untuk siapa pun yang terputus, termasuk beberapa orang sekaligus
- Kotak item yang diambil bersamaan: server menentukan satu pemenang

### 3.5 Performa

Kart pemain memakai baju dan karakter yang berbeda-beda, jadi bisa lebih berat daripada bot. Ukur 6 karakter dengan baju paling rumit di titik kamera teramai. Target lama tetap berlaku. Gabungkan setiap karakter menjadi satu mesh, dan pakai versi sederhana untuk yang jauh.

---

## 4. Photobooth sampai 4 laptop

Pilihan perangkat menjadi: **Satu laptop** atau **Banyak laptop** (2 sampai 4). Untuk dua laptop, semuanya tetap seperti sekarang.

Orang kelima melihat "Booth-nya penuh, isinya 4 orang. Tunggu giliran ya" dan tetap bebas di lobby. Di layar hasil ada tombol **"Gantian"** untuk memberikan kursi sendiri ke orang yang menunggu. Yang belum download diperingatkan dulu.

### 4.1 Video

Setiap laptop tetap hanya memisahkan orangnya sendiri. Video dikirim langsung antarlaptop. Karena setiap orang mengirim ke semua orang, ukurannya harus turun kalau orangnya bertambah:

| Laptop | Preview per orang | Sekitar | Total upload |
|---|---|---|---|
| 2 | seperti sekarang | | |
| 3 sampai 4 | 360px, 24 fps | 400 kbps | sampai 1,2 Mbps |

- **Ini hanya preview.** Foto akhirnya tetap diambil dari kamera masing-masing dalam resolusi tinggi
- Mulai dari 3 laptop, pakai VP8. Encoder H.264 di banyak laptop hanya kuat 3 sampai 4 kiriman sekaligus
- Turunkan otomatis kalau fps di bawah 20 atau upload tersendat: ukuran dulu, lalu fps
- Mic mati secara default. Mulai dari 3 orang, sarankan memakai headphone

### 4.2 Sambungan yang gagal

Empat laptop berarti **6 sambungan langsung**, bukan 1. Peluang salah satunya diblokir WiFi jauh lebih besar daripada saat berdua, jadi kegagalannya harus ditangani **per pasang**, bukan membatalkan semua orang:

1. Coba sambungan langsung, lalu ulangi satu kali
2. Kalau tetap gagal, hanya untuk pasangan itu: kirim **gambar bergerak 4 fps** lewat WebSocket. Setiap gambar 240px, berupa JPEG warna dan mask, maksimal 12 KB
3. Kalau itu juga gagal: tampilkan siluet karakternya. Fotonya tetap jadi

- Server hanya meneruskan gambar, tidak menyimpannya. Tulis ini di `SECURITY.md`
- TURN tetap mati. Jelaskan di laporan syarat akun dan biayanya kalau suatu saat perlu
- Titik kecil di samping nama menunjukkan sambungan setiap orang: hijau, kuning, atau abu-abu

### 4.3 Posisi foto ramai-ramai

Posisi awalnya seperti foto grup, lalu semua orang tetap bebas menggeser dan memperbesar dirinya sendiri:

| Orang | Susunan |
|---|---|
| 3 | satu baris, yang di tengah sedikit di depan |
| 4 | 2 di belakang, 2 di depan |

- Ukuran kepala disamakan. Baris belakang 10% lebih kecil dan kepalanya terlihat di antara bahu baris depan
- **Tidak ada wajah yang tertutup** pada posisi awal di semua frame. Kalau frame-nya sempit, kecilkan semua orang bersama-sama
- Tombol "Acak posisi", dan "Di depan" untuk diri sendiri
- Efek tetap bisa mengenai orang lain. Yang terkena adalah orang yang paling dekat dengan arah gesturnya. Maksimal 3 efek besar sekaligus

### 4.4 Jepret dan hasil

- Siapa pun bisa menekan "Jepret", dan siapa pun bisa menekan "Tunggu!"
- Potongan foto dikirim sesuai ukuran yang tercetak: mulai dari 3 orang maksimal 1.400px, sekitar 500 KB per foto
- Tampilkan progres per orang. Kalau foto seseorang belum sampai dalam 25 detik, pakai jalur WebSocket
- Hasil PNG sama persis di semua laptop, dan semua orang bisa download
- "Pajang di lobby" hanya tersimpan di laptop orang yang menekannya
- Kalau satu orang keluar di tengah sesi, foto yang sudah diambil tetap memuat dia. Foto berikutnya menyesuaikan susunannya

---

## 5. Memilih frame: hompimpa

**Dua orang:** suit, tetap seperti sekarang.

**Tiga orang ke atas:** hompimpa.

### 5.1 Alur

1. Semua orang memilih frame dan latar diam-diam, maksimal 40 detik
2. Kalau semua memilih frame yang sama, langsung lanjut
3. Kuda nil berseru **"Hompimpa alaium gambreng!"**. Setiap orang memilih **telapak** atau **punggung** tangan dalam 5 detik. Yang diam dipilihkan acak
4. Semua tangan dibuka bersamaan. **Kelompok yang paling sedikit lolos**, dan sisanya duduk

| Hasil | Yang terjadi |
|---|---|
| Satu orang berbeda sendiri | Dia langsung menang |
| Tersisa dua orang | Lanjut **suit** |
| Sama banyak, atau semua sama | Ulang |

5. **Pemenang mendapat frame-nya.** Latar diambil dari peringkat kedua: yang kalah suit. Kalau pemenangnya langsung dari hompimpa, sisanya menentukan latar dengan hompimpa sekali lagi, atau suit kalau tinggal berdua

Hompimpa hanya dipakai untuk 3 dan 4 orang. Rata-rata selesai dalam 1 sampai 2 putaran. Setelah 5 putaran seri, kuda nil memilih acak: "Lama ah, aku yang pilih!"

### 5.2 Tampilan

- Tangan kartun setiap pemain muncul melingkar di atas lidah kuda nil, dengan lengan baju sesuai warna pemain dan namanya
- Tangan bergoyang mengikuti irama seruan, lalu terbuka serentak. Telapak lebih terang dari punggung, dan ada gambarnya juga, supaya tidak hanya dibedakan warna
- Yang kalah: tangannya turun dan karakternya bertepuk tangan
- Tombol `Kiri` untuk telapak dan `Kanan` untuk punggung, atau klik
- **"Terserah kalian"** untuk melewati giliran tanpa membuat orang lain menunggu

Pilihan dikirim ke server dan baru dibuka setelah semua masuk. Tidak ada yang bisa mengintip lewat pesan jaringan.

---

## 6. Puzzle 6 orang

- Kursi, tangan, warna, dan nama untuk orang keenam
- Pesan gerakan tetap 12 kali per detik, dan server menggabungkannya menjadi satu paket seperti di Balapan
- Simpanan lama dari 5 pemain tetap bisa dibuka

---

## 7. Kubah Laut untuk semua orang

Ini menggantikan batas 2 orang di `PROMPT-RUANG-RAHASIA.md`. Ruangannya **tidak punya batas sendiri**. Semua orang di room boleh masuk, jadi jangan menulis angka kapasitas khusus untuk Kubah Laut. Kalau nanti `ROOM_MAX` dinaikkan, ruangan ini ikut otomatis. Yang dibatasi hanya kegiatannya:

| Kegiatan | Siapa |
|---|---|
| **Meja makan** | tetap 2 kursi |
| **Bangku kaca** | tetap 2 kursi |
| **Dansa** | berpasangan, berapa pun pasangannya selama lantainya muat. Bisa juga joget sendiri |
| Keliling, lihat foto dan lukisan, nonton kuartet, ubur-ubur harapan | semua orang |
| Pesan dalam botol | pilih penerimanya dulu |
| Foto malam ini | semua yang ada di ruangan ikut terlihat |

### 7.1 Pintu

- Guri selalu membuka pintu untuk siapa pun. Hapus "Sst, lagi pada dinner"
- Akses foto dan pesan berlaku untuk siapa pun yang sedang di dalam, seperti sebelumnya

### 7.2 Meja makan

- Kursi terisi: orang lain tidak melihat petunjuk `E`. Kalau tetap mendekat, pelayan ikan buntal berbisik "Mejanya lagi dipakai, dansa dulu yuk"
- Kamera hanya mendekat untuk **dua orang yang duduk**. Layar orang lain tidak berubah
- Menu, suapin, cheers, dan Kartu Ngobrol hanya bisa dipakai oleh dua orang itu. **Isi Kartu Ngobrol hanya terlihat oleh mereka**
- Orang lain tetap melihat mereka makan, dan tidak bisa menembus atau mendorong kursinya

### 7.3 Dansa

- Mengajak orang tertentu: berdiri di dekatnya, tekan `E`, lalu dia menerima
- Setiap pasangan punya jejak kaki, garis cahaya, dan hitungan kekompakan **sendiri**
- Pasangan diberi jarak otomatis di lantai mutiara, supaya tidak bertumpuk. Kalau perlu, lantainya sedikit dibesarkan tanpa menutupi karpet meja
- Orang yang tidak punya pasangan bisa joget sendiri tanpa panah
- Paus melintas kalau salah satu pasangan mencapai 12 kali, maksimal sekali per 60 detik

### 7.4 Hal yang dipakai bersama

- **Musik satu untuk semua orang.** Waltz dimulai saat pasangan pertama berdansa, lalu kembali ke lagu sebelumnya setelah semua selesai. Selama ada yang berdansa, papan lagu hanya bisa memilih lagu berikutnya
- **Periskop** mengganti pemandangan untuk semua orang, dengan jeda 15 detik
- Ucapan di depan foto terlihat oleh semua orang. Kalau beberapa orang mengucapkannya bersamaan, balonnya disusun, dan **foto tetap tidak tertutup**
- UI yang menghilang setelah 5 detik berlaku di layar masing-masing

Dengan 1 atau 2 orang, semuanya sama persis seperti sekarang.

---

## 8. Tahap

| Tahap | Isi |
|---|---|
| **1** | Bug kart. Commit dan tag `perbaikan-kart` |
| **2** | Tes untuk perilaku 2 orang yang sekarang, lalu room 6 orang dan Puzzle 6 |
| **3** | Balapan: Garasi, mulai, jaringan, dan host |
| **4** | Photobooth: video, sambungan gagal, posisi, dan hasil |
| **5** | Hompimpa |
| **6** | Kubah Laut untuk semua orang |
| **7** | Pengukuran, screenshot, semua tes, dokumen, dan laporan |

Perbarui `npm run bot` supaya bisa menambahkan 1 sampai 5 teman palsu: `npm run bot -- --jumlah 5`. Mereka bisa ikut balapan, hompimpa, puzzle, dan photobooth dengan kamera palsu berupa siluet buatan sendiri.

Screenshot di 1366x625 dan 1911x907: lobby 6 orang, Garasi 3 dan 6 orang, balapan 6 orang, susunan foto 3 dan 4 orang, setiap tahap hompimpa, dan Kubah Laut yang ramai dengan dua orang makan dan dua pasang berdansa. Screenshot yang memuat foto kami disimpan di `privat/`. Yang lain di `docs/visual/rame-rame/`.

---

## 9. Pemakaian gratis

Batas gratis Durable Objects adalah 100.000 permintaan per hari, dan 20 pesan WebSocket masuk dihitung satu permintaan. Perkiraan kalau dimainkan **tanpa henti**:

| Kegiatan | Permintaan per jam | Cukup untuk |
|---|---|---|
| Balapan 6 orang | sekitar 16.200 | 6 jam per hari |
| Balapan 2 orang | sekitar 5.400 | 18 jam per hari |
| Puzzle 6 orang | sekitar 13.000 | 7 jam per hari |

- Jangan mengirim posisi saat kart diam, saat di Garasi, atau saat tab tidak terlihat
- Kalau batasnya habis, tampilkan "Kuota hari ini habis, balik lagi jam 7 pagi ya", bukan layar yang macet. Kuota dihitung ulang pukul 00.00 UTC
- Tulis hasil hitungan yang sebenarnya di README

---

## 10. Tes yang wajib lolos

1. Semua tes bug kart di bagian 1
2. Balapan, Photobooth, Adu Kata, Puzzle, dan Kubah Laut dengan **2 orang** sama seperti sebelumnya
3. Orang ketujuh ditolak di room. Adu Kata, meja makan, dan bangku kaca tetap menolak orang ketiga
4. Balapan 6 browser dengan delay 150 ms dan jitter 50 ms: semua finish, dan tabel hasilnya sama di 6 layar
5. Balapan 3 pemain dan 3 bot: host keluar di tengah balapan, lalu host pengganti juga keluar. Balapan tetap selesai
6. Dua orang terputus bersamaan, lalu kembali: keduanya melanjutkan kart-nya
7. Satu orang tidak menekan siap: yang lain tetap bisa mulai
8. Photobooth 4 browser: satu hasil PNG yang sama di semua laptop. Orang kelima ditolak dengan pesan yang benar
9. Photobooth 4 browser dengan satu pasang sambungan diblokir: hanya pasangan itu yang memakai gambar bergerak, dan fotonya tetap jadi
10. Photobooth 4 browser dengan **semua** sambungan langsung diblokir: foto tetap jadi
11. Wajah tidak tertutup di posisi awal, untuk 3 dan 4 orang di semua frame
12. Hompimpa 10.000 simulasi untuk 3 dan 4 orang: selalu ada satu pemenang, peluangnya merata, dan tidak ada yang macet
13. Pilihan hompimpa tidak bisa dilihat dari pesan jaringan sebelum dibuka
14. 6 orang bermain 30 menit: memori tidak terus bertambah di server maupun di browser
15. Semua orang di room masuk Kubah Laut: tidak ada yang ditolak, dua orang makan, dua pasang berdansa bersamaan, dan semuanya terlihat sama di setiap layar
16. Isi Kartu Ngobrol dan pesan dalam botol tidak dikirim ke orang yang bukan penerimanya
17. Dua orang duduk di kursi terakhir bersamaan: hanya satu yang mendapatkannya
18. Tes lama yang menolak orang ketiga di Kubah Laut diganti sesuai bagian 7. Semua tes lama lainnya tetap lolos

Tes ini memakai beberapa browser di satu laptop. **Itu tidak sama dengan 6 laptop asli lewat internet**, jadi tulis dengan jelas di laporan apa yang belum terbukti. Tambahkan daftar tes 15 menit bersama teman ke `docs/cek-perangkat.md`.
