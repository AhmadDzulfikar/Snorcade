# Progress

Terakhir diperbarui: 31 Desember 2026. Sedang mengerjakan main rame-rame (`PROMPT-RAME-RAME.md`), lihat bagian pertama di bawah.
Spec yang berlaku: `SPEC-ARCADE.md` (versi tanpa database, login, dan tiket). Versi lama diabaikan.


## Main rame-rame sampai 6 orang (branch `lobby-adu-kata`)

Spesifikasinya `PROMPT-RAME-RAME.md`, penjelasannya `docs/rame-rame-dialog.md`. Tag `sebelum-rame-rame` adalah keadaan sebelum mulai. Belum di-push dan belum di-deploy.

- [x] Tahap 1: kart menumpuk di Garasi. Tag `perbaikan-kart`, bisa di-deploy duluan.
- [x] Tahap 2: rekaman perilaku berdua, room 6 orang, dan Puzzle 6.
- [x] Tahap 3: Balapan sampai 6 orang.
- [x] Tahap 4: Photobooth sampai 4 laptop.
- [x] Tahap 5: hompimpa.
- [x] Tahap 6: Kubah Laut untuk semua orang.
- [ ] Tahap 7: pengukuran, screenshot, semua tes, dokumen, dan laporan. **Berhenti di sini, 31 Desember 2026 sore.**

Sisa Tahap 7, urut:

1. Uji ketahanan 30 menit, `npx tsx scripts/awet.ts 30`, dari awal. Yang tadi dihentikan di menit ke-7, jadi belum dihitung. **Yang perlu diperhatikan:** browser diam di 16,5 sampai 17,5 MB, tapi memori server naik terus, 188, 196, 208, 225, 229 MB. Belum tahu apakah itu bocor atau hanya belum dibersihkan. Kalau masih naik sampai menit ke-30, cari sebabnya.
2. Build ulang, lalu tes baru yang **belum pernah dijalankan**: dua tes "kuota habis" di `tests/e2e/depan.spec.ts`.
3. `npx tsx scripts/ukur-kuota.ts` (belum pernah dijalankan), lalu perbarui tabel "Perkiraan pemakaian free plan" di `README.md`, yang masih angka lama.
4. Screenshot `npx tsx scripts/potret-rame.ts lobby|garasi|balap|undian|foto` ke `docs/visual/rame-rame/`. Kubah Laut sudah ada di `privat/rame-rame/`.
5. Satu putaran penuh semua tes. Sejak perubahan besar, tesnya baru dijalankan per bagian. `ramai-balap` (unit) belum diulang setelah dua tesnya dibetulkan. Setelah itu `npm run cek:deploy`, tanpa deploy.
6. Dialog Tahap 7, `LAPORAN-RAME-RAME.md`, dan commit akhir.

Untuk laporan, soal TURN: 1.000 GB pertama gratis, lalu $0,05 per GB. Empat laptop yang semuanya lewat TURN memakai sekitar 2,2 GB per jam. Belum pasti apakah akunnya harus punya kartu pembayaran.

Yang diputuskan sendiri:

- **Paket gabungan baru dipakai mulai dari tiga orang.** Berdua, posisinya tetap diteruskan langsung, supaya tidak ada tambahan delay sedikit pun.
- **Kapasitas room ditulis sekali di `shared/config.ts`, kapasitas mesin di `shared/mesin.ts`.** Kubah Laut tidak punya angka sendiri.
- **Label nama yang kalah tempat hilang sepenuhnya**, bukan setengah pudar, karena dua label yang samar-samar bertumpuk tetap tidak terbaca. Hanya berlaku mulai dari tiga orang.
- **Papan skor lebih dari empat orang memakai dua kolom**, supaya hurufnya tetap terbaca tanpa membesarkan papannya.
- **Hitungan 20 detik di garasi hanya untuk tiga orang ke atas.** Berdua tetap menunggu dua-duanya siap, seperti dulu.
- **Yang tidak siap ditinggal di garasi**, dan langsung ikut di balapan berikutnya tanpa masuk ulang.
- **Kart yang diam mengirim kabar tiap 0,6 detik**, bukan berhenti total, supaya server tidak mengira dia putus.
- **Host dipilih tepat sebelum lampu hijau** dari kabar yang paling teratur. Berdua, hostnya tetap kursi pertama.
- **Kalau semua memilih frame yang sama, tidak ada undian.** Latarnya yang paling banyak dipilih, dan kalau seri diambil acak.
- **Menyiapkan kamera dibatasi 90 detik setelah dua orang siap**, dan yang belum siap ikut di sesi berikutnya. **Laptop yang masih mengunduh atau memanaskan AI-nya bukan orang yang diam**, jadi dia ditunggu sampai paling lama 3 menit. Yang sambungannya putus sebentar juga tetap dihitung.
- **Bug yang baru ketahuan dari mengulang tes:** tes empat laptop lolos sekali, lalu gagal 2 dari 4 kali. Selama AI kamera memanas, halamannya bisa beku belasan detik, server mengira dia putus, dan tiga orang lainnya langsung berangkat tanpa dia. WiFi yang tersendat sebentar akan membuat hal yang sama. Sudah dibetulkan, dan ada tesnya di `foto-ramai.test`.
- **Pasangan yang memakai gambar cadangan tetap mencoba video langsung tiap 15 detik.** Laptop yang sedang sibuk terbukti bisa gagal sekali padahal jaringannya tidak memblokir.
- **Tombol Gantian hanya muncul kalau booth-nya penuh empat orang.** Berdua, layar hasilnya sama seperti dulu.
- **Joget sendiri dianggap santai**: tidak ada panah, tidak ada hitungan, dan tidak memanggil paus.
- **Jeda periskop 15 detik dan paus 60 detik hanya berlaku mulai dari tiga orang.**
- **Botol tanpa memilih penerima hanya bisa saat berdua.** Kalau penerimanya sudah pergi, botolnya kembali ke pengirim.
- **Uji ketahanan mengukur memori Durable Object lewat inspector**, bukan memori seluruh proses. Server lokal punya alat rekam jejak yang tidak ada di Cloudflare, dan itu yang tadinya terlihat seperti bocor.

### Hasil tes wajib (bagian 10)

"Browser" berarti beberapa browser sungguhan di satu laptop. "Tiruan" berarti pemain tanpa browser yang memakai kode aturan dan jaringan yang sama.

