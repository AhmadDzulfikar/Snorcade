# PROMPT: Selesaikan Balapan, plus Ghost dan ucapan di foto

Ini pekerjaan penutup **Sepermainan**. Photobooth, lobby, Adu Kata, Kubah Laut, dan Puzzle sudah selesai dan sudah saya suka. Yang tersisa hampir semuanya di Balapan.

File ini berisi **urutan, keputusan, dan dua hal baru**. Detail lain tetap ada di file lama, jadi baca bagian yang disebut sebelum mengerjakan tiap tahap:

- `PROMPT-PULAU-TEMPURUNG.md`
- `PROMPT-SUARA.md`
- `PROMPT-BALAPAN.md`
- `SPEC-ARCADE.md`

Kalau bertentangan, **ikuti file ini**. Tulisan di chat dan UI tanpa em-dash.

---

## 0. Aturan kerja

1. **Semua titik "TUNGGU SAYA" di file lama dicabut.** Kerjakan semua tahap di bagian 9 berurutan, tanpa bertanya dan tanpa berhenti
2. Commit dulu kalau ada pekerjaan yang belum di-commit. Beri tag `sebelum-balapan-final`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Kalau buntu setelah 3 cara berbeda, buat versi sederhana yang jalan, catat, lalu lanjut
5. Commit setiap bagian yang jalan. **Jangan deploy, push, atau memakai layanan berbayar**
6. Jangan mengubah Photobooth, Adu Kata, Puzzle, dan lobby, kecuali suara lobby di bagian 6. Di Kubah Laut hanya ada satu tambahan, yaitu bagian 1
7. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` (bertanya) dan `🧛🏻‍♂ Gw` (menjawab) di `docs/balapan-final-dialog.md`
8. Paling akhir, tulis `LAPORAN-BALAPAN-FINAL.md`, maksimal satu halaman: yang jadi, yang belum, yang masih sementara, dan 5 hal yang harus saya cek pertama

### 0.1 Keputusan untuk pertanyaanmu

Saya belum sempat mengetes khusus soal suara dan pulau. Jangan menunggu. Pakai patokan ini, dan buat semuanya mudah disetel nanti:

| Hal | Keputusan |
|---|---|
| Kecepatan, loncatan, dan keseimbangan item | **Tetap seperti sekarang** |
| Gaya gambar Pantai | Lanjutkan. Pantai menjadi patokan mutu untuk bagian lain |
| Suara mesin | Volume awal diturunkan 3 dB, karena paling lama terdengar. Slider Mesin tetap ada |
| Suara lain | Ikuti `PROMPT-SUARA.md` |
| Capit boneka, ingat kartu, dan air hockey | **Batal.** Hapus sisa codenya kalau ada, dan tandai batal di `PROGRESS.md` |

---

## 1. Kubah Laut: ucapan di depan foto

Saat pemain mendekati foto kami di dinding, muncul petunjuk kecil `E`. Kalau ditekan, **karakter pemain itu berkata**:

> Sungguh romantis mereka. Kudoakan mereka akan terus bersama selamanya.

- Tampil sebagai balon bicara di atas karakter. Hurufnya muncul satu per satu, sekitar 35 huruf per detik, dengan gumaman lembut. Setelah lengkap, bertahan 4 detik
- Tekan `E` saat hurufnya masih muncul: kalimat langsung lengkap. Tekan lagi: balon tertutup
- **Orang lain di dalam Kubah Laut juga melihatnya**
- Karakter menghadap foto dengan kedua tangan di dada. Lampu di atas pigura menjadi lebih hangat, dan tiga hati kecil naik pelan
- Kalau dua orang mengucapkannya dalam 2 detik, hatinya menyatu menjadi satu hati besar

**Fotonya jangan tertutup.** Sekarang badan karakter dan label namanya menutupi wajah kami. Perbaiki:

- Saat `E` ditekan, karakter bergeser sendiri ke samping bawah pigura
- Balon bicara muncul di samping foto, bukan di atasnya
- Label nama memudar menjadi 20% selama pemain berada di depan foto
- Klik foto tetap memperbesar foto seperti sekarang

Di HP, petunjuk `E` menjadi tombol "Lihat".

---

## 2. Emote balapan

Kerjakan `PROMPT-SUARA.md` bagian 8 untuk balapan dan layar hasil. Pakai sistem emote lobby yang sudah ada, jangan membuat sistem kedua.

Yang paling penting saat mengemudi: panelnya kecil di sisi layar, tidak mengubah arah kart, dan angka 1 sampai 6 bisa langsung ditekan.

---

## 3. Ghost

Balapan sekarang bisa ditemani **bayangan pembalap tercepat dari balapan sebelumnya**, baik pemain maupun bot.

### 3.1 Siapa yang menjadi Ghost

- Ghost adalah **pembalap dengan waktu total tercepat di balapan terakhir** pada map yang sama. **Bot ikut dihitung**
- Namanya `Ghost_` ditambah nama pembalap itu, misalnya **`Ghost_Delf`** atau **`Ghost_Oyen`**
- Setelah setiap balapan selesai, Ghost **diganti** dengan yang tercepat dari balapan itu, walaupun waktunya lebih lambat dari Ghost sebelumnya
- Hanya yang benar-benar melewati garis finish yang dihitung. Waktu bot yang masih diperkirakan tidak dipakai. Kalau tidak ada yang finish, Ghost lama dipertahankan
- Setiap map punya Ghost sendiri

### 3.2 Pilihan di Garasi

Di panel Garasi, tambahkan sakelar **Ghost: Nyala atau Mati**, di bawah Bot lawan. Awalnya nyala.

```
Ghost      [ Nyala | Mati ]
           Ghost_Delf   2:41.3
