# PROMPT: Balapan v2, "Pulau Tempurung"

Balapan versi sekarang sudah sangat bagus: 3 lap, bot, HUD, waiting room, dan layar hasil. **Pertahankan semua itu.** Tugas ini memperbesar map, menambah loncatan, item, dan kejutan, lalu menaikkan kualitas gambarnya.

Kalau ada yang bertentangan dengan `SPEC-ARCADE.md` atau `PROMPT-BALAPAN.md`, **ikuti file ini**. Cara kerja lama tetap berlaku: dialog Syafiq dan Gw sebelum tiap tahap, commit terpisah, update `PROGRESS.md`, tanpa em-dash.

Mode berdua dikerjakan **setelah** file ini selesai, karena item dan loncatan mengubah cara sinkronisasi. Tapi rancang semuanya supaya siap untuk itu (lihat bagian 9).

Photobooth jangan disentuh.

---

## 1. Rasa yang dicari

Referensi rasa: **Beach Buggy Racing**. Yang diambil hanya idenya:

- Balapan off-road yang ramai, lucu, dan penuh kejutan
- Item dengan peran berbeda: menyerang, bertahan, menjebak, dan ngebut
- Setiap pembalap punya satu jurus khas
- Lintasan punya jalan pintas, rintangan yang bergerak, dan loncatan
- Suspensi empuk: mobil memantul dan terasa ringan

**Jangan menyalin** nama, karakter, mobil, item, lintasan, logo, musik, atau tampilan UI dari Beach Buggy Racing, Mario Kart, atau game lain. Semua harus original dan mengikuti gaya Snorcade.

---

## 2. Perbaiki dulu dari versi sekarang

Ini terlihat dari screenshot saya:

1. **Kart lain menutupi kamera.** Oyen pernah memenuhi pojok kiri bawah layar. Kart yang terlalu dekat dengan kamera harus memudar
2. **Tumpukan ban terlihat seperti sosis bersudut.** Buat ulang dengan bentuk ban yang jelas
3. **Semua finish terlalu rapat.** Posisi 1 sampai 6 hanya selisih 1,8 detik. Di tingkat Seru, targetkan selisih 6 sampai 12 detik, dengan 2 atau 3 lawan yang tetap dekat
4. **Dunia terasa kosong:** rumput polos, pohon jarang, cahaya datar
5. **Layar hasil menutupi mobil.** Geser kamera supaya mobil dan pembalap terlihat di samping tabel

---

## 3. Map baru: Pulau Tempurung

### 3.1 Konsep

Setelah masuk ke layar kura-kura, ternyata arenanya adalah **pulau tropis di punggung kura-kura raksasa yang sedang tidur di laut**. Kepalanya terlihat dari beberapa titik lintasan, bernapas pelan dan sesekali mendengkur.

**Ide khasnya: pulaunya berubah tiap lap.**

| Lap | Kura-kura | Perubahan |
|---|---|---|
| 1 | tidur | Laut surut. Jalan pintas pasir terbuka |
| 2 | mengigau | Air naik dan menutup jalan pasir. Geiser mulai menyembur |
| 3 | bangun | Pulau bergoyang, musik lebih cepat, dan siripnya terangkat menjadi **ramp raksasa** menuju finish |

Perubahan dimulai saat pembalap terdepan masuk lap baru. Beri tanda 3 detik sebelumnya. Tidak boleh ada kart yang terjebak karena perubahan ini.

### 3.2 Ukuran dan kecepatan

| | Sekarang | Target |
|---|---|---|
| Panjang lintasan | sekitar 420 m | **sekitar 1.200 m** |
| Waktu per lap | sekitar 25 detik | **48 sampai 58 detik** |
| Total 3 lap | sekitar 1:19 | **sekitar 2:35 sampai 2:50** |
| Kecepatan maksimal | 20 m/s | **28 m/s** (tampilkan sekitar 100 km/jam) |
| Lebar lintasan | 9 m | 12 m, dan 15 m di garis start |

