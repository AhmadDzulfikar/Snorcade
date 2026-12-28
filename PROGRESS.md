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

## Lanjut dari sini

Berhenti di **TUNGGU SAYA** setelah Tahap 4 `PROMPT-PULAU-TEMPURUNG.md`. Syafiq main 3 lap di pulau, lalu ditanya: kecepatannya, loncatannya, item paling seru dan paling menyebalkan, dan gaya gambarnya. Ubah sesuai jawabannya dulu.

Setelah itu:
- Tahap 5: gambar final semua bagian, bemo mini, bak mandi, karakter, bot
- Tahap 6: jurus, perubahan pulau tiap lap (air naik, ramp sirip), suara, musik
- Tahap 7: performa, tes, penyetelan
- Baru lanjut Tahap E dari `PROMPT-BALAPAN.md` (balapan berdua)

Yang sengaja belum ada sekarang: jurus pembalap, perubahan pulau tiap lap (jalan pasir selalu terbuka, ramp raksasa belum ada), item saat berdua, layar loading, dan suara khas tiap item.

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

- **Main 3 lap di Pulau Tempurung**, lalu jawab empat pertanyaan
- `npx wrangler login`, lalu `npm run deploy`. Belum pernah di-deploy
- Repo GitHub `AhmadDzulfikar/Snorcade` public. Ubah ke private kalau tidak mau spec dan screenshot terlihat orang
- Sangat disarankan: pindahkan project keluar dari OneDrive. Proses sinkronisasinya terlihat memakan CPU besar selama pengerjaan, dan membuat laptop lambat

## Belum dites di HP asli

- Semuanya. Baru dicoba di Chromium dan WebKit di Windows.
- Yang paling perlu dicek nanti: suara dan musik di iPhone (aku tidak bisa mendengarnya, cuma memastikan tidak error), joystick di Safari, dan fps di HP.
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
- **Musik dan suara punya tombol terpisah.** Tombol suara mematikan semuanya, termasuk musik.
- **Tes browser memakai build mode `uji`**: sama dengan production, ditambah simulasi delay. Build production tidak berisi alat debug.
- **Kerudung ditolak server untuk karakter cowok**, dan tombol Acak tidak pernah memilihkan kerudung.
- **Aksesori kepala cuma satu** (topi, peci, headphone, bando, pita), supaya tidak bertumpuk.
- **Lintasan 428 m**, bukan tepat 420, supaya tidak ada ruas yang terlalu berdekatan.
- **Drift dibuat sedikit lebih longgar** dari angka pertamaku, karena simulasi menunjukkan drift lama tidak menguntungkan.
- **Waktu finish yang diaku pemain dicocokkan dengan jam server**, dan lap di bawah 17 detik ditolak.
- **Suara balapan baru seadanya** (klik lampu, boost, benturan). Suara mesin dan ban ada di Tahap F.
- **Semua gambar pulau dibuat sendiri**, tidak ada asset unduhan, supaya gayanya satu dan tidak menambah ukuran download.
- **Lama terbang di loncatan ditentukan data lintasan**, bukan kecepatan kart. Jadi hasilnya sama di semua fps dan pemula pasti sampai.
- **Jalan utama menang di persimpangan**: kart baru pindah ke cabang setelah keluar dari badan jalan utama.
- **Persentase kemenangan pemimpin dites dengan 60 balapan**, bukan 30, karena 30 sampel hasilnya naik turun terlalu jauh.
- **Kemampuan bot berubah sedikit tiap lap di pulau**, supaya urutan bisa berganti.
- **Mode berdua di pulau sementara tanpa item**, sampai itemnya bisa disinkronkan.
- **Cilok bisa dihindari** dengan drift sekitar 1 detik sebelum kena.
