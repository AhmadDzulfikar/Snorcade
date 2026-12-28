# PROMPT: Go-kart dulu, plus wardrobe dan karakter

Lobby-nya sudah bagus. Jangan ubah gaya gambar, warna, atau hewan yang sudah ada.

File ini melanjutkan `SPEC-ARCADE.md`. Kalau ada yang bertentangan, **ikuti file ini**. Cara kerja di bagian 0 spec tetap berlaku: dialog Syafiq dan Gw sebelum tiap tahap, commit terpisah, update `PROGRESS.md`, dan tanpa em-dash.

---

## 1. Yang berubah dari rencana lama

- **Balapan didahulukan** dan menjadi game pertama yang bisa dimainkan
- Balapannya sekarang **go-kart di arena, dengan bot**. Ini menggantikan bagian 8.3 (Pasar Malam, mobil dan motor)
- **Adu Tepuk ditunda.** Alur mesin dari Fase 3 tetap dibuat, tapi langsung dipakai oleh Balapan
- **Photobooth jangan disentuh.** Saya akan memberi prompt terpisah
- Selama belum jadi, tombol di katak dan kuda nil bertuliskan "Segera buka". Hewannya tetap bangun dan bereaksi, tapi jangan ada tombol "Main" yang tidak melakukan apa-apa

Perbarui `SPEC-ARCADE.md` supaya cocok dengan file ini sebelum mulai menulis code.

---

## 2. Tahap A: Wardrobe, karakter, dan tampilan lobby

### 2.1 Wardrobe bisa dibuka lagi kapan saja

- Tambahkan tombol ikon baju di kanan atas, sejajar dengan tombol musik dan suara. Labelnya "Ganti baju". Shortcut laptop: `C`
- Cermin di lobby juga tetap membuka wardrobe yang sama
- Wardrobe terbuka dengan **karakter yang sedang dipakai**, bukan mulai dari awal
- Ada "Simpan" dan "Batal". Batal mengembalikan semuanya
- Setelah ditutup, posisi di lobby tidak berubah
- Pasangan langsung melihat perubahannya tanpa refresh
- Bisa dibuka di lobby dan di waiting room (status "Siap" otomatis batal). Tidak bisa saat countdown atau balapan

### 2.2 Dua karakter: cowok dan cewek

Langkah pertama di wardrobe adalah memilih **Cowok** atau **Cewek**, dengan dua karakter besar yang bergerak pelan. Setelah itu baru detailnya.

| | Cowok | Cewek |
|---|---|---|
| Kepala | 8 gaya rambut cowok | 8 gaya rambut cewek, atau kerudung (4 gaya) |
| Muka | alis lebih tebal, pilihan kumis tipis atau kacamata | bulu mata, pilihan blush atau kacamata |
| Baju | kaos, kemeja, hoodie, jaket, batik | kaos, blouse, hoodie, cardigan, dress, batik |
| Bawahan | celana panjang, celana pendek | celana panjang, rok panjang, rok pendek |
| Aksesori | topi, peci, headphone, tas | bando telinga, pita, topi, tas |

- **Kerudung hanya ada di Cewek.** Jangan pernah menjadikannya pilihan awal otomatis
- Bentuk badan sedikit berbeda, tapi tetap satu gaya chibi yang sama
- Rambut cowok minimal harus jelas berbeda dari depan, samping, dan belakang: cepak, belah tengah, keriting, gondrong, undercut, poni, jabrik, dan ikal pendek
- Kedua pemain boleh memilih jenis yang sama
- Data karakter lama di `localStorage` tidak boleh bikin error. Saat dibuka pertama kali setelah update, tampilkan pilihan Cowok atau Cewek sekali, lalu pertahankan warna kulit dan warna baju yang masih cocok

### 2.3 Rapikan lobby

- **Zoom kamera terlalu dekat di laptop.** Saya sampai harus memakai zoom browser 75%. Atur supaya di zoom browser 100%, area yang terlihat kira-kira sama dengan tampilan sekarang di 75%. Di HP, pastikan karakter tetap jelas dan minimal satu mesin terlihat utuh
- **Kartu "Pasanganmu belum di sini" menutupi kuda nil.** Ubah menjadi chip kecil yang menyatu dengan status "Sendirian dulu" di kiri atas. Tombol "Salin ajakan" muncul saat chip disentuh
- UI tidak boleh menutupi papan nama mesin, papan skor, atau karakter saat berada di posisi normal

