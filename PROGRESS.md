# Progress

Terakhir diperbarui: 28 Desember 2026.
Spec yang berlaku: `SPEC-ARCADE.md` (versi tanpa database, login, dan tiket). Versi lama diabaikan.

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

## Lanjut dari sini

**Berhenti di titik TUNGGU SAYA `PROMPT-SUARA.md` Tahap 2.** Syafiq perlu mendengar dengan headphone dan speaker HP, lalu menjawab:

1. Suara mana yang paling mengganggu?
2. Suara mana yang kurang terasa?
3. Mesinnya capek didengar setelah 3 lap?

Sesudah itu: setel `client/audio/mix.ts`, lalu Tahap 3 (item, lingkungan, posisi, lap), 4 (suara NPC dan pemain), 5 (emote, lobby, UI), 6 (penyetelan akhir).
Empat pertanyaan Pulau Tempurung Tahap 4 (kecepatan, loncatan, item, gaya gambar) juga belum dijawab. Sesudahnya Tahap 5 sampai 7 pulau, lalu Tahap E (berdua).

Yang sengaja belum ada: jurus pembalap, perubahan pulau tiap lap, item saat berdua, layar loading, serta kart Bemo dan Bak Mandi. Suara jurus dan dua kart itu menyusul bersama fiturnya.

## Suara: yang final dan yang sementara

Tanda ini juga tampil di `/dev/suara`. "Final" berarti bentuknya sesuai file, **bukan** berarti sudah enak. Aku tidak bisa mendengar.

- **Final, menunggu penilaian:** semua isi Tahap 2.
- **Rekaman CC0:** sorakan, penonton, ombak, cebur, camar. Dipilih dari bentuk gelombang dan judulnya, jadi perlu didengar.
- **Sementara sampai Tahap 3:** bunyi memakai item, ayam, geiser, lonceng lap.
- **Sementara sampai Tahap 5:** semua suara lobby, waiting room, emote, dan UI. Nadanya masih yang lama.

| Diukur | Hasil |
|---|---|
| Simulasi ramai, laptop | puncak -3 dB, tidak ada yang pecah, terbanyak 15 dari 24 suara |
| Simulasi ramai, batas HP | terbanyak 14 dari 14, semua suara tingkat 1 dan 2 tetap main |
| Balapan asli 30 detik | saat muncul, info -22 dB dan efek -24 dB. Mesin -30, musik -32 |
| fps dengan dan tanpa suara | 93,9 lawan 94,6 (turun 0,8%, satu kali ukur di laptop ini) |
| Buka tutup balapan 20 kali | tidak ada suara tertinggal, memori naik kurang dari 5 MB |
| Rekaman yang diunduh | 1,22 MB, hanya saat balapan |

Perintah: `npm run audio:build` (rekaman ke `public/audio/`), `npm run audio:ukur` (simulasi ramai ke WAV), `npm run audio:rekam` (balapan asli ke WAV). Dua yang terakhir butuh `npx vite build --mode uji` lalu `npx vite preview --port 4173`. Hasilnya di `audio-hasil/`, tidak ikut ke git.

## Angka dari simulasi

60 balapan per tingkat di pulau (`tests/unit/pulau-bot-*.test.ts`): rata-rata total Santai 173 detik, Seru 159, Ngebut 145. Selisih posisi 1 sampai 6 di Seru sekitar 9 detik. Pemimpin di awal lap 3 menang antara 45% dan 65%. Serangan bot ke pemain sekitar 6%, batasnya 40%.
Jalan pintas menghemat 1 sampai 2 detik, cabang hutan selisih di bawah 1 detik.

Catatan jujur: lap bersih 48 sampai 58 detik terpenuhi untuk kecepatan Santai dan Seru. Mengemudi sempurna dengan drift terus-menerus bisa sekitar 44 detik.

## Performa saat ini (laptop ini, baterai, satu lap penuh)

| | Laptop | Layar ukuran HP |
|---|---|---|
| fps | 45 sampai 60 | 48 sampai 60 |
| Draw call tertinggi | sekitar 360, target 250 | sekitar 210, target 120 |
| Segitiga tertinggi, termasuk bayangan | sekitar 625 ribu, target 350 ribu | sekitar 188 ribu, target 120 ribu |

Batas draw call dan segitiga **belum tercapai**. Ini dikerjakan di Tahap 7, dan paling baik diukur di HP asli.

## Menunggu Syafiq

- **Dengarkan balapan 3 lap** dengan headphone, lalu dengan speaker HP. Jawab tiga pertanyaan di atas
- **Main 3 lap di Pulau Tempurung**, lalu jawab empat pertanyaan
- `npx wrangler login`, lalu `npm run deploy`. Belum pernah di-deploy
- Repo GitHub `AhmadDzulfikar/Snorcade` public. Ubah ke private kalau tidak mau spec dan screenshot terlihat orang
- Sangat disarankan: pindahkan project keluar dari OneDrive. Proses sinkronisasinya terlihat memakan CPU besar selama pengerjaan, dan membuat laptop lambat

## Belum dites di HP asli

- Semuanya. Baru dicoba di Chromium dan WebKit di Windows.
- Yang paling perlu dicek nanti: suara di iPhone, termasuk tombol silent, setelah telepon masuk, dan pilihan "Tetap bunyi walau mode silent". Di WebKit baru dites sampai waiting room, belum di dalam balapan. Juga joystick di Safari, dan fps di HP.
- Balapan di HP: setir geser, tombol Drift, dan putar layar baru dites lewat emulasi sentuhan Chromium. Satu balapan penuh belum pernah dijalankan di WebKit, karena WebKit di Windows tidak punya GPU.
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
- **Mode berdua di pulau sementara tanpa item**, sampai itemnya bisa disinkronkan.
- **Cilok bisa dihindari** dengan drift sekitar 1 detik sebelum kena.