| No | Dites | Cara | Tesnya |
|---|---|---|---|
| 1 | Kart tidak menumpuk | Browser, Chromium dan WebKit | `garasi.spec` |
| 2 | Berdua sama seperti dulu | Tiruan, pesan dibandingkan dengan rekaman lama, ditambah semua tes browser lama | `rekaman-berdua.test` |
| 3, 17 | Orang ketujuh, orang ketiga di meja, rebutan kursi | Tiruan | `room-ramai.test`, `kubah-ramai.test` |
| 4 | Enam pemain, delay 150 ms, jitter 50 ms | Browser dan tiruan | `ramai-balap.spec` |
| 5, 6 | Host keluar dua kali, dua orang putus bersamaan | **Tiruan saja** | `ramai-balap.test` |
| 7 | Satu orang tidak siap | Browser dan tiruan | `ramai-balap.spec` |
| 8, 9, 10 | Photobooth empat laptop, satu pasang diblokir, semua diblokir | Browser | `foto-ramai.spec` |
| 11 | Wajah tidak tertutup | Hitungan untuk semua frame | `foto-susunan.test` |
| 12, 13 | Hompimpa 10.000 kali, pilihan tidak bocor | Tiruan | `foto-ramai.test` |
| 14 | Enam orang 30 menit | Satu browser dan lima bot | `scripts/awet.ts` |
| 15 | Semua masuk Kubah Laut | Dua browser dan empat pemain tiruan | `kubah-ramai.spec` |
| 16 | Kartu dan botol hanya ke penerimanya | Browser dan tiruan | `kubah-ramai` |
| 18 | Semua tes lama | | lihat baris berikut |


## Adu Kata (branch `lobby-adu-kata`)

Spesifikasinya `PROMPT-ADU-KATA.md`, laporannya `LAPORAN-ADU-KATA.md`, penjelasannya `docs/adu-kata-dialog.md`. Tag `sebelum-adu-kata` adalah keadaan sebelum mulai. Semua tahap selesai.

| Bagian | Tempatnya |
|---|---|
| Aturan, papan, solver, arti, semua angka | `shared/adu-kata/`, dipakai server, layar, bot, dan tes |
| Data | `content/arti-tambahan.csv`, `content/kata-terlarang.txt`, `content/kata-hidup.ts`, digabung `npm run kata:build` ke `public/kata/v1/` |
| Server | `server/games/kata.ts` |
| Layar | `client/games/kata/`, gambarnya di `seni/`, suaranya di `client/audio/resep/kata.ts` |
| Ruang tunggu | `client/games/kata/tunggu.ts`, menumpang ruang tunggu bersama dari lobby baru |

Yang diputuskan sendiri:

- **Papan ditanami satu kata umum 6 huruf**, bukan diacak lalu diperiksa. Jadi server bisa membuat papan adil tanpa kamus.
- **Es melawan bot, atau saat "Tanpa waktu", mengurangi serangan berikutnya 20%**, karena bot tidak peduli waktu.
- **Mode, lawan, tingkat, dan "Tanpa waktu" digabung jadi satu nomor**, supaya lewat jalur pilihan ruang tunggu yang sudah ada.
- **Kata bos di mode berdua dihitung laptop pemain**, bukan server. Dua laptop menghitung kata yang sama, server memakai yang pertama sampai.
- **Berdua lawan bos: darah tim 150, bos 260, serangan bos x1,5.** Darah 130 di tabel terlalu cepat habis kalau dikeroyok.
- **Pelangi yang dipakai untuk Q langsung menjadi Qu.**
- **Jeda karena terputus paling lama 30 detik per orang per pertarungan**, bukan per kejadian.
- **Tapi bangun dengan serangan x3,4 dan Joni menyeruduk x1,25**, hasil penyetelan simulasi.
- **Arti yang kasar atau menyesatkan di kamus asli dikosongkan**, dan katanya tetap sah.
- **Buku Kata dan progres Petualangan disimpan di browser masing-masing.** Tidak ikut pindah laptop.

### Hasil tes wajib (bagian 13)

| No | Dites | Hasil |
|---|---|---|
| 1 | 1.000 papan acak | Lolos, diperiksa solver yang terpisah dari pembuat papannya |
| 2, 3 | HEAVY, RUNNING, kata tanpa arti, 300 kata teratas | Lolos |
| 4, 5 | 501 pertarungan, bos, dan keadilan kursi | Lolos. 7 sampai 10 ronde, bos rata-rata di bawah 13 |
| 6 | Kata lawan tidak ada di pesan jaringan | Lolos, di server dan di dua browser |
| 7 | Putus dan refresh di tengah ronde | Lolos |
| 8 | Mengetik cepat, termasuk M, C, dan G | Lolos |
| 9 | Muat di 1366x625, 1440x780, 1920x910 | Lolos di Chromium dan WebKit. Safari asli belum |
| 10 | Kata hinaan | Lolos untuk daftar di `content/kata-terlarang.txt` |
| 11 | Buka tutup 20 kali | Lolos. 17,1 ke 17,5 MB |
| 12 | Tes balapan, photobooth, lobby | Lolos: laptop, layar Android, dan WebKit iPhone |
| 13 | Ubin dalam hitam putih | Dilihat sendiri, `docs/visual/adu-kata/ubin-hitam-putih.jpg` |
| 14 | Arti tidak tertutup efek, tinggi papan tetap | Lolos |

`npm run bot` sudah memainkan mode pasangan dan bos sampai selesai.

Angka dari simulasi, pemain dengan kosakata menengah: Santai 87%, Seru 63%, Jago 33%. Petualangan: Bebi 99%, Tapi 72%, Cici 57%, Joni 53%, Oyen 55%, Uhu 34%. Berdua lawan bos 53%. Selisih menang kursi pertama dan kedua 1,3% dari 4.800 pertarungan.

## Lobby baru (branch `lobby-adu-kata`, tag `lobby-baru`)

Spesifikasinya `PROMPT-RAPIIN-LOBBY.md`, laporannya `LAPORAN-LOBBY.md`. Semua tahap selesai.

