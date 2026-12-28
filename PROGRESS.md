# Progress

Terakhir diperbarui: 28 Desember 2026.
Spec yang berlaku: `SPEC-ARCADE (1).md` (versi tanpa database, login, dan tiket). Versi lama diabaikan.

## Selesai

- **Fase 0: Fondasi.**
- **Fase 1: Jalan bareng.** Room, link ajakan, reconnect, lobby sederhana, joystick, keyboard, dan bot. Gerakan pasangan dites halus dengan delay 150 ms (4 kali berturut-turut di Chromium, sekali di WebKit).

- **Fase 2: Bikin lucu.** Tiga hewan (tidur, bangun, senang), tiga hewan tertutup kain, karpet, perabot, editor karakter, emote, gandeng tangan, sofa, minuman, cermin, papan skor, musik, dan suara. Screenshot ada di `docs/fase-2/`.

## Lanjut dari sini

Fase 3: Dua koin (alur mesin, waiting room, reconnect saat main, Adu Tepuk). Mulai setelah Syafiq setuju dengan tampilan Fase 2.

Cara tes cepat: `npx vite build --mode uji`, `npx vite preview --port 4173 --strictPort`, lalu `PAKAI_SERVER=1 npx playwright test --project=laptop`.

## Menunggu Syafiq

- **Cek kelucuan Fase 2** lewat `docs/fase-2/` atau `npm run dev`

- `npx wrangler login`, lalu `npm run deploy`
- Disarankan: pindahkan project keluar dari OneDrive

## Belum dites di HP asli

- Semuanya. Baru dicoba di Chromium dan WebKit di Windows.
- Yang paling perlu dicek nanti: suara dan musik di iPhone (aku tidak bisa mendengarnya, cuma memastikan tidak error), joystick di Safari, dan fps di HP.

## Keputusan yang diambil sendiri

- **Wrangler 4.171.0 dan plugin Vite 1.72.1 dikunci.** Wrangler mulai 4.173.0 minta Node 22.19, laptop ini 22.16.
- **State lokal Wrangler tidak ditulis ke disk**, karena tidak ada yang disimpan.
- **Log Worker dimatikan**, karena kode room ada di URL WebSocket.
- **WebSocket biasa, bukan Hibernation.** Client mengirim ping tiap 4 detik dan koneksi diam ditutup setelah 15 detik, jadi tidak ada yang perlu ditidurkan. Skor cukup di memori.
- **Tombol "Keluar room" langsung mengosongkan tempat**, supaya bisa pindah dari HP ke laptop tanpa menunggu 2 menit.
- **"Main bareng hari ini" dihitung per sesi**, karena tidak ada database.
- **`npm test` lewat `scripts/tes.mjs`**, karena Vitest gagal kalau terminal memakai `c:` kecil.
- **Gandeng tangan:** posisi yang diajak dihitung di tiap HP dari posisi penuntun, jadi tidak bergetar dan tidak bergantung ke fps.
- **Tombol "Main" di Fase 2** baru membuat hewannya jingkrak. Waiting room ada di Fase 3.
- **Ajakan gandeng habis sendiri setelah 12 detik**, dan gandengan lepas kalau salah satu duduk atau terputus.
- **Musik dan suara punya tombol terpisah.** Tombol suara mematikan semuanya, termasuk musik.
- **Tes browser memakai build mode `uji`**: sama dengan production, ditambah simulasi delay. Build production tidak berisi alat debug.
