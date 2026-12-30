# PROMPT: Adu Kata, bot dengan kosakata B2 sampai C2

Adu Kata sudah selesai dan sudah saya suka. Tugas ini hanya membuat **bot memakai kata yang lebih sulit**, supaya saya sekalian belajar vocabulary B2, C1, dan C2.

Kalau bertentangan dengan `PROMPT-ADU-KATA.md`, **ikuti file ini**. Tulisan di chat dan UI tanpa em-dash.

**Jangan mengubah:** gambar, tata letak pertarungan, rumus kerusakan, huruf spesial, jimat, dan mode melawan pasangan.

---

## 0. Aturan kerja

1. Kerjakan semua tahap di bagian 7 berurutan **tanpa bertanya dan tanpa berhenti**
2. Commit dulu kalau ada pekerjaan yang belum di-commit. Beri tag `sebelum-kosakata`
3. Kalau kurang jelas, pilih yang paling sederhana, catat di `PROGRESS.md`, lalu lanjut
4. Commit setiap bagian yang jalan. **Jangan deploy atau push**
5. Tulis penjelasan tiap tahap dalam dialog `🧑🏻‍🚀 Syafiq` dan `🧛🏻‍♂ Gw` di `docs/kosakata-dialog.md`
6. Paling akhir, tulis `LAPORAN-KOSAKATA.md`, maksimal satu halaman

---

## 1. Hasil percobaan

Ini sudah disimulasikan dengan papan 16 huruf dan aturan kita sekarang. Peluangnya hampir selalu ada, jadi **papan tidak perlu diubah**. Yang perlu diubah hanya cara bot memilih:

| Yang diukur | Hasil |
|---|---|
| Papan yang bisa membentuk minimal satu kata C1 atau C2 (5 huruf ke atas) | 98% |
| Rata-rata pilihan kata dari `kosakata-sulit.csv` per papan | 35 kata |
| Di antaranya yang C1 atau C2 | 11 sampai 12 kata |

Sekarang bot memilih dari kata yang **paling umum**, jadi kata sulit hampir tidak pernah keluar.

---

## 2. Data

### 2.1 Daftar kata

`kosakata-sulit.csv` berisi **1.115 kata** dengan kolom `kata, level, jenis, sumber`: 503 B2, 345 C1, 264 C2, dan 3 B1 dari foto catatan saya. Urutannya dari yang paling sering bisa dibentuk di papan.

- Pindahkan ke `content/kosakata/`
- Level B2 berasal dari **CEFR-J Vocabulary Profile 1.5** (Tono Laboratory, TUFS). Level C1 dan C2 dari **Octanove Vocabulary Profile 1.0**, lisensi **CC BY-SA 4.0**. Repo: `github.com/openlanguageprofiles/olp-en-cefrj`
- Cantumkan keduanya di `CREDITS.md` dan di halaman info game. Daftar ini adalah hasil olahan, jadi tulis juga bahwa isinya sudah disaring, dan file turunannya tetap CC BY-SA 4.0
- Enam kata dari foto saya tidak ada di kedua daftar: compelling, deteriorate, juristic, allocate, validate, optimize. Levelnya perkiraan, jadi beri tanda di data
- Level adalah perkiraan, bukan nilai mutlak. **Jangan mengarang level** untuk kata di luar daftar

### 2.2 Isi setiap kata

Buat `content/kosakata/arti.csv`:

| Kolom | Contoh |
|---|---|
| kata | `meticulous` |
| arti | `sangat teliti` |
| contoh | `She is meticulous about her work.` |
| arti contoh | `Dia sangat teliti dalam pekerjaannya.` |
| cara baca | `muh-TIK-yuh-lus` |