- Denah di `shared/world.ts` (`OBJEK` bisa dipakai, `HIASAN` hanya bisa ditabrak). Gambarnya di `client/art/ruangan.ts`. Dinding, lantai, dan karpet jadi satu gambar besar yang dibuat sekali.
- Di laptop kameranya diam dan seluruh ruangan terlihat. Di HP kameranya mengikuti pemain.
- Ruang tunggu bersama ada di `client/mesin/ruangTunggu.ts`. Tiap mesin memberi isinya lewat `panggung` di `client/games/daftar.ts`. Isi garasinya di `client/games/balap/garasi.ts`.
- Foto dinding di `client/dinding.ts` (IndexedDB `kd-dinding`). Disimpan sebagai data mentah, karena Safari privat menolak Blob.
- `/ada?room=KODE` di server menjawab apakah room itu ada dan masih muat. Hanya untuk halaman sendiri.
- Gambar lobby lama (`dinding`, `karpet`, `dindingFoto` di `perabot.ts`) dibiarkan, karena dipakai latar "Lobby" di photobooth.

Tes di commit bertag `lobby-baru`: 47 tes browser di Chromium laptop dan layar Android lolos. Tiga tes gagal waktu semuanya berjalan bersamaan (warna kart di bawah satu detik, petir gestur, dan gandeng di WebKit), dan ketiganya lolos waktu diulang sendirian.

Yang diputuskan sendiri: tulisan "Belum masukin koin" ada di bawah tiap podium, jadi tidak ada baris status lagi. Rekor per peta disimpan di browser mulai sekarang.

## Rilis v1 (tag `rilis-v1`, 29 Desember 2026)

Photobooth disetujui. Nama app menjadi **Sepermainan**, diatur di `shared/config.ts`. Nama Worker menjadi `main`. Belum di-deploy, Syafiq yang menjalankan `npm run deploy`.

Mode dua laptop **belum pernah dites lewat internet**. Yang sudah dicoba cuma dua browser di satu laptop, termasuk tiruan delay 200 ms tanpa video langsung: foto tetap jadi dan PNG-nya sama. Jalur cadangan video (TURN) masih mati, jadi di sebagian jaringan videonya tidak akan muncul.

Nama lama masih ada di PROMPT dan SPEC (dokumen asli), gambar lama di `docs/visual/`, dan nama repo GitHub.

## Photobooth (branch `photobooth`, spesifikasi di PROMPT-PHOTOBOOTH.md)

Tag `sebelum-photobooth` adalah keadaan sebelum mulai. Branch ini belum di-push dan belum digabung ke `main`.

| Tahap | Isi | Status |
|---|---|---|
| 1 | Satu laptop, cek kamera, potong latar, studio | Selesai |
| 2 | 4 frame, 4 latar, jepret, animasi cetak, PNG | Selesai |
| 3 | Dua laptop: kode room, video langsung, suit, foto bersama, putus dan refresh | Selesai |
| 4 | Petir, pistol, love, dan cium, termasuk yang mengenai pasangan | Selesai |
| 5 | 16 frame, 4 latar Sepermainan, 6 ilustrasi, 6 foto, 6 polos dan warna bebas, foto sendiri | Selesai |
| 6 | Konfeti, gelembung, bintang, saranghae, hati berdua, 5 aksesori, dinding foto, 17 suara | Selesai |
| 7 | Semua tes, performa, laporan | Selesai |

Kode ada di `client/foto/`: `index.ts` (alur), `panggung.ts` (kamera, AI, pelukis), `otak/` (worker AI), `gambar/` (WebGL dan penyusun frame), `data/` (frame dan latar), `layar/` (halaman).

Laporan singkatnya di `LAPORAN-PAGI.md`, gambar dan penilaian tiap halaman di `docs/visual/photobooth/`.

### Hasil tes wajib (bagian 14)

| No | Dites | Hasil |
|---|---|---|
| 1, 2, 14 | Satu laptop sampai PNG, ukuran benar, tanpa metadata, zoom 0,4x sampai 2,5x | Lolos. Cetakan dan preview beda kurang dari 1 dari 255 tingkat warna |
| 3 | Muka di semua latar, kulit terang sampai gelap, 115 gabungan | Lolos. Terang muka paling rendah 99% dari aslinya |
| 4 | Dua browser: hitung mundur, PNG, posisi petir | Lolos. Selisih jepret 1 sampai 3 ms, PNG sama sampai byte terakhir |
| 5 | WebRTC diblokir | Lolos, foto lewat WebSocket |
| 6 | Putus 10 detik dan refresh | Lolos, tidak ada foto hilang |
| 7, 10, 13 | Suit rahasia, log server tanpa data foto, orang ketiga ditolak | Lolos |
| 8 | Buka tutup 20 kali | Lolos. Memori 8,8 ke 9,2 MB, kamera mati |
| 9 | Lobby dan balapan tidak memuat file photobooth | Lolos |
| 11, 12 | Dua orang di satu kamera, nama 14 + 14 huruf, nama kedua kosong | Lolos |
| 15 | Satu jari, dua jari rapat, dua jari terbuka | Lolos dari titik tangan contoh. Yang dari foto tangan sungguhan: petir, konfeti, bintang |
| 16 | Tes lobby dan balapan yang lama | Lolos: Chromium laptop, layar Android, dan WebKit iPhone. Satu tes balapan berdua perlu dibetulkan, lihat di bawah |

Tes yang berat (tanda `@berat`: photobooth dua laptop dan balapan berdua) dijalankan satu per satu, karena dua browser sekaligus sudah memenuhi CPU laptop ini.

Yang ketemu saat semua tes diulang di akhir:

- **Bug photobooth, sudah dibereskan:** mengganti latar segera setelah menekan "Lewati" membuat kuda nil mencetak ulang dari awal. Sekarang foto yang sudah pernah keluar tidak dicetak lagi.
- **Tes balapan berdua keliru, bukan balapannya:** tesnya menganggap refresh selalu lebih lama dari 1,5 detik. Kalau lebih cepat, host memang tidak pindah. Kode `main` sebelum photobooth gagal di titik yang sama. Tesnya sekarang meninggalkan halaman 2,5 detik, dan lolos 4 dari 4.
- **Simulasi 20 balapan bot** dua kali melewati batas waktu 60 detik, karena tes photobooth berjalan bersamaan. Sendirian butuh 50 detik. Batas waktunya kunaikkan ke 180 detik, syarat lolosnya tetap.

### Performa di laptop ini