```

- Di bawah sakelar tampil nama dan waktunya, dengan gambar kecil kart hijau transparan
- Belum ada rekaman: sakelarnya tidak aktif, dengan tulisan "Main sekali dulu, nanti Ghost-nya muncul"
- Saat berdua, pilihan ini milik **masing-masing pemain**. Satu orang boleh melihat Ghost, yang lain tidak
- Pilihan tersimpan di `localStorage`

### 3.3 Bentuk

Ghost harus langsung dikenali sebagai hantu, tidak pernah dikira lawan sungguhan, dan tidak mengganggu pandangan.

| Bagian | Tampilan |
|---|---|
| Badan | Kart dan karakter aslinya, seluruhnya hijau `#4FE08A`, opacity sekitar 40% |
| Tepi | Garis cahaya hijau muda `#D8FFE6` yang lebih terang di pinggir badan, seperti gelembung |
| Gerakan | Melayang 15 cm di atas jalan dan naik turun pelan. Bagian belakangnya memudar seperti asap |
| Jejak | Garis hijau tipis yang hilang setelah 0,6 detik |
| Label | `Ghost_Delf` di atasnya, huruf `#D8FFE6` di latar `tinta` transparan |

- Bagian dalam kart tidak boleh terlihat bertumpuk. Gambar kedalamannya dulu, baru warnanya, supaya terlihat sebagai satu bentuk yang bersih
- **Memudar sampai 10% kalau berjarak kurang dari 6 m dari kamera**, supaya tidak menutupi jalan. Di garis start juga begitu
- Tetap terlihat jelas di hutan yang hijau dan goa yang gelap. Ambil screenshot di keduanya untuk memastikan
- Tidak punya bayangan di tanah. Di minimap, tampil sebagai titik hijau berongga

### 3.4 Aturan

- Tidak bisa ditabrak, tidak menabrak, tidak mengambil item, dan tidak bisa diserang. Cilok, Awan Hujan, dan Tarik Layangan mengabaikannya
- Tidak masuk urutan posisi dan tidak ada di tabel hasil
- Tidak bersuara, kecuali desir angin halus saat disalip
- Berjalan sesuai waktu balapan, jadi mulai tepat saat GO
- Setelah finish, Ghost memudar menjadi percikan hijau
- Di setiap garis lap, tampilkan selisihnya selama 2 detik, misalnya `Ghost_Delf  -1.2 dtk`
- Di layar hasil: "Kamu ngalahin Ghost_Delf, lebih cepat 3,4 detik!" atau "Kurang 1,1 detik lagi dari Ghost_Delf"

### 3.5 Rekaman

- Rekam posisi, arah, kemiringan, dan tanda drift, boost, dan melayang, 15 kali per detik. Haluskan saat diputar
- Rekaman pemain dibuat di laptopnya sendiri, dan rekaman bot dibuat di laptop yang menghitung bot. Jangan merekam dari posisi yang diterima lewat jaringan, supaya gerakannya mulus
- Rekam semua pembalap selama balapan, lalu simpan hanya milik yang tercepat
- Padatkan menjadi sekitar 10 byte per titik. Balapan 2:50 menghasilkan kira-kira 26 KB
- Simpan di browser **semua pemain** yang ikut, ditambah nama, waktu, map, tanggal, dan versi trek
- Saat dua pemain punya Ghost berbeda, pakai yang tanggalnya paling baru, lalu samakan
- Kalau trek atau pengaturan fisika berubah, naikkan versinya. Rekaman lama dibuang diam-diam
- Pesan rekaman dibatasi 64 KB. Periksa bentuk dan angkanya sebelum dipakai, dan tampilkan nama sebagai teks biasa

### 3.6 Kejar Waktu

Mode ini ada di `PROMPT-BALAPAN.md` dan belum dibuat. Pakai **sistem rekaman yang sama**:

- Sendirian, tanpa bot dan tanpa item
- Melawan **lap terbaik** diri sendiri di map itu, bukan balapan terakhir. Labelnya "Rekor Delf"
- Ulang terus tanpa jeda. Rekor baru langsung menjadi bayangan berikutnya

---

## 4. Pulau Tempurung

### 4.1 Gambar final

Kerjakan Dermaga, Hutan, Goa, Tebing, Kampung, dan Sirip sesuai `PROMPT-PULAU-TEMPURUNG.md` bagian 3 dan 8. **Satu bagian sampai selesai, baru bagian berikutnya.**

Setiap bagian punya satu benda yang diingat orang:

| Bagian | Yang diingat |
|---|---|
| Dermaga | Perahu warna-warni yang bergoyang, dan papan kayu yang melompat saat dilewati |
| Hutan | Pohon beringin besar dengan lampion di percabangan jalan |
| Goa | Kristal yang menyala saat kart lewat, lalu keluar menembus air terjun |
| Tebing | Kepala kura-kura raksasa memenuhi pemandangan saat kita melayang |
| Kampung | Jemuran, umbul-umbul, warung, dan rombongan ayam |
| Sirip | Sirip raksasa yang terlihat hidup, dengan lumut dan kerang |

Sirip dibuat dengan **dua posisi sejak awal**, turun dan terangkat, karena akan bergerak di lap 3.

Setelah setiap bagian: screenshot dari titik kamera tetap, nilai, perbaiki, lalu ukur draw call dan segitiganya. **Jangan menunda performa sampai akhir.** Kalau satu bagian melewati target, kurangi dulu sebelum lanjut.

### 4.2 Kart

Tambahkan **Bemo** dan **Bak Mandi**, semutu Buggy. Bisa dipilih di Garasi, terlihat di podium Garasi, dan pasangan juga melihatnya. Performanya sama, hanya beda tampilan dan suara mesin.

### 4.3 Jurus

Kerjakan `PROMPT-PULAU-TEMPURUNG.md` bagian 6: empat jurus pemain dan lima jurus bot.

- Pilihannya ada di Garasi, dengan animasi contoh pendek saat disentuh kursor
- Mode berdua: jurus dikirim sebagai satu kejadian, dan hasilnya sama di kedua layar

**Boost Gandengan:** berdampingan 2 detik membuat pita cahaya terbentuk di antara kedua kart, lalu keduanya mendapat boost. Bisa dipakai lagi setelah 15 detik.

### 4.4 Pulau yang berubah

| Lap | Yang terjadi |
|---|---|
| 1 | Laut surut, jalan pasir terbuka |
| 2 | Air naik menutup jalan pasir, geiser menyembur |
| 3 | Kura-kura bangun, pulau bergoyang, siripnya terangkat menjadi ramp raksasa menuju finish |

- Ada tanda 3 detik sebelum setiap perubahan
- Tidak ada kart yang terjebak
- Pada mode berdua, server menentukan waktunya, supaya perubahan terjadi bersamaan

### 4.5 Layar loading

Kura-kura tidur dengan pulau di punggungnya, gelembung di hidung yang membesar sesuai kemajuan loading, dan satu tips. Saat selesai, gelembungnya pecah.

---

## 5. Podium 3D

Setelah garis finish, tiga teratas berdiri di podium dari tempurung kura-kura di Pantai.

- Karakter, baju, dan kart sesuai pilihan masing-masing
- Juara 1 menari, juara 2 bertepuk tangan, juara 3 melambai. Kalau kami berdua di podium, kami saling tos
- Emote bisa dipakai di sini
- Konfeti kelopak dan kembang api kecil. Tabel hasil muncul **di samping**, tidak menutupi podium
- Bisa dilewati setelah 1 detik

---

## 6. Suara

Kerjakan `PROMPT-SUARA.md` Tahap 3 sampai 6:

1. Suara final item, jurus, ayam, geiser, makhluk besar, posisi, dan lap
2. Celetukan bot sesuai naskah yang sudah ada, dengan subtitle Indonesia
3. Suara dan gerakan karakter pemain
4. Suara final lobby, Garasi, dan tombol
5. Penyetelan akhir

Aturan:

- Kokoro TTS boleh dipasang di laptop saya, di folder terpisah yang tidak ikut git dan tidak ikut deploy
- Pakai hanya rekaman CC0 atau lisensi yang jelas, dan catat di `CREDITS.md`
- Kalau satu suara tidak bisa dibuat atau diunduh, pakai versi sementara. Tulis daftarnya di laporan, beserta link yang harus saya unduh
- Balapan sekarang juga punya lapisan suara dari Kubah Laut dan Puzzle di sistem yang sama. Pastikan jalur dan volumenya tidak saling mengubah
- **Kamu tidak bisa mendengar, jadi jangan mengaku suaranya sudah enak.** Tulis `docs/cek-suara.md`: daftar 10 menit untuk saya, berisi apa yang didengarkan dan slider mana yang diubah kalau tidak cocok