**Selesai kalau:** saya bisa ganti dari karakter berkerudung ke cowok, menyimpan, refresh, dan tetap cowok. Pasangan melihat perubahan itu langsung.

---

## 3. Tahap B: Alur mesin

Buat alur di bagian 6 dan kontrak game di bagian 7 `SPEC-ARCADE.md`: waiting room, dua koin, countdown, main, hasil, main lagi, dan kembali ke lobby.

Tambahan:

- Waiting room Balapan punya dua pilihan: **"Balapan berdua"** (butuh dua koin) dan **"Main sendiri"** (langsung mulai, tidak dihitung di papan skor)
- `npm run bot` harus bisa masuk mesin, memasukkan koin, dan ikut balapan sampai finish, supaya saya bisa mengetes mode berdua sendirian. Ini **pasangan palsu**, berbeda dari bot lawan di bagian 4.5

---

## 4. Tahap C sampai F: Go-kart

### 4.1 Konsep: "Arena Tempurung"

Saat balapan dimulai, kamera masuk ke layar di tempurung kura-kura, dan ternyata di dalamnya ada **arena go-kart mini**.

- Dunianya seperti diorama mainan: low-poly, bentuk gemuk, warna solid, sudut membulat
- Pakai palet yang sudah ada: aspal `karpet`, tepi lintasan selang-seling `tomat` dan `krem`, rumput `mint`, tanda boost `kunyit`
- Pembatas dari tumpukan ban warna-warni. Penontonnya hewan-hewan lobby yang bersorak: katak, kuda nil, dan burung hantu
- Kura-kura menjadi petugas start. Dia mengangkat lampu, lalu bendera kotak-kotak di finish
- Suasana sore hangat. Hindari neon dan glow

Semua harus original. Jangan meniru karakter, lintasan, item, atau tampilan game kart terkenal. **Tidak ada item senjata** di versi ini.

### 4.2 Aturan balapan

| | Berdua | Sendiri |
|---|---|---|
| Peserta | 2 pemain + 4 bot | 1 pemain + 5 bot |
| Lap | 3 | 3 |
| Mode tambahan | tidak ada | **Kejar waktu**: tanpa bot, melawan bayangan lap terbaik sendiri |

- Satu balapan sekitar 80 sampai 100 detik
- Pemain start di barisan belakang, supaya ada serunya menyalip
- Tingkat bot: **Santai**, **Seru** (default), **Ngebut**. Di mode berdua, dipilih bersama di waiting room
- Setelah pemain manusia pertama finish, pemain lain punya 30 detik. Bot yang belum finish diberi waktu perkiraan
- Papan skor lobby hanya membandingkan **dua pemain manusia**. Siapa yang finish lebih dulu mendapat 1 poin, walaupun ada bot di depannya

### 4.3 Rasa mengemudi

Ini yang **paling penting**. Go-kart harus terasa ringan, responsif, dan enak di tikungan sebelum hal lain dikerjakan.

- Model arcade buatan sendiri, bukan physics engine. Fixed timestep 60 Hz, terpisah dari frame rate
- Semua angka ada di satu file, `tuning.ts`. Nilai awal yang boleh disesuaikan:

| Hal | Nilai awal |
|---|---|
| Kecepatan maksimal | 20 m/s |
| Waktu ke 90% kecepatan maksimal | 2,2 detik |
| Kecepatan di rumput | 45% |
| Minimal kecepatan untuk drift | 9 m/s |
| Drift 0,7 detik | boost kecil, 1,2x selama 0,6 detik |
| Drift 1,5 detik | boost besar, 1,3x selama 1,1 detik |

- Belok makin berat saat kencang, tapi tidak pernah terasa kaku
- **Drift:** tahan tombol sambil belok. Asap dan warna percikan menunjukkan tingkat boost, lalu lepas untuk melesat
- **Start cepat:** menekan gas tepat saat lampu terakhir memberi boost kecil. Terlalu cepat membuat ban selip sebentar. Di HP, tombol drift yang dipakai untuk ini
- Tiga area boost di lintasan
- **Nempel di belakang lawan** selama 1 detik memberi sedikit tambahan kecepatan
- Menabrak pembatas: kart meluncur di sepanjang tembok dan melambat, jangan langsung berhenti atau berputar
- Tersangkut lebih dari 2 detik: kembali ke tengah lintasan. Tombol `R` untuk reset manual
- Kamera mengikuti dari belakang dengan halus, sedikit melebar saat boost, dan bergetar kecil saat menabrak. Matikan getaran dan pelebaran kalau `prefers-reduced-motion` aktif

