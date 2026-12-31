# Laporan main rame-rame

Semua 7 tahap dikerjakan. Branch `lobby-adu-kata`, tag `rame-rame`. Tidak di-push dan tidak di-deploy. Kalau cuma mau perbaikan kart, tag `perbaikan-kart` bisa di-deploy duluan.

## Yang jadi

- **Kart menumpuk** beres di Chrome dan WebKit. Penyebabnya: hanya petak kanan yang dibersihkan tiap gambar
- **Room, Balapan, dan Puzzle 6 orang.** Garasi berjajar, hitungan 20 detik setelah dua orang siap, dan host pengganti kalau yang lama putus
- **Photobooth 4 laptop.** Sambungan yang gagal ditangani per pasang, dan fotonya tetap jadi
- **Hompimpa** untuk 3 dan 4 orang. Pilihannya tidak bisa diintip lewat jaringan
- **Kubah Laut untuk semua orang.** Meja dan bangku tetap berdua, dansa berpasangan
- **Berdua tetap sama:** semua pesan jaringannya dibandingkan dengan rekaman sebelum perubahan

## Angka

| Yang diukur | Hasil |
|---|---|
| 6 orang, 30 menit, 15 balapan | 0 galat. Server tetap 3 MB. Browser 16,7 ke 19,1 MB dan melambat, isinya kode terkompilasi, bukan bocor |
| Laptop, 6 karakter paling rumit | 43 sampai 89 draw call, 143 sampai 342 ribu segitiga, 60 fps |
| Layar HP | 30 sampai 63 draw call, 50 sampai **121 ribu** segitiga (target 120) |
| Balapan 6 orang / 2 orang | 16.300 / 5.600 permintaan per jam, cukup untuk 6 / 18 jam sehari |
| Puzzle 6 orang | 11.800 per jam, cukup untuk 8 jam sehari |
| Tes unit | 441 lolos |
| Tes browser | 140 lolos, dan `npm run cek:deploy` bersih |

## Yang belum terbukti

- **6 laptop asli lewat internet belum pernah dicoba.** Semua tes memakai beberapa browser atau pemain tiruan di satu laptop. Host yang keluar dua kali dan dua orang putus bersamaan hanya diuji dengan pemain tiruan
- **Kamera asli banyak orang, Safari asli, dan HP asli** belum. Fps di atas adalah fps laptop ini
- **Tidak ada yang pernah mendengar suaranya**, termasuk seruan hompimpa
- **Satu tes tiruan iPhone** sempat gagal menyambung setelah refresh, lalu lolos 3 dari 3 saat diulang. Sebabnya tidak kutemukan

## Bug yang ketahuan dari mengulang tes

Tes empat laptop awalnya lolos, lalu gagal 2 dari 4 kali saat diulang. Dua sebabnya nyata dan sudah dibetulkan. Sekarang lolos 5 dari 5.

- Yang sambungannya putus sebentar saat menyiapkan kamera langsung ditinggal. Sekarang ditunggu sampai batas waktunya
- "Sip, lanjut" hilang kalau ditekan tepat saat sambungan putus. **Ini juga ada di versi yang sekarang online**

## Kalau video sering gagal nyambung

TURN tetap mati. Untuk menyalakannya perlu akun Cloudflare dan satu key di menu Realtime. 1.000 GB pertama gratis, lalu $0,05 per GB. Empat laptop yang semuanya lewat TURN memakai sekitar 2,2 GB per jam. Belum pasti apakah akunnya harus punya kartu pembayaran.

## 5 hal yang dicek pertama

1. **Garasi:** ganti kart 20 kali, harus selalu satu kart yang utuh
2. **Balapan berdua seperti biasa.** Kalau ada yang terasa beda dari dulu, itu bug
3. **Balapan 3 orang atau lebih dari rumah yang berbeda.** Gerakan kart teman halus, dan tabel hasilnya sama
4. **Photobooth 3 atau 4 laptop:** titik di samping nama hijau, dan hompimpanya terbuka serentak
5. **Kubah Laut:** dua orang makan sambil yang lain berdansa. Isi Kartu Ngobrol tidak muncul di layar orang ketiga

Daftar lengkap 15 menit bersama teman ada di `docs/cek-perangkat.md`. Penjelasan tiap tahap ada di `docs/rame-rame-dialog.md`.