Karena lebih cepat, perbesar radius tikungan. Perkuat juga **rasa** kencangnya: benda dekat di pinggir jalan, debu, garis angin tipis saat boost, dan kamera yang sedikit melebar. Jangan hanya menaikkan angka kecepatan.

### 3.3 Bagian lintasan

| # | Bagian | Panjang | Isi |
|---|---|---|---|
| 1 | Pantai | 160 m | Garis start, penonton, payung, istana pasir. Ombak menyapu sebagian jalan secara berkala |
| 2 | Dermaga kayu | 130 m | Tikungan panjang di atas air, lalu loncat dari dermaga ke dermaga |
| 3 | Hutan | 230 m | Belokan S menanjak. Jalan bercabang dua, lalu bertemu lagi |
| 4 | Goa kristal | 160 m | Turunan cepat, gelap tapi jelas, keluar menembus air terjun |
| 5 | Tebing | 120 m | **Loncatan besar** dengan pemandangan kepala kura-kura |
| 6 | Kampung | 220 m | Jalan berkelok di antara rumah panggung dan warung. Ada rombongan ayam menyeberang |
| 7 | Sirip | 180 m | Tikungan U, lalu lurus dengan area boost kembali ke pantai |

Aturan desain:

- Selang-seling: setelah bagian sulit, beri bagian lega untuk menyalip atau memakai item
- **Loncatan wajib** selebar jalan dan selalu bisa dilewati pemula. Pasang area boost sebelum celah, supaya kecepatannya pasti cukup
- Sebelum loncatan ada jalan lurus pendek. Tempat mendarat harus lebar dan lurus
- **Dua jalan pintas.** Untungnya maksimal 2 detik, dan harus ada risikonya: sempit, licin, atau bisa jatuh ke air
- Cabang di hutan hampir sama cepat, selisih di bawah 1 detik. Kiri lebih mudah, kanan punya lebih banyak item
- Jalan pintas boleh dikenali dari petunjuk kecil, misalnya jejak kaki atau lampion
- Checkpoint harus mendukung cabang dan jalan pintas, tanpa bisa dicurangi

### 3.4 Map lama tetap ada

Simpan lintasan sekarang sebagai **"Tempurung Mini"** untuk main cepat. Pemain memilih map di waiting room lewat dua kartu bergambar. Default-nya Pulau Tempurung.

---

## 4. Loncat dan medan

- Lintasan sekarang punya ketinggian. Kart mengikuti kemiringan jalan, dan bisa benar-benar terbang
- Tetap memakai model arcade buatan sendiri dengan fixed timestep. Tidak perlu physics engine
- Suspensi terlihat bekerja: badan mobil memantul, roda naik turun, mendarat terasa empuk
- **Gaya di udara:** tekan drift tepat saat lepas dari ramp, lalu karakter melakukan aksi lucu. Mendarat lurus memberi boost kecil. Mendarat miring hanya kehilangan sedikit kecepatan
- Di udara, belok hanya sedikit berpengaruh
- Lama terbang 0,6 sampai 1,2 detik, dan sekitar 2 detik di ramp raksasa lap 3
- Jatuh ke air: burung camar mengangkat kart kembali ke jalan dalam 1,5 detik, menghadap arah yang benar

Jenis medan:

| Medan | Efek |
|---|---|
| Pasir padat | normal, lebih mudah drift |
| Pasir gembur | melambat ke 70% |
| Kayu dermaga | normal, bunyi dan getarannya khas |
| Lumpur | melambat ke 60%, meninggalkan cipratan |
| Air dangkal | melambat ke 75% |

Elemen pada lintasan:

- **Daun boost:** area di jalan yang menambah kecepatan selama 0,8 detik. Sekitar 6 per lap, dan beberapa bagian sengaja tanpa daun
- **Jamur pantul:** melontarkan kart ke jalur atas
- **Geiser** (lap 2 dan 3): melempar kart ke atas. Selalu ada gelembung peringatan 1 detik sebelumnya
- **Kelapa jatuh:** bayangannya terlihat dulu di jalan
- **Ayam menyeberang:** tidak bisa disakiti. Mereka melompat panik sambil berhamburan, dan kart sedikit melambat