---

## 7. Performa

Target dari `PROMPT-PULAU-TEMPURUNG.md` bagian 10 tetap berlaku: laptop 60 fps, 250 draw call, dan 350 ribu segitiga. HP minimal 30 fps, 120 draw call, dan 120 ribu segitiga.

- Ukur sebelum mulai, lalu tulis angkanya. Setelah selesai, ukur lagi di tempat yang sama: 10 titik kamera, dan saat 6 kart, Ghost, dan item muncul bersamaan
- Mulai dari yang paling boros. Gabungkan benda diam per bagian, pakai instancing, dan buat versi sederhana untuk benda jauh
- Ghost maksimal menambah 4 draw call
- Laporan berisi angka **sebelum dan sesudah**. Kalau masih di atas target, tulis apa adanya dan sebutkan penyebabnya
- OneDrive pernah membebani CPU. Catat kalau itu terjadi saat pengukuran

---

## 8. Dokumen dan pengecekan akhir

1. **`SECURITY.md`** sesuai keadaan **sekarang**, bukan spec awal. Isinya: siapa yang bisa membuka app, kode room dan batas percobaannya, data yang lewat server, data yang tersimpan di browser, foto photobooth dan gambar puzzle, serta foto di Kubah Laut yang **bisa dilihat siapa pun yang masuk ke sana**. Tulis juga risiko yang masih ada
2. **`docs/tambah-mesin.md`**: cara menambah mesin baru, dengan satu contoh kecil yang benar-benar jalan
3. **`docs/cek-perangkat.md`**: daftar tes 15 menit untuk iPhone, Android, dan MacBook asli. Untuk tiap langkah, tulis apa yang harus terlihat dan apa yang harus saya foto kalau gagal
4. Jalankan emulasi iPhone, Android, dan Safari (WebKit) di Playwright. Tulis dengan jelas bahwa itu **emulasi**, bukan perangkat asli
5. Periksa bahwa `privat/` dan foto kami tidak ada di git
6. Jalankan `npm run cek:deploy`, lalu pastikan batas ukuran file dan jumlah request gratisnya masih aman

---

## 9. Tahap

| Tahap | Isi |
|---|---|
| **1** | Ukur performa awal, ucapan di foto, dan emote balapan |
| **2** | Ghost dan Kejar Waktu |
| **3** | Gambar final enam bagian pulau, Bemo, dan Bak Mandi |
| **4** | Jurus, Boost Gandengan, perubahan pulau, dan layar loading |
| **5** | Podium 3D |
| **6** | Semua suara |
| **7** | Performa, dokumen, semua tes, dan laporan |

Setelah Tahap 4, naikkan versi trek, karena jurus dan ramp raksasa mengubah jalannya balapan.

Ambil screenshot di 1366x625 dan 1911x907, ditambah satu ukuran HP landscape. Simpan di `docs/visual/balapan-final/`. Screenshot yang memuat foto kami disimpan di `privat/`.

---

## 10. Tes yang wajib lolos

1. Ucapan di foto muncul di kedua layar, kalimatnya persis, dan **foto tidak tertutup** badan, balon, atau label
2. Emote bisa dipakai sambil berbelok tanpa mengubah arah kart
3. Balapan dua pemain: Ghost berikutnya adalah pembalap tercepat, dengan nama yang benar di kedua laptop. Uji saat pemain menang dan saat bot menang
4. Balapan berikutnya lebih lambat: Ghost tetap diganti dengan yang terbaru
5. Ghost finish dengan selisih maksimal 0,1 detik dari waktu aslinya, di 30 fps dan 120 fps
6. Ghost tidak mengubah posisi, tabrakan, item, atau waktu siapa pun. Bandingkan simulasi yang sama dengan Ghost nyala dan mati
7. Ghost bisa dimatikan, pilihannya tetap ada setelah refresh, dan pilihan satu pemain tidak mengubah layar pemain lain
8. Rekaman rusak, terlalu besar, atau dari versi trek lama ditolak tanpa membuat balapan gagal
9. Kejar Waktu memakai lap terbaik dan tidak pernah tertukar dengan Ghost
10. Perubahan pulau dan jurus sama di kedua layar dengan delay 150 ms
11. 30 balapan simulasi per tingkat: semua bot finish dan tidak ada yang tersangkut
12. Semua tes di bagian 12 `PROMPT-PULAU-TEMPURUNG.md` dan bagian 14 `PROMPT-SUARA.md`
13. Buka dan tutup balapan 20 kali tanpa memori yang terus bertambah
14. Semua tes game lain, lobby, dan Kubah Laut tetap lolos
