# Sepermainan

Arcade kecil untuk berdua, muat sampai enam orang. Lihat `SPEC-ARCADE.md` untuk spec lengkapnya.

## Menjalankan

```
npm install
npx playwright install chromium webkit   # sekali saja, untuk tes
npm run dev                              # http://localhost:5173
```

| Perintah | Gunanya |
|---|---|
| `npm run dev` | server lokal |
| `npm run dev:hp` | sama, tapi bisa dibuka dari HP di WiFi yang sama |
| `npm test` | unit test |
| `npm run test:e2e` | tes dua pemain di browser |
| `npm run bot` | pasangan palsu, bikin room sendiri |
| `npm run bot -- KODE` | pasangan palsu di room kamu (bisa juga tempel linknya). Ikut masuk mesin, memasukkan koin, balapan, dan bertarung di Adu Kata (lawan pasangan maupun berdua lawan bos) |
| `npm run bot -- KODE --jumlah 5` | satu sampai lima teman palsu sekaligus. Ikut balapan, hompimpa, puzzle, dan berfoto dengan siluet buatan sendiri |
| `npm run bot -- KODE --puzzle` | bot yang langsung duduk di puzzle dan ikut menyusun. Bisa digabung dengan `--jumlah` |
| `npm run kata:build` | menyusun ulang data kata dan arti untuk Adu Kata. Sumbernya diunduh ke `kata-source/` |
| `npm run kubah:build` | menyusun ulang lagu, sampel alat musik, dan lukisan untuk Kubah Laut |
| `npm run puzzle:gambar` | menyusun ulang 16 gambar puzzle: 12 dari Wikimedia Commons, 4 digambar dari `scripts/ilustrasi/`. Tambahkan ID di belakangnya untuk satu gambar saja |
| `npm run lembar -- FOLDER` | render semua gambar hewan dan perabot ke PNG |
| `npm run visual -- FOLDER` | potret Pulau Tempurung dari 10 kamera tetap (butuh server mode uji) |
| `npm run bicara:build` | membuat ulang suara lawan dan pemain di balapan dari `content/voice-lines.ts` dan `content/player-lines.ts`. Butuh Kokoro, caranya di `docs/rekam-suara.md` |
| `npm run contoh:mesin` | membuktikan panduan `docs/tambah-mesin.md` masih benar, di salinan sementara |
| `npm run check` | typecheck dan semua tes |
| `npm run cek:deploy` | build, lalu periksa hasilnya dengan alamat production |
| `npm run deploy` | sama, lalu deploy ke Cloudflare |

## Deploy pertama kali

1. Bikin akun gratis di Cloudflare dan verifikasi email.
2. `npx wrangler login`
3. `npm run deploy`. Kalau diminta subdomain `workers.dev`, isi `sepermainan`.

Alamatnya `https://main.sepermainan.workers.dev`: `main` dari `name` di `wrangler.jsonc`, `sepermainan` dari subdomain akun Cloudflare. Kalau akunnya sudah punya subdomain lain, ganti di dashboard bagian Workers & Pages. Server menerima alamat mana pun tempat dia dibuka, jadi tidak ada kode yang perlu diubah.

Jangan deploy saat sedang main. Room ada di memori, jadi balapan yang berjalan hilang dan semua kembali ke lobby.

## Alat bantu saat development

Tambahkan ke alamat, hanya jalan di `npm run dev`:

- `&debug=1`: ping, fps, pesan per detik, tombol delay 150 ms, dan tombol putus 5 detik
- `&lag=150`: langsung mulai dengan delay 150 ms
- `/dev/kart`: satu kart tanpa lawan, dengan slider untuk semua angka di `shared/balap/tuning.ts` dan tombol "Salin nilai"
- `/dev/foto/`: semua frame, latar, dan efek photobooth tanpa kamera
- `/dev/puzzle/`: semua gaya potongan dengan keping direnggangkan, seed, dan tombol "Selesaikan sampai tersisa 5"
- `&rtc=mati`: photobooth dua laptop tanpa video langsung, untuk mencoba mode cadangannya

