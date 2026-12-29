# PROMPT: Rapikan lobby, halaman depan, dan ruang tunggu Balapan

Photobooth sudah bagus sekali dan menjadi **patokan mutu**. Lobby dan ruang tunggu Balapan belum setara. Tugasmu: naikkan keduanya sampai terasa dibuat oleh orang yang sama, dan terasa seperti **tempat milik kami berdua**.

Tulisan di chat dan UI tanpa em-dash.

**Jangan mengubah:** fisika, trek, item, dan bot balapan. Alur dan tampilan photobooth. Desain wajah hewan mesin. Token warna dan font. Satu-satunya tambahan di photobooth ada di bagian 3.3.

---

## 0. Aturan kerja

1. Kerjakan semua tahap di bagian 7 **tanpa bertanya dan tanpa berhenti**
2. Kalau ada pekerjaan yang belum di-commit, commit dulu. Beri tag `sebelum-rapiin-lobby`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara berbeda, buat versi sederhana, catat, lalu lanjut
5. Jangan deploy, push, atau memakai layanan berbayar
6. Patokan utama adalah **laptop**. Tampilan HP cukup tetap rapi dan tidak rusak

---

## 1. Masalah yang terlihat sekarang

Buka dulu tampilannya di 1366x625 dan 1911x907, dengan **dua pemain tersambung**, dan ambil screenshot "sebelum". Periksa daftar ini satu per satu.

### 1.1 Ruang tunggu Balapan

| # | Masalah |
|---|---|
| 1 | Ada scrollbar browser di tengah halaman, padahal isinya hampir muat |
| 2 | Kotak gelap besar hampir kosong. Kura-kuranya kecil di tengah |
| 3 | Kita memilih warna kart, tapi **kart-nya tidak pernah terlihat** |
| 4 | Karakter kita hanya muncul sebagai ikon kecil |
| 5 | Petunjuk untuk HP ("geser jempol kiri") muncul di laptop |
| 6 | Tiga kartu petunjuk memakan sepertiga layar, setiap kali masuk |
| 7 | Semua kotak sama kuat, jadi tidak ada pusat perhatian. Terasa seperti halaman pengaturan |
| 8 | Latarnya krem polos, tidak terasa berada di sebuah tempat |

### 1.2 Lobby

| # | Masalah |
|---|---|
| 1 | Pigura dan burung hantu terpotong di atas. Sofa dan mesin bertutup terpotong di bawah |
| 2 | Tombol di kanan atas menutupi mesin minuman |
| 3 | Lantai di tengah sangat luas dan kosong, dan pola karpetnya berulang jelas |
| 4 | Papan nama mesin abu-abu, terlihat seperti mati. Periksa apakah ini hanya terjadi saat koneksi putus |
| 5 | Tiga mesin tertutup kain membuat ruangan terasa belum jadi |
| 6 | Mesin-mesinnya berdiri di lantai yang sama, tanpa suasana masing-masing |
| 7 | Tidak ada satu pun benda yang menunjukkan bahwa ini tempat milik kami |

---

## 2. Ruang tunggu Balapan: "Garasi Tempurung"

Kita berada **di dalam tempurung si kura-kura**, yang ternyata sebuah garasi kecil. Seluruh layar adalah tempatnya, bukan kotak-kotak di atas krem.

### 2.1 Tata letak laptop

```
┌────────────────────────────────────────────────────────────┐
│ <              Balapan                       baju   suara  │
├──────────────────────────────────────┬─────────────────────┤
│                                      │ Peta                │
│   lampu gantung, ban, perkakas       │ [Pulau]  [Mini]     │
│                                      │                     │
│    (karakter)          (pasangan)    │ Bot lawan           │
│    [ KART KITA ]     [ KART DIA ]    │ Santai Seru Ngebut  │
│    ==podium==        ==podium==      │                     │
│     Delf              Belum di sini  │ Warna kart          │
│                                      │ o o o o o o o o     │
├──────────────────────────────────────┴─────────────────────┤
│ Cara main        [ MASUKIN KOIN ]          Salin ajakan    │
└────────────────────────────────────────────────────────────┘
```

