# Laporan ruang rahasia

Ketiga bagian selesai: room 5 orang dengan kode 6 huruf, Gerobak Bunga, dan Kubah Laut. Branch `lobby-adu-kata`, tag `ruang-rahasia`. Tidak di-push dan tidak di-deploy.

**Foto kalian aman:** `GAMBARR.jpg` belum pernah masuk git. Sekarang ada di `privat/`, tidak ada di file lain hasil build, metadatanya dibuang, dan alamat langsungnya 404. Folder `privat/` ikut tersinkron ke OneDrive-mu, karena project-nya memang di sana.

## Yang jadi

- **Room:** kode seperti `KM5 Y7T` lewat enam ubin katak, muat 5 orang, papan skor per orang. Balapan, Adu Kata, dan Photobooth tetap berdua. Orang ketiga melihat "Lagi dipakai Delf dan Dia".
- **Barang:** 7 bunga dan minuman. `F` untuk kasih dan terima, `X` untuk simpan. Tidak ada tombol yang bentrok.
- **Kubah Laut:** makan malam 12 menu, suapin, cheers, vas, kuartet yang geraknya mengikuti nada, 4 lagu, dansa, 90 kartu ngobrol, botol, ubur-ubur harapan, bangku, foto Polaroid, dan Puncak Malam.

## Hasil tes

- 277 tes unit lolos. `cek:deploy` semuanya OK, termasuk pemeriksaan foto.
- Tes browser: 76 lolos di Chromium laptop, Android, dan Safari versi Windows. Sembilan sempat gagal saat dijalankan sekaligus, lalu lolos saat diulang. Tujuh karena laptopnya kelebihan beban atau tesnya kurang sabar. Dua lagi tesnya yang harus dibetulkan.
- Dansa dengan delay 200 ms tetap menyambung. Masuk keluar 20 kali tidak menambah memori. 60 fps di laptop ini.

## Yang belum

- Belum dicoba di dua laptop asli, internet, MacBook, atau HP asli. Kubah Laut di HP baru disiapkan, belum dites sama sekali.
- **Aku tidak bisa mendengar musiknya.** Notnya benar menurut sumbernya, tapi enak tidaknya harus kamu yang menilai. Melodi *Salut d'amour* kubaca dari rekaman, jadi paling mungkin ada nada yang meleset.
- `privat/kami.json` masih kosong, jadi "Hari ke-..." belum muncul.

## Cek 5 ini dulu

1. Masuk Kubah Laut dengan suara menyala, lalu putar keempat lagu. Ada nada yang janggal?
2. Buka `/rahasia/foto` di jendela Incognito. Harus "Tidak ada".
3. Makan malam berdua: suapin, cheers, dan taruh bunga di vas.
4. Dansa berdua dari dua laptop. Panahnya terasa pas dengan musiknya?
5. Bikin room, lalu masuk dari laptop lain dengan mengetik kodenya.