## Main rame-rame

Spesifikasinya di `PROMPT-RAME-RAME.md`, dan penjelasannya di `docs/rame-rame-dialog.md`.

| Tempat | Paling banyak |
|---|---|
| Room, Balapan, Puzzle | 6 |
| Photobooth | 4 laptop |
| Adu Kata, meja makan, bangku kaca, sofa lobby | 2 |
| Kubah Laut | tidak punya batas sendiri, ikut isi room |

- Kapasitas room ditulis sekali di `ROOM_MAX`, `shared/config.ts`. Kapasitas mesin ada di datanya masing-masing, `shared/mesin.ts`.
- Aturan dan tampilan baru hanya muncul mulai dari tiga orang. `tests/unit/rekaman-berdua.test.ts` memastikan pesan jaringan saat berdua tidak berubah. Kalau perubahannya memang disengaja, rekam ulang sesuai petunjuk di file itu.
- `npx tsx scripts/awet.ts 30`: enam orang bermain 30 menit sambil mengukur memori. `npx tsx scripts/ukur-kuota.ts`: menghitung pesan yang benar-benar dikirim. Dua-duanya butuh server mode uji di port 4173.

## Adu Kata

Hanya untuk laptop. Dibuka dari katak di lobby. Spesifikasinya di `PROMPT-ADU-KATA.md`.

- Semua angka pertarungan ada di `shared/adu-kata/balance.ts`. Setelah mengubahnya, jalankan `npm test -- adu-kata`: ada simulasi yang memeriksa panjang pertarungan dan peluang menang.
- Arti yang salah diperbaiki di `content/arti-tambahan.csv` (kata, kelas, arti), lalu `npm run kata:build`. Kelasnya `n` benda, `v` kerja, `a` sifat, `x` lainnya. Tulisan di sini selalu menang atas kamus.
- Kata Hidup ditambah di `content/kata-hidup.ts`, dan kata yang dilarang di `content/kata-terlarang.txt`.
- Server tidak menyimpan kamus. Laptop masing-masing yang memeriksa kata lawannya, jadi dua laptop harus memakai versi data yang sama.

## Puzzle

Hanya untuk laptop, satu sampai enam orang. Dibuka dari gajah di lobby. Spesifikasinya di `PROMPT-PUZZLE.md`, dan penjelasannya di `docs/puzzle-dialog.md`.

- Aturannya fungsi murni di `shared/puzzle/`: memotong, menempel, waktu, dan rekor. Tampilannya di `client/puzzle/`.
- Pemegang kotak yang memotong, lalu hasilnya dikirim ke yang lain. Gambar unggahan hanya lewat server, tidak disimpan.
- Progres tersimpan di browser semua pemain (IndexedDB, maksimal 8 kotak). Tombol Unduh di rak membuat file `.sepermainan` yang bisa dibuka lagi di browser lain.
- Server room hanya menyimpan posisi keping di penyimpanan Durable Object, dan menghapusnya 24 jam setelah room kosong.
- Menambah gambar bawaan: tambahkan di `client/puzzle/gambar.ts` dan `scripts/puzzle-gambar.ts`, jalankan `npm run puzzle:gambar`, lalu catat sumbernya di `CREDITS.md`. Tes menolak gambar yang belum tercatat.

## Kubah Laut dan foto kalian

Ruang rahasia di balik pintu palka di lobby. Tidak ada password, dan semua orang di room boleh masuk. Yang tetap berdua hanya meja makan dan bangku kaca.

- Fotonya `privat/GAMBARR.jpg`. Untuk menggantinya, timpa file itu lalu build ulang. Kalau filenya tidak ada, piguranya bertuliskan "Fotonya nyusul".
- Isi `privat/kami.json` dengan `{ "tanggalJadian": "2025-08-17" }` untuk memunculkan "Hari ke-..." di bawah foto.
- Folder `privat/` tidak pernah masuk git. **Jadi kalau project ini di-clone di laptop lain, salin foldernya sendiri**, dan build harus dijalankan di laptop yang punya folder itu.
- Fotonya hanya bisa dibuka dari dalam Kubah Laut. Tidak ada secret yang perlu dipasang.

