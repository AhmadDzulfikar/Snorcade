# Laporan Adu Kata

Adu Tepuk sudah diganti Adu Kata, dan semua tahap selesai. Semuanya di branch `lobby-adu-kata`. Tidak di-deploy dan tidak di-push.

## Yang jadi

- **Pertarungan penuh** dengan keyboard atau mouse. Kerusakan dan arti muncul selagi menyusun kata.
- **Empat mode:** lawan pasangan, lawan bot (3 tingkat), Petualangan 6 lawan, dan berdua lawan Profesor Uhu.
- **7 huruf spesial, 5 jimat, Kata Hidup** dalam 10 kelompok, dan ciri khas tiap lawan yang selalu diberi tanda dulu.
- **169 ribu kata sah.** 300 kata teratas semuanya punya arti, 5.000 teratas 96%, 20.000 teratas 58%. Sisanya dikosongkan, tidak dikarang. Unduhannya sekitar 320 KB.
- **Buku Kata:** cari, bintang, dengar pengucapan, dan salin semua.
- **Kata lawan benar-benar rahasia.** Tidak ada hurufnya di pesan jaringan sebelum kalian berdua mengunci.

## Yang kurang

- Arti dari kamus asli banyak yang ngawur. Hampir 400 sudah kubetulkan setelah membaca kata umum dan kata pendek. Istilah panjang yang jarang dipakai belum kubaca satu per satu.
- Karakter kita baru punya dua pose menyerang.
- Buku Kata dan progres Petualangan tersimpan di browser, jadi tidak ikut pindah laptop.

## Belum dites di dua laptop asli

- Lawan pasangan dan bos lewat internet. Baru dua browser di satu laptop, termasuk putus dan refresh di tengah ronde.
- Safari di MacBook. Baru WebKit di Windows, yang tidak punya suara.
- **Suaranya belum pernah didengar siapa pun.** Aku cuma bisa mengukur keras-pelannya.
- Tingkat kesulitan. Peluang menang (sekitar 87%, 63%, dan 33%) dihitung dari pemain tiruan, bukan kalian.

## Hasil tes

234 tes unit dan 74 tes browser lolos, termasuk balapan, photobooth, dan lobby. Setelah arti kata dibetulkan, tes Adu Kata diulang dan lolos lagi. Pemeriksaan build produksi juga lolos.

## Cek 5 ini dulu

1. Lawan Oyen di tingkat Seru sampai selesai, dengan suara menyala. Terlalu gampang atau susah? Ada suara yang mengganggu?
2. Ajak pasangan dari laptop lain, lalu refresh salah satu di tengah ronde.
3. Sambil main, perhatikan artinya. Yang janggal dicatat, membetulkannya cuma satu baris di `content/arti-tambahan.csv`.
4. Coba berdua lawan Profesor Uhu. Aku menargetkan kalian menang sekitar separuh.
5. Buka Buku Kata, lalu tekan tombol speaker dan "Salin semua".

Gambar dan penilaiannya ada di `docs/visual/adu-kata/`, penjelasan tiap tahap di `docs/adu-kata-dialog.md`, dan sumber datanya di `CREDITS.md`.