| | Hasil |
|---|---|
| Preview tanpa efek | sekitar 28 fps |
| Dengan Love | sekitar 26 fps |
| Dengan Love dan Petir | sekitar 20 fps |
| Studio siap, pertama kali dibuka | 11 sampai 17 detik |

Diukur di Chrome tanpa jendela, dengan OneDrive menyala. Di Chrome biasa belum diukur.

### Belum dites di MacBook asli

Chrome berhasil **bukan** bukti Safari aman. WebKit di Windows tidak punya kamera, audio, dan OffscreenCanvas, jadi yang terbukti di sana cuma halaman, frame, dan gambar tampil benar. Yang belum dites sama sekali:

- Safari: izin kamera, potong latar, kecepatan preview, efek dari gestur, download PNG, suara, dan video ke pasangan.
- Chrome di MacBook: semuanya.
- Safari versi lama tanpa OffscreenCanvas mendapat pesan untuk update browser. Pesannya ada, tapi belum pernah dilihat di Safari sungguhan.

### Belum dites di mana pun

- Kamera asli, termasuk ruangan gelap dan kamera berbintik.
- Dua laptop lewat internet. Baru dua browser di laptop yang sama.
- Mic, dan apakah suaranya enak. Aku tidak bisa mendengar.
- Pistol, saranghae, dan setengah hati dengan tangan sungguhan.
- Kerudung baru dicoba dengan foto menghadap depan. Kulit gelap baru dengan satu foto dan warna buatan.

### Kekurangan yang diketahui

- Kalau berpelukan di depan tembok berwarna mencolok, bisa ada serpihan warna tembok di celah rambut.
- Di laptop lambat, preview bisa menyisakan sedikit benda di dekat bahu. Di foto jadinya tidak.
- Refresh di mode satu laptop mengulang dari awal.

### Keputusan yang diambil sendiri

- Kalau cuma frame atau cuma latar yang beda, pemenang suit mendapat yang beda itu.
- Pembuat room selalu di kiri di dua layar, dan urutan nama di frame mengikuti posisi di foto.
- Pistol wajib dua jari dan jempol. Satu jari dan jempol dianggap petir.
- Pajang di mode satu laptop hanya tampil di lobby laptop itu. Mode dua laptop harus dua-duanya setuju.
- AI yang teliti selalu dipakai untuk foto. Di laptop lambat, preview memakai AI yang lebih ringan.
- TURN mati. Cara menyalakannya di `README.md`.

## Selesai

- **Fase 0: Fondasi.**
- **Fase 1: Jalan bareng.** Room, link ajakan, reconnect, lobby sederhana, joystick, keyboard, dan bot. Gerakan pasangan dites halus dengan delay 150 ms (4 kali berturut-turut di Chromium, sekali di WebKit).

- **Fase 2: Bikin lucu.** Tiga hewan (tidur, bangun, senang), tiga hewan tertutup kain, karpet, perabot, editor karakter, emote, gandeng tangan, sofa, minuman, cermin, papan skor, musik, dan suara. Screenshot ada di `docs/fase-2/`.

- **Fase 3 Tahap A: Wardrobe, cowok dan cewek, tampilan lobby.** Tombol baju (`C`), pilihan jenis, migrasi karakter lama, zoom laptop, chip status.
- **Fase 3 Tahap B: Alur mesin.** Waiting room, dua koin, countdown, hasil, main lagi, main sendiri, penunjuk arah ke pasangan, dan `npm run bot` yang ikut balapan.
- **Fase 3 Tahap C: Lintasan dan rasa mengemudi.** Arena Tempurung, drift, boost, start cepat, dan halaman `/dev/kart`.
- **Fase 3 Tahap D: Main sendiri lawan 5 bot.** Posisi, lap, minimap, hasil, dan tiga penghargaan.

- **Balapan v1** ditandai tag `balapan-v1`.
- **Pulau Tempurung Tahap 1:** ban baru, kart dekat kamera memudar, selisih finish lebih lebar, pinggir lintasan Mini lebih ramai, kamera layar hasil, dan pilihan peta.
- **Pulau Tempurung Tahap 2:** lintasan 1.200 m dengan ketinggian, dua loncatan wajib, cabang hutan, dua jalan pintas, medan, dan burung camar.
- **Pulau Tempurung Tahap 3:** kotak bekal, sembilan item, kelapa, ayam, geiser, ombak, jamur pantul, dan bot yang memakai semuanya.
- **Pulau Tempurung Tahap 4:** bagian Pantai versi final dan satu kart final (buggy pantai). Penilaiannya di `docs/visual/PENILAIAN.md`.
- **Suara Tahap 1:** satu sistem audio dengan enam jalur, limiter, prioritas, ducking, dan batas 24 suara (14 di HP). Satu tombol speaker di semua layar (`M`, tahan untuk volume), dan halaman `/dev/suara`.
- **Suara Tahap 2:** mesin dengan gigi, nitro tiga ukuran, urutan start, gacha, mendarat sesuai medan, finish, musik balapan, dan satu sistem notifikasi yang menyebut siapa dan pakai apa.
- **Fase 3 Tahap E: Balapan berdua**, ditandai tag `main-berdua-v1`. Dua pemain dan 4 bot yang sama di dua layar, item sinkron, autopilot 20 detik, host pindah sendiri, dan refresh di tengah balapan kembali ke kart yang sama. Dikerjakan lebih dulu dari urutan semula karena mau dimainkan.

## Lanjut dari sini

**Menunggu Syafiq deploy dan main berdua.** Perintahnya `npx wrangler login` (sekali), lalu `npm run deploy`. Catat yang terasa aneh saat main berdua, itu yang dibereskan dulu.

Setelah itu kembali ke suara. **Berhenti di titik TUNGGU SAYA `PROMPT-SUARA.md` Tahap 2.** Syafiq perlu mendengar dengan headphone dan speaker HP, lalu menjawab:

1. Suara mana yang paling mengganggu?
2. Suara mana yang kurang terasa?
3. Mesinnya capek didengar setelah 3 lap?

Sesudah itu: setel `client/audio/mix.ts`, lalu Tahap 3 (item, lingkungan, posisi, lap), 4 (suara NPC dan pemain), 5 (emote, lobby, UI), 6 (penyetelan akhir).
Empat pertanyaan Pulau Tempurung Tahap 4 (kecepatan, loncatan, item, gaya gambar) juga belum dijawab. Sesudahnya Tahap 5 sampai 7 pulau.