- **Arti** maksimal 2, singkat, sesuai jenis katanya. Pilih arti yang paling sering dipakai di level itu. Contoh: `gale` ditulis `angin kencang`
- **Contoh** ditulis sendiri, 5 sampai 10 kata, dengan kata lain yang mudah. Kalimatnya harus membantu menebak artinya
- **Cara baca** dibuat dengan script dari CMU Pronouncing Dictionary, bukan ditebak. Suku kata yang ditekan ditulis dengan huruf besar. Kalau katanya tidak ada di sana, kosongkan
- Kerjakan per 100 kata. Urutan: C1 dan C2 dulu, lalu B2
- Bandingkan artinya dengan FreeDict yang sudah ada dan **Wordnet Bahasa** (lisensi MIT). Kalau berbeda jauh, periksa lagi. Kalau tetap tidak yakin, tandai `cek` dan **jangan dipakai bot**
- Periksa ulang seluruh hasil sekali lagi setelah selesai, terutama kata dengan banyak arti seperti `bout`, `gale`, dan `prone`
- Buang kata yang merupakan hinaan, atau yang tidak pantas

---

## 3. Cara bot memilih kata

**Prinsip: panjang kata menentukan sakitnya serangan. Level kata menentukan pelajarannya. Keduanya diatur terpisah.** Jadi bot Santai tetap bisa mengeluarkan kata C1 yang pendek seperti `avid`, tanpa membuat kita cepat kalah.

### 3.1 Jatah

| Tingkat | Kerusakan yang dicari | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|
| Santai | 4 sampai 13 | 15% | 40% | 28% | 17% |
| Seru | 8 sampai 20 | 5% | 30% | 38% | 27% |
| Jago | 13 sampai 34 | 0% | 20% | 42% | 38% |

Angka level adalah **sasaran undian** setiap ronde. Hasil akhirnya sedikit lebih rendah, karena bergantung pada huruf yang ada.

### 3.2 Langkah setiap ronde

1. Cari semua kata yang bisa dibentuk dan punya arti yang sudah diperiksa. Buang yang sudah dipakai di pertarungan ini
2. Undi sasaran level sesuai jatah
3. Ambil kata yang kerusakannya masuk rentang. Kalau tidak ada, ambil 6 yang paling dekat
4. Beri nilai:

```
nilai = 1.0 * posisi kerusakan di rentang (0 sampai 1)
      + 0.9 * (level - B1) / 3                 // B1=0, C2=1
      + 0.8   kalau levelnya sama dengan sasaran
      - 0.25 * jarak ke sasaran level
      - 0.5  * berapa kali muncul akhir-akhir ini (maksimal 2)
      + 0.7   kalau waktunya diulang (bagian 4.2)
```

5. Ambil 5 teratas, lalu undi dengan bobot 5, 4, 3, 2, 1. Dengan begitu bot tidak kaku dan tidak selalu sempurna

Hasilnya:

- Kata **panjang dan sulit** selalu menjadi pilihan utama
- Kata sulit yang lebih pendek mengalahkan kata mudah yang sedikit lebih panjang
- Kalau ada kata yang bisa mengakhiri pertarungan: Jago mengambilnya 80%, Seru 50%, dan Santai 20%

### 3.3 Hasil simulasi rumus ini

| Tingkat | Rata-rata kerusakan per ronde | Ronde untuk menghabiskan 100 darah | C1 dan C2 yang keluar |
|---|---|---|---|
| Santai | 10,8 | 9,8 | 28% |
| Seru | 14,0 | 7,6 | 50% |
| Jago | 19,4 | 5,6 | 56% |

**Tingkat kesulitannya tidak boleh berubah jauh.** Ukur dulu rata-rata kerusakan bot yang sekarang. Kalau hasil baru berbeda lebih dari 10%, geser rentang kerusakannya, bukan jatah levelnya.

### 3.4 Sifat lawan

- **Profesor Uhu** hanya memakai C1 dan C2 kalau tersedia
- Bebi memilih kata yang bermakna baik kalau ada, Oyen memilih kata yang terdengar sombong, dan Tapi memilih kata yang berhubungan dengan tidur atau lambat. Beri tanda tema pada sekitar 25 kata per lawan, dengan tambahan nilai 0,3

### 3.5 Pilihan pemain

Di papan pilihan, dekat "Tanpa waktu", tambahkan **"Kata lawan": Biasa atau Naik Kelas**. Awalnya **Naik Kelas**. Biasa memakai perilaku yang lama, untuk yang mau main santai.

---

## 4. Supaya benar-benar nempel di kepala