---

## 5. Item: "Kotak Bekal"

Item diambil dari kotak bekal yang melayang di jalan, sebanyak 4 baris per lap. Kotak muncul lagi setelah 4 detik. Pemain bisa membawa **2 item**. Setelah diambil, item diacak selama 0,8 detik sebelum bisa dipakai.

Tema item kami adalah **jajanan**, supaya punya ciri sendiri:

| Item | Peran | Efek |
|---|---|---|
| **Es Teh Jumbo** | ngebut | Boost 1,5 detik |
| **Sambal Level 10** | ngebut besar | Boost kuat 3 detik, api dari mulut karakter, belok lebih sulit |
| **Tudung Saji** | bertahan | Melindungi dari satu serangan, selama 6 detik |
| **Klepon Gelinding** | serang lurus | Menggelinding ke depan, memantul 3 kali |
| **Cilok Ngejar** | serang otomatis | Mengejar kart di depan. Bisa dihindari dengan drift tajam atau ditangkis |
| **Tumpahan Boba** | jebakan | Dijatuhkan di belakang, membuat licin |
| **Kerupuk Raksasa** | halangan | Tembok kerupuk di jalan. Hancur saat ditabrak dan memperlambat |
| **Awan Hujan** | ganggu pemimpin | Mengikuti posisi 1 selama 4 detik, jalannya jadi licin |
| **Tarik Layangan** | mengejar | Mengait kart di depan dan menarik kita mendekat |

Aturan supaya seru tapi tidak menyebalkan:

- **Isi kotak tergantung posisi.** Posisi depan lebih sering dapat item bertahan dan jebakan. Posisi belakang lebih sering dapat item ngebut dan mengejar
- Kena serangan: berputar maksimal **1 detik**, lalu kebal selama **2,5 detik**
- Tidak ada item yang membalik arah kontrol atau menutup layar sepenuhnya
- Peringatan jelas saat ada yang mengejar: ikon di bawah layar dan suara
- Tidak ada item selama 5 detik pertama balapan
- Hapus bantuan kecepatan untuk bot yang tertinggal. Item sudah menggantikannya
- Semua peluang item ada di satu tabel, `itemTable.ts`

Kontrol: **E** atau klik di laptop, tombol item di kanan atas tombol drift di HP. Tahan S sambil memakai item untuk melemparnya ke belakang, khusus Klepon.

---

## 6. Jurus pembalap

Setiap pembalap punya satu jurus yang bisa dipakai **sekali per balapan**. Tombol `F`, atau ketuk foto karakter di HP.

Pemain memilih satu di waiting room:

| Jurus | Efek |
|---|---|
| **Klakson Telolet** | Kart di sekitar terdorong menyingkir |
| **Mode Bajaj** | Bisa belok sangat tajam tanpa kehilangan kecepatan selama 4 detik |
| **Bekal Ibu** | Langsung mengisi dua slot dengan item acak yang bagus |
| **Karpet Terbang** | Melayang 3 detik, kebal terhadap medan lambat dan jebakan |

Jurus bot:

| Bot | Jurus |
|---|---|
| Oyen | Zoomies: ngebut zig-zag tanpa kendali |
| Bebi | Barisan anak bebek mengikuti dan menangkis satu serangan |
| Kambing Joni | Seruduk: melesat dan mendorong kart di depannya |
| Tapi | Tidur sebentar, lalu boost panjang |
| Cici | Menempel di tembok, jadi tikungan tidak melambatkannya |

**Khusus mode berdua nanti:** kalau kami berdampingan selama 2 detik, kedua kart dapat **"Boost Gandengan"**. Bisa dipakai lagi setelah 15 detik. Siapkan kodenya sekarang, aktifkan di mode berdua.

---

## 7. Bot

