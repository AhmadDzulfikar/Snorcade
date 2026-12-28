# Catatan gaya untuk photobooth

Diambil dari lobby, waiting room, wardrobe, dan balapan yang sudah jalan (dipotret 29 Desember 2026, 1280 x 720), dan dari `client/style.css` serta `client/art/`.

| Hal | Yang dipakai di Snorcade |
|---|---|
| Outline | `tinta` #16303D, 4 px untuk gambar 240 px dan tombol besar, 3 px untuk tombol kecil dan chip. Ujung dan sambungan selalu membulat |
| Sudut | Kartu 22 sampai 30 px, tombol 18 px, ikon 14 sampai 16 px, chip 12 px |
| Bayangan tombol | Satu blok `tinta` lurus ke bawah, 5 sampai 8 px, tanpa blur. Saat ditekan tombol turun sejauh bayangannya |
| Warna | Rata, tanpa gradasi. Satu warna dasar dan satu versi lebih tua untuk bagian yang menjauh. Kilau kecil putih tembus pandang |
| Bayangan benda | Lonjong `tinta` 28% di bawah kaki |
| Mata hewan | Bangun: bulatan `susu` dengan pupil `tinta` dan satu titik cahaya di kiri atas. Senang: lengkung ke atas. Tidur: lengkung ke bawah |
| Pipi | Lonjong `permen` tanpa outline |
| Huruf | Lilita One untuk judul dan tombol, Nunito 600 sampai 800 untuk isi, minimal 14 px |
| Status terpilih | `kunyit` untuk kartu dan tab, `mint` untuk saklar dan pilihan aktif |
| Gerak | Tombol 90 ms, panel 200 sampai 280 ms, sedikit memantul |

## Yang dipakai di photobooth

- Dua token baru, hanya hidup di dalam `.foto`: `lidah` #C2476B dan `gusi` #8E2F4E
- Halaman sebelum studio digambar sebagai rongga mulut: gigi `susu` ber-outline, tirai dan lantai dari lidah, kerongkongan di belakang
- Studio memakai `krem`, `susu`, dan `tinta` di sekitar preview. Pink cuma ada di satu tombol, supaya mata tidak salah menilai warna kulit
- Satu tombol `tomat` per layar
- Latar ilustrasi memakai outline yang lebih muda (#2C4453) di lapis belakang dan `tinta` di lapis depan, supaya orangnya tetap paling tegas
- Tidak ada jendela komputer retro, kertas kotak-kotak, atau font pixel