Yang sengaja belum ada: jurus pembalap, perubahan pulau tiap lap, Boost Gandengan, podium 3D, layar loading, serta kart Bemo dan Bak Mandi. Suara jurus dan dua kart itu menyusul bersama fiturnya.

## Balapan berdua: cara kerjanya

Logikanya di `shared/balap/bareng.ts`, dipakai game, `npm run bot`, dan tes. Wasitnya di `server/games/balap.ts`.

- Tiap HP menghitung kart-nya sendiri. Satu HP (host) juga menghitung bot, dan semuanya dikirim dalam satu pesan, 15 kali per detik.
- Kart dari jaringan ditampilkan 0,1 sampai 0,6 detik di belakang. Jedanya menyesuaikan koneksi.
- Kabar hilang lebih dari 0,25 detik: geraknya ditebak dengan supir biasa, lalu diluruskan pelan saat kabarnya datang.
- Host diam 1,5 detik: server menunjuk HP satunya.
- Kena atau tidak ditentukan HP korban. Kotak bekal yang direbut diputuskan server.
- Lampu start menunggu dua-duanya selesai memuat, paling lama 20 detik.
- Pemain pertama finish, yang satunya punya 30 detik.

| Dites | Hasil |
|---|---|
| Dua browser, delay 150 ms, Pulau Tempurung sampai finish | hasil sama di dua layar. Posisi bot beda 0,36 m (tengah), 0,47 m (95%). Loncatan gambar terbesar 4 cm |
| Dua browser, host refresh, lalu pasangan putus 5 detik | kembali ke kart yang sama, dua-duanya finish |
| 30 balapan simulasi dengan putus, layar beku, refresh, dan delay acak | semua selesai, hasil selalu sama |
| WebKit iPhone lawan Chromium Android | tetap sinkron walau WebKit cuma 12 fps (tanpa GPU) |

Bug lama yang ketemu selama Tahap E dan sudah dibereskan:

- Bunyi Es Teh dan Sambal milik sendiri dari Suara Tahap 2 tidak pernah berbunyi, karena kejadiannya terhapus sebelum dibaca. Sekarang berbunyi, jadi perlu ikut dinilai saat mendengarkan.
- Pilihan peta bisa tertimpa pilihan lama pasangan yang baru masuk mesin. Sekarang yang masuk belakangan ikut pilihan yang ada.
- Refresh saat main sendiri membuat koin balapan berdua tidak diterima server.

Tes yang belum stabil: "dua browser bergerak halus" (lobby) gagal sekitar 3 dari 4 kali saat CPU laptop 100% oleh OneDrive. Versi sebelum Tahap E juga gagal dengan angka yang sama di kondisi itu, jadi bukan akibat perubahan ini. Batas tesnya tidak dilonggarkan.

`npm run cek:deploy` menjalankan Worker hasil build dengan alamat production: SQLite, Origin, halaman `/dev`, dan alat debug. Ikut jalan otomatis di `npm run deploy`.

## Suara: yang final dan yang sementara

Tanda ini juga tampil di `/dev/suara`. "Final" berarti bentuknya sesuai file, **bukan** berarti sudah enak. Aku tidak bisa mendengar.

- **Semua suara sudah punya versi akhir**, tidak ada lagi yang bertanda sementara. Semuanya menunggu penilaian, daftar ceknya di `docs/cek-suara.md`.
- **Rekaman CC0:** sorakan, penonton, ombak, cebur, camar. Dipilih dari bentuk gelombang dan judulnya, jadi perlu didengar.
- **Suara bicara lima bot dan dua pemain** dibuat Kokoro (`npm run bicara:build`), dan bisa diganti rekaman sendiri lewat `docs/rekam-suara.md`.
- **Sisanya dari rumus** di `client/audio/resep/`.

| Diukur | Hasil |
|---|---|
| Simulasi ramai, laptop | puncak -3,5 dB, tidak ada yang pecah, terbanyak 16 dari 24 suara, 12 dari 12 suara penting main |
| Simulasi ramai, batas HP | terbanyak 14 dari 14, semua suara tingkat 1 dan 2 tetap main |
| Balapan asli 50 detik | puncak -3 dB. Saat muncul, efek -23 dB dan info -25 dB. Mesin -32, musik -32. Suasana waktu itu -30, lalu diturunkan 4 dB dan belum diukur lagi |
| fps dengan dan tanpa suara | 93,9 lawan 94,6 (turun 0,8%, satu kali ukur di laptop ini) |
| Buka tutup balapan 20 kali | tidak ada suara tertinggal, memori naik kurang dari 5 MB |
| Rekaman yang diunduh | 1,22 MB rekaman dan 1,2 MB suara bicara, hanya saat balapan |

Perintah: `npm run audio:build` (rekaman ke `public/audio/`), `npm run audio:ukur` (simulasi ramai ke WAV), `npm run audio:rekam` (balapan asli ke WAV). Dua yang terakhir butuh `npx vite build --mode uji` lalu `npx vite preview --port 4173`. Hasilnya di `audio-hasil/`, tidak ikut ke git.

## Angka dari simulasi

60 balapan per tingkat di pulau (`tests/unit/pulau-bot-*.test.ts`): rata-rata total Santai 173 detik, Seru 159, Ngebut 145. Selisih posisi 1 sampai 6 di Seru sekitar 9 detik. Pemimpin di awal lap 3 menang antara 45% dan 65%. Serangan bot ke pemain sekitar 6%, batasnya 40%.
Jalan pintas menghemat 1 sampai 2 detik, cabang hutan selisih di bawah 1 detik.

Catatan jujur: lap bersih 48 sampai 58 detik terpenuhi untuk kecepatan Santai dan Seru. Mengemudi sempurna dengan drift terus-menerus bisa sekitar 44 detik.

## Performa balapan (diukur 31 Desember 2026 di laptop ini)

Sepuluh kamera tetap dengan enam kart. Angka lengkapnya di `docs/visual/balapan-final/ukur-sebelum.json` dan `ukur-sesudah.json`.

| | Target | Sebelum | Sesudah |
|---|---|---|---|
| Laptop, draw call | 250 | 192 sampai 390 | 43 sampai 70 |
| Laptop, segitiga | 350 ribu | 299 sampai 632 ribu | 137 sampai 331 ribu |
| Layar HP, draw call | 120 | 120 sampai 222 | 30 sampai 50 |
| Layar HP, segitiga | 120 ribu | 96 sampai 191 ribu | 53 sampai 119 ribu |