- Acuan terkecil 1366x625: bar atas 64px, bar bawah 84px, sisanya 477px untuk garasi dan panel. **Tidak boleh ada scroll**
- Garasi 60% lebar, panel 40%. Isi memakai lebar layar, maksimal 1600px, lalu latar garasinya tetap sampai ke tepi

### 2.2 Garasi

- **Pusat perhatian:** dua kart besar di atas podium bundar, dengan karakter kita duduk di dalamnya, lengkap dengan baju yang sedang dipakai
- Ganti warna: kart berputar sekali dan warnanya langsung berubah. Pasangan juga melihatnya
- Pakai model kart dari balapan. Sambil menunggu modelnya dimuat, tampilkan gambar 2D-nya. Memuat balapan di ruang tunggu juga membuat mulainya lebih cepat
- Pasangan belum datang: podiumnya berisi kart tertutup kain dengan tulisan "Nunggu dia". Saat dia datang, kainnya ditarik
- Dinding bagian dalam tempurung, lampu gantung hangat, tumpukan ban, rak perkakas, dan papan catatan
- Kura-kura mengintip dari pintu garasi. Sesekali berkedip, dan menoleh ke kart yang baru diganti warnanya
- Papan catatan: rekor putaran terbaik kita di peta yang dipilih, dari data yang sudah ada

### 2.3 Panel pilihan

- **Satu panel**, seperti papan jepit di garasi, bukan banyak kotak terpisah
- Kartu peta menampilkan gambar peta yang lebih besar. Kalau dipilih, latar pintu garasi ikut berubah: pantai untuk Pulau Tempurung, arena untuk Tempurung Mini
- Hanya pilihan aktif yang berwarna. Yang lain `susu`

### 2.4 Tombol dan petunjuk

- Satu tombol utama. Sendirian: "Main sendiri". Berdua: koin besar "Masukin koin", dan koinnya terlihat masuk ke slot di podium
- "Salin ajakan" menjadi tombol sekunder, dan hilang setelah pasangan datang
- Petunjuk muncul penuh hanya **pertama kali**. Setelah itu disimpan di tombol "Cara main"
- Petunjuk mengikuti perangkat: tombol keyboard di laptop, gerakan jari di HP. Jangan pernah mencampurnya

---

## 3. Lobby

### 3.1 Bingkai dan lantai

- Di laptop, **seluruh ruangan terlihat dalam satu layar** di 1366x625 dan 1911x907, tanpa benda yang terpotong. Kalau rasio layar berbeda, lanjutkan dinding dan lantainya, jangan memotong isinya
- Karakter harus tetap mudah dilihat: tingginya minimal 9% tinggi layar
- Sisakan ruang kosong di dinding untuk tombol. Tombol **tidak boleh menutupi benda**
- Rapatkan susunannya supaya tidak ada lantai kosong yang lebih luas dari dua kali lebar mesin
- Karpet lebih tenang: kontras polanya dikurangi separuh, dengan susunan yang tidak terlihat berulang

### 3.2 Setiap mesin punya sudut sendiri

| Mesin | Sudutnya |
|---|---|
| Katak | Karpet daun teratai, tumpukan buku, dan lampu baca |
| Kuda nil | Tirai merah muda, lampu studio, dan tali berisi foto |
| Kura-kura | Lantai kotak-kotak, ban, dan bendera finis |

- Cahaya lembut di lantai sekitar mesin, dengan warna masing-masing
- Papan nama menyala dengan warna mesinnya. **Abu-abu hanya kalau mesinnya benar-benar tidak bisa dipakai**
- Saat kita mendekat: hewannya bangun, papannya berayun, dan cahayanya bertambah
- Mesin bertutup kain: sisakan **satu** saja di pojok, dengan tulisan "Segera"
- Ruang bekasnya diisi sudut santai: sofa, meja kecil, tanaman, dan lampu
- Sofa bisa diduduki berdua. Mesin minuman memberi minuman yang dipegang karakter selama 30 detik

### 3.3 Tempat milik kami