- Bot bisa meloncat, memilih cabang, memakai jalan pintas, dan memakai item serta jurus sesuai sifatnya
- Santai: jarang memakai jalan pintas, item dipakai asal. Seru: masuk akal. Ngebut: menyimpan Tudung Saji saat memimpin dan mengincar jalan pintas
- Bot juga saling menyerang. Maksimal 40% serangan bot boleh diarahkan ke pemain
- Pembalap di belakang pemain tidak boleh menyerangnya lebih dari satu kali dalam 5 detik

---

## 8. Gambar dan suasana

Target: **terlihat seperti game indie yang jadi, bukan prototype.** Tetap lucu, gemuk, dan hangat, sesuai palet Snorcade. Tambahkan warna tropis: laut toska, pasir krem hangat, hutan hijau pekat, dan langit sore peach.

### 8.1 Sumber asset

1. **Buat sendiri** semua yang jadi ciri khas: kura-kura raksasa, kart, karakter, bot, item, gerbang start, ramp
2. **Boleh memakai asset CC0** untuk pengisi: pohon, batu, rumput, pagar, perahu, rumah. Cek halaman resmi Kenney, Quaternius, dan KayKit. Pastikan lisensinya CC0 di halaman setiap paket, lalu catat nama, link, dan lisensi di `CREDITS.md`
3. Kalau tidak bisa mengunduh, beri saya daftar link dan folder tujuannya, lalu lanjut memakai bentuk sementara
4. Semua asset harus **disamakan**: warna memakai palet kita, sudut membulat, dan ukuran detail setara. Jangan sampai terlihat campuran dari beberapa game
5. Format GLB, digabung dan dikompres. Total download untuk map ini di bawah 12 MB

### 8.2 Kart

Tiga bentuk yang performanya sama, hanya beda tampilan:

- **Buggy pantai:** ban besar, roll bar, papan selancar di belakang
- **Bemo mini:** roda tiga, terpal, dan stiker lucu
- **Bak mandi:** bak mandi beroda dengan bebek karet dan busa

Detail wajib: velg berputar, roda depan berbelok, suspensi, knalpot, lampu rem, dan bodi yang kotor setelah melewati lumpur.

### 8.3 Dunia

- Langit bergradasi dengan awan gemuk, matahari sore, dan pulau kecil di kejauhan
- Laut bergerak dengan buih di tepi pantai
- Pinggir jalan rapat dan berlapis: benda kecil di dekat jalan, benda sedang, lalu siluet besar di belakang
- Tekstur jalan yang jelas bedanya antara pasir, kayu, tanah, dan batu, dengan bekas ban
- Setiap bagian punya warna dan suasana sendiri, supaya pemain tahu posisinya tanpa melihat minimap
- Penonton hewan yang bergerak, umbul-umbul 17-an, lampion, warung, dan jemuran di kampung
- Mata kura-kura raksasa mengikuti pembalap terdepan di lap 3

### 8.4 Cahaya dan efek

- Satu matahari hangat, cahaya langit, bayangan lembut di sekitar pemain, dan kabut warna di kejauhan
- Bayangan di sudut dan di bawah benda dibuat permanen lewat vertex color, supaya murah
- Tone mapping dan warna akhir konsisten. Bloom sangat tipis, hanya untuk boost dan kristal
- Partikel: debu pasir, cipratan air, daun, percikan drift, asap, dan serpihan kerupuk
- Efek kena serangan yang lucu, misalnya kart penuh boba

### 8.5 Suara

Suara berbeda untuk pasir, kayu, air, dan goa (bergema). Setiap item punya suara khas. Musik santai di lap 1 dan 2, lalu lebih cepat di lap 3.

### 8.6 Cara menilai gambarnya

Siapkan **10 titik kamera tetap**, satu atau lebih di setiap bagian. Untuk tiap bagian:

1. Ambil screenshot di ukuran laptop dan HP
2. Nilai sendiri 1 sampai 5 untuk: jalan mudah terbaca, siluet, kepadatan pinggir jalan, cahaya, kekompakan gaya, dan kelucuan
3. Perbaiki yang nilainya di bawah 4, lalu ambil ulang. Lakukan minimal 3 putaran
4. Simpan perbandingan sebelum dan sesudah di `docs/visual/`

