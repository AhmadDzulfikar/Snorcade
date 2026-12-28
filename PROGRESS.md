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

## Lanjut dari sini

Berhenti di **TUNGGU SAYA** setelah Tahap D. Syafiq main minimal 5 balapan, lalu menjawab tiga pertanyaan: beloknya licin atau kaku, drift-nya enak atau tidak, bot-nya gampang atau susah. Sesuaikan `shared/balap/tuning.ts` dan `TINGKAT_BOT` di `shared/balap/supir.ts`, lalu Tahap E.

Tahap E: balapan berdua dengan 4 bot (satu HP jadi host), autopilot saat terputus, kembali ke tengah balapan setelah refresh.
Tahap F: Kejar waktu dan bayangan, rekor pribadi, podium 3D, suara mesin dan ban, penonton, dan pemeriksaan performa.

Yang sudah jalan tapi masih versi awal: **Balapan berdua belum ada bot lawannya**, dan refresh di tengah balapan berdua dihitung keluar.

## Angka dari simulasi (`tests/unit/balap.test.ts`, 20 balapan per tingkat)

Rata-rata total waktu bot: Santai sekitar 86 detik, Seru sekitar 78, Ngebut sekitar 70. Pemain simulasi yang cuma menahan gas selesai sekitar 76 detik. Jadi balapannya sedikit lebih singkat dari target 80 sampai 100 detik. Kecepatan maksimal belum kuturunkan karena menunggu Syafiq mencoba.

## Menunggu Syafiq

- **Main minimal 5 balapan** lawan bot
- `npx wrangler login`, lalu `npm run deploy`. Belum pernah di-deploy
- Repo GitHub `AhmadDzulfikar/Snorcade` public. Ubah ke private kalau tidak mau spec dan screenshot terlihat orang
- Disarankan: pindahkan project keluar dari OneDrive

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