- **Dinding foto.** Empat pigura kosong diisi hasil photobooth terbaru. Setelah foto dicetak, muncul tombol "Pajang di lobby"
  - Foto disimpan di browser masing-masing dengan IndexedDB, maksimal 8. **Tidak pernah dikirim ke server**
  - Klik pigura untuk memperbesar, mengganti, atau menghapus fotonya
  - Belum ada foto: pigura menampilkan gambar lucu dengan tulisan "Foto dulu yuk"
- **Papan nama ruangan** di dinding berisi nama dua pemain, misalnya "Delf & Dia", diambil dari nama yang diketik. Sendirian: hanya satu nama
- **Jendela** dengan langit pagi, sore, atau malam, mengikuti jam laptop
- Papan skor memakai nama pemain, bukan "Aku" dan "Kamu"

---

## 4. Halaman depan dan masuk room

Kerjakan kalau belum ada:

- Tombol **"Masuk room"** di bawah "Bikin room". Isinya satu kolom yang menerima kode 10 karakter atau link lengkap. Abaikan spasi dan huruf besar kecil
- Kode salah atau room penuh: tampilkan pesan yang jelas. Jangan membuat room baru
- Di lobby, selama pasangan belum masuk, tampilkan kode room dan tombol "Salin link"
- Latar halaman depan memakai lobby yang diburamkan tipis, bukan krem polos

---

## 5. Gaya

- Bandingkan setiap layar dengan photobooth secara berdampingan. Ketebalan outline, bentuk tombol, bayangan, dan jarak harus sama
- **Satu pusat perhatian per layar.** Benda lain lebih tenang
- Gerakan kecil saja: lampu berayun, hewan bernapas, debu halus di cahaya. Hormati `prefers-reduced-motion`
- Hindari kartu putih yang berjajar, gradasi ungu, emoji sebagai ikon, dan tulisan yang menjelaskan hal yang sudah terlihat
- Pakai suara yang sudah ada untuk benda baru

---

## 6. Teknis

- Lobby tetap 60 fps di laptop biasa. Gambar cahaya dan latar yang diam cukup dibuat sekali, lalu dipakai ulang
- Model kart di ruang tunggu dibersihkan saat keluar
- Benda baru di lobby punya area tabrakan yang benar. Karakter tidak boleh tersangkut
- Ruang tunggu dibuat sebagai komponen yang bisa dipakai Adu Kata: tata letaknya sama, isinya berbeda

---

## 7. Tahap

| Tahap | Isi |
|---|---|
| **1** | Screenshot "sebelum" dan komponen ruang tunggu bersama |
| **2** | Garasi Tempurung |
| **3** | Bingkai, lantai, dan sudut mesin di lobby |
| **4** | Dinding foto, papan nama, jendela, dan sudut santai |
| **5** | Halaman depan dan masuk room |
| **6** | Pemeriksaan tampilan, tes, dan laporan |

Di Tahap 6, ambil screenshot di 1366x625, 1440x780, dan 1911x907, ditambah satu ukuran HP. Beri nilai 1 sampai 5 untuk kejelasan, kerapian, kehangatan, dan kecocokan dengan photobooth. Perbaiki yang di bawah 4, minimal 2 putaran. Simpan "sebelum" dan "sesudah" di `docs/visual/lobby/`.

Tulis `LAPORAN-LOBBY.md`, maksimal satu halaman: yang jadi, yang belum, dan 5 hal yang harus saya cek pertama.

---

## 8. Tes yang wajib lolos

1. Tidak ada scroll dan tidak ada benda terpotong di semua ukuran laptop di atas
2. Tombol tidak menutupi benda mana pun di lobby
3. Ganti warna kart terlihat di layar pasangan dalam waktu kurang dari 1 detik
4. Di laptop tidak ada petunjuk sentuh, dan di HP tidak ada petunjuk keyboard
5. Foto yang dipajang tetap ada setelah refresh, bisa dihapus, dan tidak pernah muncul di lalu lintas jaringan
6. Karakter bisa mencapai semua mesin, sofa, cermin, dan mesin minuman tanpa tersangkut
7. Masuk room lewat kode, link, dan kode yang salah semuanya benar
8. Semua tes balapan dan photobooth tetap lolos