Kontrol:

| | HP (landscape) | Laptop |
|---|---|---|
| Gas | otomatis | W atau panah atas |
| Belok | geser jempol di sisi kiri | A dan D, atau panah |
| Drift | tombol besar kanan | Space |
| Rem | tombol kecil kanan | S atau panah bawah |
| Lihat belakang | tidak ada | Q |

### 4.4 Lintasan

- Satu lintasan dulu, dibuat dari spline tertutup, panjang sekitar 420 m dan lebar 9 m
- Urutannya: lurus panjang di garis start, tikungan lebar, belokan S, tikungan U yang tajam, lurus pendek dengan boost, lalu dua tikungan cepat kembali ke start
- Lintasan datar. Jangan membuat lompatan atau jembatan dulu
- Minimal 12 checkpoint berurutan. Lap hanya dihitung kalau semuanya dilewati, jadi memotong jalan tidak berguna
- Tanda "Salah arah" muncul setelah 1 detik berjalan terbalik
- Data lintasan terpisah dari code game, supaya nanti gampang menambah lintasan baru

### 4.5 Bot lawan

Lima bot hewan dengan sifat berbeda, supaya terasa seperti lawan yang punya karakter:

| Nama | Hewan | Gaya |
|---|---|---|
| Oyen | kucing oranye | nekat, kencang, sering melebar |
| Bebi | bebek | rapi, jarang salah |
| Kambing Joni | kambing | suka menempel dan menutup jalan |
| Tapi | tapir | lambat start, kencang di akhir |
| Cici | cicak | jago di tikungan, lambat di jalan lurus |

- Di mode berdua, pakai 4 dari 5 secara acak
- Bot mengikuti garis balap dengan sedikit variasi, mengerem sebelum tikungan, menghindari kart lain, dan menyalip dari sisi yang kosong
- Bot memakai **batas kecepatan dan aturan yang sama** dengan pemain. Bedanya hanya di keputusan, waktu reaksi, dan tingkat kesalahan
- Bantuan mengejar maksimal 5% dan tidak pernah terlihat curang. Di tingkat Ngebut, matikan
- Kadang bereaksi: melirik saat disalip, atau melompat senang di kursinya saat menyalip

### 4.6 Karakter dan kart

- Pengemudinya adalah **karakter kami sendiri** dalam bentuk low-poly 3D sederhana, dibuat dari data wardrobe yang sama: cowok atau cewek, warna kulit, rambut atau kerudung, warna baju, dan aksesori utama
- Rambut dan kerudung harus dikenali **dari belakang**, karena itu yang paling sering terlihat
- Pilih warna kart (8) di waiting room, disimpan di `localStorage`
- Setiap kart punya nomor dan bendera kecil dengan warna yang mudah dibedakan
- Kart pasangan punya penanda nama yang selalu terlihat, termasuk panah di tepi layar kalau dia di luar pandangan

### 4.7 HUD dan hasil

Saat balapan, tampilkan hanya:

- Posisi besar, misalnya "2 / 6"
- Lap "1 / 3", waktu berjalan, dan lap terbaik
- Minimap kecil dengan titik semua peserta. Titik saya dan pasangan lebih besar
- Kabar singkat: "Lap terakhir!", "Lap tercepat!", "[nama] nyalip kamu!"

Pakai HTML di atas canvas, hormati safe area, dan jangan tertutup jempol.

Layar hasil:

1. Podium 3D berisi tiga teratas yang bereaksi sesuai posisinya
2. Tabel urutan: posisi, nama, total waktu, dan lap terbaik. Baris kami berdua disorot
3. Penghargaan kecil: **Lap tercepat**, **Drift terlama**, **Paling sering menyalip**
4. Tombol "Main lagi" dan "Balik ke lobby"

Rekor, sesuai aturan tanpa database:

- **Lap tercepat sesi ini** beserta namanya, disimpan di memori server dan terlihat di papan skor lobby
- **Rekor pribadi** dan rekaman bayangan untuk Kejar waktu, disimpan di `localStorage`

### 4.8 Suara