Saat paling ramai (enam kart, Ghost, dan semua item sekaligus): laptop 92 draw call dan 341 ribu segitiga, layar HP 66 dan **123 ribu**, sedikit di atas target. Fps 60 di semuanya, tapi itu laptop ini, bukan HP asli.

## Menunggu Syafiq

- **Dengarkan balapan 3 lap** dengan headphone, lalu dengan speaker HP. Jawab tiga pertanyaan di atas
- **Main 3 lap di Pulau Tempurung**, lalu jawab empat pertanyaan
- `npx wrangler login`, lalu `npm run deploy`. Belum pernah di-deploy, jadi delay sungguhan ke server Cloudflare belum pernah diukur
- Repo GitHub `AhmadDzulfikar/Snorcade` public. Ubah ke private kalau tidak mau spec dan screenshot terlihat orang
- Sangat disarankan: pindahkan project keluar dari OneDrive. Proses sinkronisasinya terlihat memakan CPU besar selama pengerjaan, dan membuat laptop lambat

## Belum dites di HP asli

- Semuanya. Baru dicoba di Chromium dan WebKit di Windows.
- Yang paling perlu dicek nanti: suara di iPhone, termasuk tombol silent, setelah telepon masuk, dan pilihan "Tetap bunyi walau mode silent". Di WebKit baru dites sampai waiting room, belum di dalam balapan. Juga joystick di Safari, dan fps di HP.
- Balapan di HP: setir geser, tombol Drift, dan putar layar baru dites lewat emulasi sentuhan Chromium. Di WebKit baru dijalankan 20 detik balapan berdua, karena WebKit di Windows tidak punya GPU dan tidak punya audio.
- Balapan berdua lewat internet. Delay, jitter, dan putusnya baru buatan.
- 61 fps itu hasil di laptop ini, termasuk untuk ukuran layar HP. Bukan bukti fps di HP asli.

## Keputusan yang diambil sendiri

- **Wrangler 4.171.0 dan plugin Vite 1.72.1 dikunci.** Wrangler mulai 4.173.0 minta Node 22.19, laptop ini 22.16.
- **State lokal Wrangler tidak ditulis ke disk**, karena tidak ada yang disimpan.
- **Log Worker dimatikan**, karena kode room ada di URL WebSocket.
- **WebSocket biasa, bukan Hibernation.** Client mengirim ping tiap 4 detik dan koneksi diam ditutup setelah 15 detik, jadi tidak ada yang perlu ditidurkan. Skor cukup di memori.
- **Tombol "Keluar room" langsung mengosongkan tempat**, supaya bisa pindah dari HP ke laptop tanpa menunggu 2 menit.
- **"Main bareng hari ini" dihitung per sesi**, karena tidak ada database.
- **`npm test` lewat `scripts/tes.mjs`**, karena Vitest gagal kalau terminal memakai `c:` kecil.
- **Gandeng tangan:** posisi yang diajak dihitung di tiap HP dari posisi penuntun, jadi tidak bergetar dan tidak bergantung ke fps.
- **Ajakan gandeng habis sendiri setelah 12 detik**, dan gandengan lepas kalau salah satu duduk atau terputus.
- **Tombol musik lobby digabung ke satu tombol speaker.** Yang dulu mematikan musik saja, sekarang otomatis punya slider Musik di 0.
- **Tes browser memakai build mode `uji`**: sama dengan production, ditambah simulasi delay. Build production tidak berisi alat debug.
- **Kerudung ditolak server untuk karakter cowok**, dan tombol Acak tidak pernah memilihkan kerudung.
- **Aksesori kepala cuma satu** (topi, peci, headphone, bando, pita), supaya tidak bertumpuk.
- **Lintasan 428 m**, bukan tepat 420, supaya tidak ada ruas yang terlalu berdekatan.
- **Drift dibuat sedikit lebih longgar** dari angka pertamaku, karena simulasi menunjukkan drift lama tidak menguntungkan.
- **Waktu finish yang diaku pemain dicocokkan dengan jam server**, dan lap di bawah 17 detik ditolak.
- **Suara dibuat dari rumus di worker**, bukan file, supaya lobby ringan dan tiap suara bisa diukur. Hanya sorakan, ombak, cebur, dan camar yang rekaman.
- **Rekaman disimpan sebagai WAV**, bukan mp3, karena mp3 menambah jeda kosong di awal. Untuk kalimat NPC di Tahap 4 perlu format yang lebih kecil.
- **Item "langka" berarti dua item dengan peluang terkecil di tabel:** Tudung Saji dan Tarik Layangan.
- **Boost drift dan mendarat mantap memakai nitro kecil**, sama seperti daun boost.
- **Musik balapan sudah ada sejak Tahap 2**, supaya mesin dan nitro dinilai bersama musiknya. Lapisan drum lap terakhir tetap di Tahap 3.
- **Gerak lambat saat finish hanya di main sendiri.** Berdua memakai jam server, jadi tidak boleh melambat.
- **Minimap digeser ke kiri** supaya tombol speaker selalu di pojok kanan atas.
- **Nama item tidak lagi muncul sebagai notifikasi** saat dipakai, supaya layar tidak penuh.
- **Semua gambar pulau dibuat sendiri**, tidak ada asset unduhan, supaya gayanya satu dan tidak menambah ukuran download.
- **Lama terbang di loncatan ditentukan data lintasan**, bukan kecepatan kart. Jadi hasilnya sama di semua fps dan pemula pasti sampai.
- **Jalan utama menang di persimpangan**: kart baru pindah ke cabang setelah keluar dari badan jalan utama.
- **Persentase kemenangan pemimpin dites dengan 60 balapan**, bukan 30, karena 30 sampel hasilnya naik turun terlalu jauh.
- **Kemampuan bot berubah sedikit tiap lap di pulau**, supaya urutan bisa berganti.
- **Tahap E didahulukan** sebelum Tahap 5 sampai 7 pulau, atas permintaan Syafiq supaya bisa main berdua.
- **Berdua memakai 4 dari 5 bot**, dipilih acak dari seed. Yang satu absen bergantian.
- **Saat menyusul setelah putus, kart tidak mengambil kotak dan tidak bisa diserang**, supaya tidak kembali dalam keadaan pusing.
- **Pemain yang tidak finish tertulis "Belum finish"**, sedangkan bot diberi waktu perkiraan.
- **Yang keluar di tengah balapan bisa masuk lagi** lewat mesinnya, selama balapannya masih jalan.
- **Cilok bisa dihindari** dengan drift sekitar 1 detik sebelum kena.

