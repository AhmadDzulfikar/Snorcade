# Laporan lobby

Lobby, ruang tunggu Balapan, dan halaman depan sudah dirombak. Semuanya di branch `lobby-adu-kata` dengan tag `lobby-baru`. Tidak di-deploy dan tidak di-push. Branch `photobooth` dengan `rilis-v1` tidak berubah.

## Yang jadi

- **Garasi Tempurung.** Dua kart 3D di atas podium, lengkap dengan karakter dan baju kalian. Ganti warna langsung terlihat di layar pasangan. Selama dia belum datang, kart-nya ditutup kain. Pilihannya jadi satu papan jepit, tanpa scroll.
- **Lobby satu layar.** Seluruh ruangan terlihat di laptop, tidak ada benda yang terpotong atau tertutup tombol. Tiap mesin punya sudut sendiri, dan papan namanya menyala.
- **Tempat milik kalian.** Papan nama berdua, jendela yang mengikuti jam laptop, papan skor dengan nama kalian, dan empat pigura foto. Fotonya tetap ada setelah refresh, maksimal 8, hanya di browser masing-masing.
- **Halaman depan.** Lobby yang diburamkan sebagai latar, dan tombol "Masuk room" yang menerima kode atau link. Kode yang salah tidak membuat room baru.
- **Petunjuk** hanya muncul penuh sekali, dan isinya mengikuti perangkat.

Lobby dan garasi berjalan 60 fps di laptop ini.

## Yang belum

- Belum dicoba di HP asli, MacBook, atau dua laptop lewat internet.
- "Rekor kita" baru terisi setelah balapan berikutnya, karena sebelumnya rekor per peta tidak pernah disimpan.
- Tulisan "Foto dulu yuk" di pigura kecil di layar 1366x625.

## Cek 5 ini dulu

1. Buka lobby di laptopmu. Ada yang terpotong atau terasa sempit?
2. Masuk garasi berdua, ganti warna kart, lalu masukkan koin.
3. Foto di kuda nil, tekan "Pajang di lobby", lalu refresh. Fotonya masih ada?
4. Klik pigura, lalu coba ganti dan hapus fotonya.
5. Salin link dari lobby, lalu tempel di "Masuk room" dari jendela Incognito.

## Keputusanku sendiri

- Foto berdua tetap butuh persetujuan berdua untuk dipajang. Kalau dihapus, hilang juga dari lobby pasangan yang sedang tersambung.
- Selama pasangan ada, tombol "Main sendiri" menempati bekas "Salin ajakan".
- Minuman sekarang bertahan 30 detik, sesuai permintaan. Tadinya 60.

Penilaian dan gambar sebelum-sesudah ada di `docs/visual/lobby/`.
