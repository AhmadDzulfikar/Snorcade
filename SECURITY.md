# Keamanan dan privasi

Keadaan per 31 Desember 2026, sesuai code yang ada di repo ini. Ini permainan kecil untuk teman, bukan tempat menyimpan rahasia.

## Siapa yang bisa membuka

- **Siapa pun yang tahu alamatnya.** Tidak ada akun dan tidak ada kata sandi. Halamannya diminta tidak muncul di mesin pencari (`noindex`), tapi itu hanya permintaan
- Siapa pun bisa membuat room baru dan bermain di sana. Room kita hanya bisa dimasuki orang yang punya kodenya
- Satu room paling banyak lima orang. **Kodenya adalah kuncinya**: siapa pun yang memegang link atau kode bisa masuk selama masih ada tempat. Tidak ada tombol untuk mengusir orang
- Kode room ikut tertulis di alamat sambungannya, jadi log server dimatikan

## Kode room

- Enam karakter dari 31 huruf dan angka, sekitar 887 juta kemungkinan, dibuat dengan pengacak kriptografi
- Isi room hilang setelah semua orang keluar. Kode lama hanya membuka room kosong yang baru
- Percobaan dibatasi di tiga tempat: 10 pertanyaan "room ini ada?" per menit per alamat IP, 60 sambungan per menit per alamat IP, dan 20 pertanyaan per menit untuk satu room dari semua orang
- Hitungan per IP dari Cloudflare berlaku per lokasi dan tidak persis. Cukup untuk menghentikan orang iseng, bukan untuk serangan besar

## Yang lewat server

| Data | Disimpan server? |
|---|---|
| Nama, karakter, posisi di lobby, emote, skor | Hanya di memori, hilang saat room kosong |
| Balapan: posisi kart, item, jurus, lap, dan rekaman Ghost | Tidak. Rekaman Ghost hanya diteruskan ke pasangan |
| Adu Kata: papan dan kata yang dikirim | Hanya di memori |
| Puzzle: posisi tiap keping | **Ya**, satu-satunya yang ditulis. Dihapus setelah room kosong 24 jam. Gambarnya tidak ikut |
| Gambar puzzle unggahan sendiri | Diteruskan ke teman semeja, tidak disimpan |
| Photobooth: video, suara, dan foto | Langsung antar laptop lewat WebRTC. Kalau jaringannya memblokir itu, fotonya lewat server dan tidak disimpan |

Semua pesan diperiksa bentuknya, dibatasi ukurannya (16 KB) dan jumlahnya (40 per detik), dan server menolak pemain yang mengaku sebagai orang lain. Waktu balapan dicocokkan dengan jam server. Catatan belajar di Adu Kata tidak pernah dikirim.

## Yang tersimpan di browser

Tersimpan di browser masing-masing, dan ikut hilang kalau data situsnya dihapus:

- Nama, karakter, ID acak pengenal pemain, kode room terakhir, dan pilihan suara
- Ghost dan rekor lap balapan, termasuk nama dan karakter pembalapnya
- Buku Kata, foto photobooth, foto dinding, serta gambar dan kemajuan puzzle

Orang lain yang memakai browser yang sama bisa melihat semuanya. Di komputer umum, hapus data situsnya setelah selesai.

## Foto di Kubah Laut

**Foto itu bisa dilihat siapa pun yang masuk ke sana.** Karena siapa pun bisa membuat room, artinya siapa pun yang tahu alamat situsnya.

Yang sudah dijaga: file fotonya tidak ada di repo GitHub, tidak ada di dalam code, lokasi dan data kameranya dibuang, nama filenya acak, dan alamat langsungnya selalu menjawab 404. File itu hanya keluar untuk browser yang masuk lewat Kubah Laut, dengan tiket sekali pakai dan cookie 12 jam. Tapi semua itu melindungi filenya, bukan membatasi pengunjungnya. Siapa pun yang sudah melihat juga bisa mengambil tangkapan layar.

## Suara rekaman sendiri

Kalau file di `audio-source/players/` diisi suara sendiri, suaranya ikut terbit di situs dan bisa diunduh siapa pun yang tahu alamatnya. Folder itu juga ikut ke GitHub kalau di-commit.

## Risiko yang masih ada

1. Foto di Kubah Laut terbuka untuk semua pengunjung. Jalan keluarnya: kode rahasia di pintunya, atau foto itu dikeluarkan dari situs
2. Orang yang mendapat kode room bisa masuk, dan tidak bisa diusir. Jalan keluarnya: buat room baru
3. Di balapan, tiap laptop menghitung kart-nya sendiri. Orang yang mengutak-atik browsernya bisa curang. Server hanya menolak waktu yang mustahil
4. Lewat WebRTC, dua laptop bisa melihat alamat IP satu sama lain selama photobooth
5. Belum pernah diperiksa orang luar. Pemeriksaannya hanya dari tes di repo ini dan `npm run cek:deploy`