Jangan bilang selesai hanya karena tidak ada error. **Lihat gambarnya.**

---

## 9. Siap untuk mode berdua

Belum dibuat sekarang, tapi jangan membuat keputusan yang menyulitkannya:

- Semua keacakan memakai seed dari session: isi kotak, cabang yang dipilih bot, ayam, dan kelapa
- Ombak, geiser, dan perubahan pulau mengikuti waktu balapan, bukan waktu tiap HP
- Item yang dilempar dijelaskan lewat satu pesan: jenis, posisi awal, arah, waktu, dan target
- Yang menentukan kena atau tidak adalah **HP korban**, supaya tidak ada yang merasa kena dari jauh
- Pengambilan kotak bekal disahkan server

---

## 10. Performa

| | Laptop | HP |
|---|---|---|
| Target | 60 fps | minimal 30 fps |
| Draw call | 250 | 120 |
| Segitiga terlihat | 350 ribu | 120 ribu |
| Bayangan | lembut, di sekitar pemain | oval sederhana |

- Bagi map per bagian, dan gambar hanya bagian yang dekat
- Pakai instancing untuk tanaman, pagar, dan penonton. Benda jauh memakai versi sederhana
- Partikel memakai ulang objek yang sama
- Kualitas turun otomatis saat berat. Jalan, rintangan, dan peringatan tidak boleh ikut dihilangkan
- Layar loading menampilkan kura-kura tidur dan satu tips singkat

---

## 11. Urutan pengerjaan

| Tahap | Isi | Berhenti? |
|---|---|---|
| 1 | Perbaikan di bagian 2, dan pilihan map | Tidak |
| 2 | Pulau Tempurung versi polos: ketinggian, loncatan, cabang, jalan pintas, kecepatan baru | Tidak |
| 3 | Item, elemen lintasan, dan bot yang bisa memakainya | Tidak |
| 4 | Bagian Pantai saja dengan kualitas gambar **final**, plus satu kart final | **TUNGGU SAYA** |
| 5 | Gambar final untuk semua bagian, kart, karakter, dan bot | Tidak |
| 6 | Jurus, perubahan pulau tiap lap, suara, dan musik | Tidak |
| 7 | Performa, tes, dan penyetelan akhir | Selesai |

Di titik berhenti, saya mau memainkan 3 lap penuh di map polos dan melihat Pantai versi final. Tanyakan ke saya: kecepatannya, loncatannya, item yang paling seru dan paling menyebalkan, dan gaya gambarnya. Ubah sesuai jawaban saya sebelum mengerjakan bagian lain.

Setelah Tahap 7 selesai, lanjutkan Tahap E dari `PROMPT-BALAPAN.md` (balapan berdua).

---

## 12. Tes yang wajib lolos

1. Simulasi 30 balapan per tingkat: semua bot finish, dan tidak ada yang tersangkut lebih dari 3 detik di loncatan, cabang, atau goa
2. Loncatan wajib berhasil dilewati dengan kecepatan terendah yang mungkin, di 30 fps dan 120 fps
3. Waktu lap bersih tanpa item ada di antara 48 dan 58 detik
4. Jalan pintas menghemat maksimal 2 detik, dan cabang hutan berselisih di bawah 1 detik
5. Setiap baris kotak bekal bisa diambil tanpa keluar dari jalur normal
6. Pemimpin di awal lap 3 menang antara 45% dan 65% dari simulasi. Kalau di luar itu, setel `itemTable.ts`
7. Pemain tidak pernah kena lebih dari 1 serangan dalam 2,5 detik
8. Air yang naik di lap 2 tidak menjebak kart yang sedang ada di jalan pasir
9. Map lama tetap bisa dimainkan seperti sebelumnya
10. Buka dan tutup balapan 20 kali: memori dan WebGL context tidak terus bertambah