## Photobooth

Hanya untuk laptop. Dibuka dari kuda nil di lobby, atau langsung lewat link ajakannya (`/?room=KODE&ke=foto`). Spesifikasinya di `PROMPT-PHOTOBOOTH.md`.

- Kamera hanya jalan di `https` atau `localhost`. Dari laptop lain lewat `npm run dev:hp` kameranya ditolak browser, jadi mode dua laptop dites di alamat hasil deploy. Untuk mencobanya sendirian di satu laptop, buka link ajakannya di jendela Incognito.
- Satu laptop, atau dua sampai empat laptop. Mulai dari tiga orang, frame-nya ditentukan lewat hompimpa.
- `&rtc=tanpa-2` memblokir video langsung dengan kursi nomor 2 saja, untuk mencoba satu pasang yang gagal nyambung.
- Foto tidak pernah disimpan di server. Yang belum selesai disimpan di browser masing-masing.
- Saat pertama dibuka, sampai 43 MB file AI (sebelum dikompres) diunduh dari alamat yang sama dengan websitenya.

**TURN** (jalur cadangan video, mati secara default). Perlu dinyalakan kalau tulisan di pojok studio selalu "Tanpa video". Foto tetap jadi tanpa ini.

1. Di dashboard Cloudflare buka Realtime, lalu TURN Server, dan buat satu key.
2. `npx wrangler secret put TURN_KEY_ID`
3. `npx wrangler secret put TURN_KEY_API_TOKEN`

Menurut [docs Cloudflare](https://developers.cloudflare.com/realtime/turn/faq/), 1.000 GB pertama tiap bulan gratis, lalu $0,05 per GB. Belum dipastikan apakah akunnya harus punya kartu pembayaran.

## Pemakaian free plan

Diukur 31 Desember 2026 dengan `npx tsx scripts/ukur-kuota.ts`, yang menghitung pesan yang benar-benar dikirim browser. Batasnya 100.000 permintaan per hari untuk satu akun. 20 pesan WebSocket yang masuk ke server dihitung satu permintaan, dan pesan keluar gratis.

| Kegiatan, tanpa henti | Pesan per detik tiap orang | Permintaan per jam | Cukup untuk |
|---|---|---|---|
| Balapan 6 orang | 15,1 | 16.300 | 6 jam per hari |
| Balapan 2 orang | 14,4 sampai 15,5 | 5.200 sampai 5.600 | 18 jam per hari |
| Puzzle 6 orang, tangan bergerak terus | 11,0 | 11.800 | 8 jam per hari |
| Lobby 2 orang, jalan terus | 11,1 | 4.000 | 25 jam |
| Diam di lobby, garasi, atau puzzle, tiap orang | 0,25 sampai 0,4 | 45 sampai 75 | tidak terasa |

Batasnya untuk semua room digabung. Dua room berisi enam orang yang balapan terus berarti 3 jam, bukan 6. Kalau habis, layarnya bilang "Kuota hari ini habis, balik lagi jam 7 pagi ya", lalu menyambung sendiri setelah kuotanya kembali pukul 00.00 UTC.

| Batas lain | Pakai | Batas gratis per hari |
|---|---|---|
| Durasi Durable Object, 0,128 GB x detik | sekitar 460 GB-s per jam untuk satu room | 13.000 GB-s, cukup untuk satu room 24 jam penuh |
| Baris yang ditulis, hanya puzzle (posisi keping + jadwal hapus, tiap 5 dtk) | sekitar 1.440 per jam | 100.000 |
| Storage, 2.000 keping sekitar 50 KB per room, dihapus setelah 24 jam | di bawah 1 MB | 5 GB |

Angka batasnya dicek di [docs Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/), 31 Desember 2026.