### 4.1 Saat bot menyerang

- Di papan katanya ada **label level kecil**: `B2` hijau, `C1` kuning, `C2` merah, selalu dengan tulisannya
- Kata C1 dan C2 tampil **3,5 detik** bersama artinya, bukan 2 detik. `Spasi` untuk lanjut
- Di bawah arti ada cara bacanya, kecil

### 4.2 Diulang dengan jarak

Kata yang pernah dilihat sebaiknya muncul lagi setelah beberapa waktu:

- Setiap kata sulit yang dipakai bot dicatat di browser: kapan dan berapa kali
- Waktunya diulang setelah 2, 5, lalu 12 pertarungan
- Saat kata itu muncul lagi, artinya **disembunyikan 1,5 detik** dengan tulisan "Ingat artinya?", lalu terbuka sendiri. Tidak ada jawaban yang harus diketik dan tidak ada hukuman

### 4.3 Kata Curian

Kalau kita memakai kata yang **pernah dipakai bot melawan kita**, muncul "Kata Curian!" dan kerusakannya **+20%**. Lawannya kaget.

Supaya ada kesempatan, setiap 3 ronde isi ulang papan pemain diatur supaya minimal satu kata dari Buku Kata bisa dibentuk. **Jangan memberi tahu** kata apa. Aturan papan yang adil tetap berlaku.

### 4.4 Buku Kata

- Setiap kata membuka satu kartu: kata, level, cara baca, arti, contoh, dan arti contoh. Contoh susunannya seperti catatan tangan di buku bergaris
- Saring menurut level: Semua, B2, C1, C2
- Tampilkan "C1: 34 dari 345" sebagai kemajuan
- Tombol **"Latihan 1 menit"**: 5 kata dari Buku Kata, pilih arti yang benar dari 4 pilihan. Salah: tampilkan kartunya, lalu lanjut
- "Salin semua" menyertakan level, arti, dan contoh

### 4.5 Layar hasil

Di bawah hasil, tampilkan **"Kata baru hari ini"**: maksimal 3 kata tersulit yang keluar, dengan arti dan contohnya. Kalau kita yang memakainya, tulis "Kamu yang nemu ini".

---

## 5. Batasan

- Kata milik pemain tidak dibatasi level. Semua kata sah tetap sah
- Data kosakata dimuat hanya saat Adu Kata dibuka, di bawah 400 KB sebelum kompresi
- Pemilihan kata tetap di Web Worker, di bawah 50 ms di laptop biasa
- Catatan belajar disimpan di browser saja. Tidak dikirim ke server

---

## 6. Tes yang wajib lolos

1. 400 pertarungan simulasi per tingkat: C1 dan C2 minimal 23% di Santai, 45% di Seru, dan 50% di Jago
2. Kerusakan rata-rata bot berbeda maksimal 10% dari sebelum perubahan
3. Setiap kata yang dipakai bot punya arti yang sudah diperiksa
4. Bot tidak mengulang kata dalam satu pertarungan, dan dalam 20 pertarungan memakai minimal 100 kata berbeda
5. 16 kata dari foto catatan saya ada dan punya kartu lengkap
6. Kata Curian hanya aktif untuk kata yang benar-benar pernah dipakai bot
7. Mode "Biasa", Petualangan, dan melawan pasangan berjalan seperti sebelumnya
8. Papan kata tidak berubah tinggi, dan arti tidak tertutup efek
9. Semua tes lama tetap lolos

---

## 7. Tahap

| Tahap | Isi |
|---|---|
| **1** | Ukur bot yang sekarang, masukkan daftar kata, dan rumus pemilihan dengan simulasinya |
| **2** | Arti, contoh, dan cara baca: C1 dan C2 |
| **3** | Arti, contoh, dan cara baca: B2 |
| **4** | Label level, pengulangan, Kata Curian, dan pilihan "Naik Kelas" |
| **5** | Buku Kata, Latihan 1 menit, dan layar hasil |
| **6** | Screenshot di 1366x625 dan 1911x907, semua tes, dan laporan |

Di laporan, tampilkan 30 kata acak beserta arti dan contohnya, supaya saya bisa menilai mutunya.