# Ruang rahasia dan puzzle (mulai 30 Desember 2026)

Branch `lobby-adu-kata`, titik mulai bertanda `sebelum-ruang-rahasia`.

- [x] Tahap 1: room 5 orang. `Pid` adalah nomor pemain di room (0 sampai 4). `SlotId` sekarang berarti nomor kursi di mesin berdua (0 atau 1). Server menerjemahkan keduanya, jadi aturan Balapan, Adu Kata, dan Photobooth tidak disentuh.
- [x] Tahap 2: kode 6 huruf, pembatas percobaan, dan enam ubin di halaman depan.
- [x] Tahap 3: barang di tangan (`shared/barang.ts`), Gerobak Bunga, dan pojok jajan di kanan bawah.
- [x] Tahap 4: pintu palka, Guri, tiket masuk, dan `/rahasia/*`.
- [x] Tahap 5 sampai 7: ruangan, makan malam, kuartet, dansa, kartu, botol, harapan, bangku, dan foto. Aturannya di `shared/kubah/`.
- [x] Tahap 8: Puncak Malam, pemeriksaan tampilan 3 putaran, tes penuh, dan `LAPORAN-RUANG-RAHASIA.md`. Tag `ruang-rahasia`.

Keputusan:

- **Kursi mesin berdua milik dua orang pertama yang membuka mesinnya**, bukan yang memasukkan koin. Lebih sederhana, dan orang ketiga langsung tahu.
- **Kursi yang sedang dipakai main tetap disimpan** untuk orangnya kalau dia keluar sebentar. Di photobooth berlaku sejak masuk studio, supaya foto tidak terkirim ke orang lain.
- **Poin dicatat per orang**, jadi yang keluar lalu balik tetap punya poinnya.
- **Menyambung ke room juga dibatasi** (60 kali per menit per IP), karena tanpa itu orang bisa menebak kode lewat koneksi langsung.
- **Tombol barang:** `F` untuk Kasih dan Terima, `X` untuk Simpan. Dua-duanya kosong di lobby, jadi tidak ada yang bentrok.
- **Kalau kita membawa barang dan sedang ditawari**, tombolnya bertuliskan "Tukar".
- **Tombol barang ada di bar kecil di bawah sofa**, karena di kanan bawah sudah penuh.
- **Tanda masuk foto hanya ada di memori server room**, seperti semua isi room. Kalau server dimulai ulang, app meminta tiket baru sendiri.
- **Nama file foto diacak tiap build**, jadi walau ada celah di pengaturan alamat, filenya tetap tidak bisa ditebak.
- **Dansa memakai satu langkah per bar waltz** (1,2 detik), bukan tiap ketukan. Tiap ketukan 0,4 detik terlalu cepat untuk toleransi 180 ms.
- **Musik kuartet dimainkan langsung dari not dan sampel**, bukan rekaman, supaya gerak hewannya bisa mengikuti nada.
- **Waktu sendirian, botol ditahan di browser** dan dilempar begitu temannya datang. Server tidak menyimpannya.
- **Kartu, dialog, dan ajakan tidak ikut memudar** setelah 5 detik, karena masih menunggu jawaban.
- **Keluar lewat pintu berpapan "Keluar" di dinding kanan**, atas permintaan Syafiq. Menggantikan palka di lantai yang tidak kelihatan sebagai jalan keluar. Bisa diklik dari mana saja, juga saat duduk, kecuali saat berdansa. Bangku dan kamera digeser sedikit ke kiri.

# Puzzle (30 Desember 2026)

Branch `lobby-adu-kata`, titik mulai bertanda `sebelum-puzzle`.

- [x] Tahap 1: mesin pemotong enam gaya, kepingan kejutan, `/dev/puzzle/`, dan tesnya.
- [x] Tahap 2: main sendiri sampai selesai. Tumpah, seret, zoom, dua mode, semua alat, dan waktu.
- [x] Tahap 3: keping karton, bunyi klik, keping terakhir berdenyut, cahaya menyapu, dan tepuk tangan.
- [x] Tahap 4: simpan otomatis, lanjutkan, dan file `.sepermainan`.
- [x] Tahap 5: lima orang, lengkap dengan bot.
- [x] Tahap 6: 16 gambar bawaan, 4 di antaranya ilustrasi sendiri, dan unggah.
- [x] Tahap 7: gajah, ruang tunggu, Loteng Gajah, dan buku rekor.
- [x] Tahap 8: pemeriksaan tampilan 3 putaran, semua tes, dan `LAPORAN-PUZZLE.md`. Tag `puzzle`.

Keputusan:

- **Potongan disiapkan sejak pemain masih memilih**, jadi puzzle langsung mulai dan jumlah keping yang tampil tepat, bukan perkiraan.
- **Keping ditumpahkan lebih banyak di kiri dan kanan papan**, karena layar laptop melebar. Mejanya jadi bisa tampil lebih besar.
- **Tombol `0` memperlihatkan semua keping yang ada**, bukan seluruh kayu mejanya yang kebanyakan kosong.
- **Pilihan jumlah, potongan, dan mode untuk gambar unggahan ada di papan kanan**, bukan di jendela potong. Contohnya langsung terlihat di kotak dan keping contohnya, sama seperti gambar lain.
- **Gambar unggahan dan foto dinding terlihat sebagai "Kotak misteri"** di laptop lain sampai puzzle dimulai, karena fotonya memang belum dikirim.
- **Semua orang menekan Keluar: mejanya dibereskan**, dan puzzlenya menunggu di rak. Kalau cuma terputus, mejanya ditahan.
- **Tombol kembali saat bermain membuka pilihan** Lanjut main, Ganti puzzle, dan Balik ke lobby, supaya tidak kepencet.
- **Bar atas dan bawah memudar hanya kalau keping yang diseret mendekat**, sesuai spek.
- **Hanya rekor dengan jumlah keping yang sama yang dibagikan** ke orang semeja, paling banyak 40. Catatan lain tidak ikut keluar dari browser.
- **Peta kecil dan tangan memakai warna pemain yang sama dengan lobby.**
- **"Peta dunia kuno" memakai peta Hendrik Hondius 1630**, dan lembar Haeckel memakai Actiniae.
- **Pemotongan 2.000 keping gaya Liar belum di bawah 4 detik** (4 sampai 5 detik di laptop ini). Gaya lain sudah. Tidak terasa karena disiapkan lebih dulu.
- **Mesin yang tertutup kain dihapus dari code**, karena semua mesin sudah dibuka.

