# Penilaian gambar: Pulau Tempurung

Kamera tetapnya ada di `scripts/visual.ts` (10 titik). Cara mengambil ulang: jalankan server mode uji, lalu `npm run visual -- FOLDER semua pantai`.
Nilai 1 sampai 5, dinilai sendiri oleh Claude dari gambar ukuran laptop dan HP. Yang menentukan tetap Syafiq.

Perbandingan cepat: `pantai-sebelum-sesudah.jpg` (kiri versi polos, kanan putaran 3).

| Putaran | Titik | Jalan terbaca | Siluet | Kepadatan | Cahaya | Kekompakan | Kelucuan |
|---|---|---|---|---|---|---|---|
| 0 (polos) | semua | 4 | 2 | 1 | 2 | 3 | 2 |
| 1 | semua | 5 | 4 | 4 | 3 | 4 | 3 |
| 2 | start | 5 | 5 | 5 | 4 | 4 | 5 |
| 2 | tengah | 5 | 5 | 4 | 4 | 4 | 4 |
| 2 | ke dermaga | 5 | 4 | 3 | 4 | 3 | 4 |
| 3 | start | 5 | 5 | 5 | 4 | 5 | 5 |
| 3 | tengah | 5 | 5 | 5 | 4 | 5 | 4 |
| 3 | ke dermaga | 5 | 4 | 4 | 4 | 4 | 4 |

| 4 | dermaga | 5 | 5 | 4 | 4 | 5 | 4 |
| 4 | hutan, cabang | 4 | 4 | 5 | 3 | 5 | 4 |
| 4 | hutan, tengah | 5 | 4 | 5 | 4 | 5 | 4 |
| 4 | goa | 5 | 5 | 4 | 5 | 4 | 4 |
| 4 | tebing | 5 | 5 | 4 | 4 | 5 | 5 |
| 4 | kampung | 4 | 4 | 5 | 4 | 5 | 5 |
| 4 | sirip | 5 | 4 | 4 | 4 | 5 | 4 |

## Yang diperbaiki tiap putaran

1. Tribun penonton, warung kelapa, menara penjaga, istana pasir raksasa, payung, umbul-umbul, perahu, pulau jauh, camar, bayangan matahari, dan buggy pantai.
2. Semuanya terlalu oranye. Pasir jadi krem, laut toska, langit biru ke peach, awan putih, cahaya langit lebih sejuk. Kura-kura petugas start dibuat ulang.
3. Buih laguna bersudut dihaluskan, daun kelapa dibuat ulang, bayangan dipertegas, dan tikungan menuju dermaga diisi.

4. Enam bagian lain didandani: perahu dan papan yang melompat, beringin berlampion, kristal dan air terjun, kepala kura-kura, rumah panggung dan umbul-umbul, serta sirip dengan kerang. Berkas cahaya hutan dilembutkan, dan bodi kart bisa kotor kena lumpur.

## Yang masih kurang

- Bayangan di pasir kadang berbintik di jarak dekat.
- Di cabang hutan, satu tajuk pohon di kanan cukup gelap dan besar.
- Belum ada bloom untuk boost dan kristal. Dilewati supaya HP tetap ringan.
