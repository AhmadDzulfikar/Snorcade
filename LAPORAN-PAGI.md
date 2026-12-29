# Laporan pagi: Photobooth

Ketujuh tahap sudah jadi dan jalan dengan kamera palsu. **Belum pernah dicoba dengan kamera asli, MacBook, atau dua laptop lewat internet.** Semuanya di branch `photobooth`, belum di-push dan belum digabung ke `main`.

## Menjalankan

- Lokal: `npm run dev`, buka http://localhost:5173, lalu jalan ke kuda nil. Mode dua laptop bisa dicoba sendirian dengan satu jendela biasa dan satu jendela Incognito. Dua jendela biasa dianggap orang yang sama.
- Deploy: `npx wrangler login` (sekali saja), lalu `npm run deploy` dari branch ini. Alamatnya `https://main.sepermainan.workers.dev`, asalkan subdomain akunmu `sepermainan`. Main dengan pasangan perlu deploy dulu, karena browser hanya memberi kamera ke alamat https.

## Hasilnya

- **Jadi:** satu dan dua laptop, suit, 16 frame, 22 latar ditambah warna bebas dan foto sendiri, 9 efek, 5 aksesori, cetak dari mulut kuda nil, PNG, dinding foto, 17 suara.
- **Gagal:** tidak ada tahap yang gagal. Yang masih kurang: preview turun ke sekitar 20 fps kalau Love dan Petir menyala bersamaan (tanpa efek 28), dan pembukaan pertama butuh 11 sampai 17 detik.
- **Masih sederhana:** refresh di mode satu laptop mengulang dari awal. Di laptop lambat, preview bisa menyisakan sedikit benda di dekat bahu, tapi fotonya tidak.
- **Tes:** 168 tes unit dan 51 tes browser lolos, termasuk balapan dan lobby yang lama. Yang gagal di putaran terakhir sudah dibetulkan dan diulang, rinciannya di `PROGRESS.md`.

## Belum bisa dites

- Safari dan MacBook, sama sekali. Chrome berhasil bukan bukti Safari aman.
- Kamera asli, terutama di ruangan gelap.
- Video langsung lewat internet, dan mic.
- Pistol, saranghae, dan setengah hati dengan tangan sungguhan.
- Suaranya. Aku tidak bisa mendengar.

## Cek 5 ini dulu

1. Potongan rambut dan warna mukamu di kamera asli, siang dan malam.
2. Safari di MacBook, dari izin kamera sampai PNG ter-download.
3. Dua laptop beda WiFi. Lihat tulisan di pojok studio: "Bagus" atau "Tanpa video"?
4. Petir, pistol, dan cium dengan tangan sungguhan. Gampang keluar, atau suka salah?
5. Animasi kuda nil mencetak dengan suara menyala. Lucu atau mengganggu?

## Keputusanku sendiri

- Kalau cuma frame atau cuma latar yang beda, pemenang suit mendapat yang beda itu.
- Pembuat room selalu di kiri di dua layar, dan urutan nama di frame mengikuti posisi di foto.
- Pistol wajib dua jari dan jempol, karena satu jari terlalu mirip petir.
- Dinding foto di mode dua laptop butuh persetujuan berdua.
- Jalur cadangan video (TURN) mati. Kalau di nomor 3 selalu "Tanpa video", nyalakan dengan cara di `README.md`. Fotonya tetap jadi tanpa itu.

Gambar semua halaman ada di `docs/visual/photobooth/`, dan penjelasan tiap tahap di `docs/photobooth-dialog.md`.