# Kosakata sulit di Adu Kata (30 Desember 2026)

Branch `lobby-adu-kata`, titik mulai bertanda `sebelum-kosakata`.

- [x] Tahap 1: ukur bot lama, daftar kata, dan rumus pemilihan dengan simulasinya (`scripts/kosakata-ukur.ts`).
- [x] Tahap 2 dan 3: arti, contoh, dan cara baca untuk 1.111 kata (`content/kosakata/arti.csv`, `npm run kosakata:build`).
- [x] Tahap 4: label level, pengulangan, Kata Curian, dan pilihan "Kata lawan".
- [x] Tahap 5: kartu, saringan, dan latihan di Buku Kata, serta "Kata baru hari ini" di layar hasil.
- [x] Tahap 6: screenshot dua ukuran di `docs/visual/kosakata/`, semua tes, dan `LAPORAN-KOSAKATA.md`. Tag `kosakata`.

Keputusan:

- **Rentang kerusakan digeser** jadi 4 sampai 10, 4 sampai 11, dan 5 sampai 12, sesuai bagian 3.3 spek. Rentang aslinya membuat peluang menang kita di Santai turun dari 87% ke 25%. Jatah levelnya tidak disentuh.
- **Kata biasa untuk sasaran B1** diambil dari 4.029 kata yang artinya sudah kita tulis sendiri di `arti-tambahan.csv`, karena kata B1 di daftar cuma tiga. Kata-kata itu tidak diberi label level.
- **Empat kata dibuang**: lust, deviant, damn, retard. Jadi C1 ada 344, bukan 345.
- **Tidak ada kata yang akhirnya ditandai `cek`.** Kolomnya tetap ada: isi apa saja di situ, jalankan `npm run kosakata:build`, dan kata itu tidak dipakai bot lagi.
- **Pilihan "Kata lawan" juga ada di Petualangan dan Lawan bos.** Melawan pasangan tidak berubah sama sekali.
- **Kata Curian dan papan titipan hanya ada saat main sendirian.** Di mode bos, kerusakannya dihitung server, sedangkan catatan belajar tidak boleh dikirim ke sana.
- **Kata yang dipakai bot di pertarungan yang sama juga bisa dicuri**, bukan hanya yang sebelumnya.
- **"Akhir-akhir ini" berarti 12 pertarungan terakhir.** Dengan angka yang lebih kecil, kata bedanya kurang dari 100 dalam 20 pertarungan.
- **Batas nomor pilihan ruang tunggu di server dinaikkan** dari 256 ke 512, karena pilihannya bertambah satu.

# Balapan final (mulai 30 Desember 2026)

Spesifikasinya `PROMPT-BALAPAN-FINAL.md`. Branch `lobby-adu-kata`, titik mulai bertanda `sebelum-balapan-final`. Semuanya masih lokal: belum di-push dan belum di-deploy.

- [x] Tahap 1: ukur performa awal, ucapan di depan foto, emote balapan.
- [x] Tahap 2: Ghost dan Kejar Waktu.
- [x] Tahap 3: gambar enam bagian pulau, Bemo, dan Bak Mandi.
- [x] Tahap 4: jurus, Boost Gandengan, pulau yang berubah, dan layar loading. `VERSI_TREK` naik ke 2, jadi Ghost dan rekor lap yang lama dibuang diam-diam.
- [x] Tahap 5: podium 3D.
- [x] Tahap 6: semua suara. Belum pernah didengar, daftar ceknya di `docs/cek-suara.md`.
- [x] Tahap 7: performa akhir, dokumen, semua tes, dan `LAPORAN-BALAPAN-FINAL.md`. Tag `balapan-final`.

## Keputusan

- **Emote balapan memakai enam emote yang sama dengan di lobby**: Hai, Sayang, Ngakak, Ngambek, Joget, Kejar aku. Tombolnya G, atau 1 sampai 6.
- **Kalau pemegang bot berganti di tengah balapan, Ghost yang lama dipertahankan.**
- **Jurus dan pulau yang berubah hanya ada di Pulau Tempurung.** Tempurung Mini memang tanpa item, dan Kejar Waktu harus sama di tiap lap.
- **Boost Gandengan baru dihitung setelah detik ke-6**, karena dua pemain start bersebelahan dan langsung dapat tanpa usaha.
- **Bekal Ibu mengisi slot yang kosong.** Kalau dua slotnya penuh, jurusnya tidak terpakai.
- **Klakson Telolet dan Seruduk mendorong tanpa memutar kart**, jadi tidak dihitung sebagai serangan yang memberi kekebalan.
- **Jalan pasir tetap bisa dilewati oleh yang sudah telanjur masuk.** Yang ditutup hanya pintu masuknya.
- **Kelapa di atas sirip berhenti jatuh** setelah siripnya terangkat.
- **Capit boneka, ingat kartu, dan air hockey BATAL.** Sudah dicari di seluruh code: tidak ada sisanya, cuma tertulis di spek lama.
- **"Makhluk besar" di spek suara adalah kepala kura-kura di Tebing.** Napas dan geramannya mengikuti jarak di jalan, karena kepalanya sendiri 130 meter dari sana.
- **Suara bicara disimpan sebagai MP3 48 kbps, satu file per orang**, bukan WAV seperti rekaman lain, supaya 162 kalimat cukup 1,2 MB.
- **Suara lobby dibuat di worker**, karena yang panjang membuat frame tersendat saat pertama terdengar.
- **Tes kehalusan gerak lobby mulai mengukur 1,5 detik setelah masuk.** Detik pertama melonjak juga di versi lama.
- **Celetukan lawan memakai urutan kalimat dari seed**, tapi kejadiannya dilihat dari sisi masing-masing pemain. Jadi dua layar bisa mendengar bot yang berbeda.