WebAudio: mesin yang nadanya mengikuti kecepatan, ban berdecit saat drift, boost, benturan lembut, klik countdown, dan sorakan. Volume mesin jangan melelahkan. Tombol suara yang sudah ada harus berlaku di sini juga.

### 4.9 Multiplayer

- Server menentukan waktu start, status session, dan urutan finish
- Setiap HP menghitung kart-nya sendiri dan mengirim posisi 15 kali per detik. Kart pasangan dihaluskan dengan interpolation buffer sekitar 120 ms
- **Bot harus sama di dua layar.** Satu HP, yang ditunjuk server sebagai host, menghitung semua bot dan mengirim posisinya dalam satu pesan gabungan. HP satunya hanya menampilkan
- Kalau host terputus, server menunjuk HP satunya. Bot melanjutkan dari posisi terakhir tanpa melompat
- Kart pasangan **bisa ditembus** dan jadi agak transparan saat berdekatan. Dengan bot ada senggolan ringan yang hanya menggeser kart sendiri
- Kalau pasangan terputus, balapan **tidak dijeda**. Autopilot mengemudikan kart-nya sampai 20 detik. Kalau dia kembali, dia langsung mengambil alih. Ini menggantikan aturan jeda di bagian 6 spec, khusus untuk Balapan
- Server menolak waktu yang tidak masuk akal, misalnya lap di bawah batas tercepat yang mungkin
- Semua pesan tetap divalidasi dan dibatasi sesuai bagian 10.4 spec

### 4.10 Performa

- Three.js dimuat hanya saat mesin Balapan dibuka. Lobby Phaser berhenti menggambar selama balapan
- Target 60 fps di laptop dan minimal 30 fps di HP
- Batas: sekitar 150 draw call dan 150 ribu segitiga. Pakai instancing untuk ban, pohon, dan penonton
- Bayangan oval sederhana untuk kart di kualitas rendah. Pixel ratio maksimal 2
- Kualitas turun otomatis kalau fps rendah selama 3 detik
- Saat keluar, bersihkan geometry, material, texture, audio, listener, dan WebGL context

### 4.11 Code teman saya

Kalau folder `reference/twelve-word-rally/` ada, baca dulu bagian kamera, rasa mengemudi, efek, dan suaranya. Ambil idenya, sesuaikan ke kontrak game kita, dan cantumkan di `CREDITS.md`. Kalau tidak ada, buat sendiri dari nol.

---

## 5. Urutan pengerjaan

| Tahap | Isi | Berhenti? |
|---|---|---|
| A | Wardrobe, cowok dan cewek, zoom, chip status | Tidak |
| B | Alur mesin dan waiting room | Tidak |
| C | Lintasan dan rasa mengemudi, satu kart, belum ada bot | Tidak |
| D | 5 bot, posisi, lap, HUD, hasil, main sendiri | **TUNGGU SAYA** |
| E | Balapan berdua, host bot, autopilot, reconnect | Tidak |
| F | Kejar waktu, podium, suara, penonton, performa | Selesai |

Setelah Tahap D, minta saya memainkan minimal 5 balapan. Tanyakan tiga hal saja: beloknya terlalu licin atau kaku, drift-nya enak atau tidak, dan bot-nya terlalu gampang atau susah. Sesuaikan `tuning.ts`, lalu lanjut ke Tahap E.

Di Tahap C, buat halaman `/dev/kart` (hanya di development) dengan slider untuk mengubah `tuning.ts` secara langsung, plus tombol untuk menyalin nilainya.

---

## 6. Tes yang wajib lolos

1. Karakter lama yang tersimpan tidak bikin error setelah update
2. Simulasi tanpa layar: 20 balapan per tingkat, semua bot finish dan tidak ada yang tersangkut lebih dari 3 detik
3. Rata-rata waktu bot sesuai urutan tingkat: Santai paling lambat, Ngebut paling cepat
4. Memotong lintasan atau mundur melewati garis start tidak menambah lap
5. Dua browser dengan delay 150 ms: urutan finish dan posisi akhir sama di kedua layar
6. Host terputus di tengah balapan: bot tetap jalan dan balapan selesai
7. Pemain terputus 5 detik lalu kembali: bisa mengemudi lagi di kart yang sama
8. Buka dan tutup Balapan 20 kali: memori dan WebGL context tidak terus bertambah
9. Rasa mengemudi sama di 30 fps dan 120 fps

Jujur di `PROGRESS.md` soal apa yang baru dites di emulator dan belum di iPhone atau Android asli.
