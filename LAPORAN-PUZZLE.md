# Laporan puzzle

Game keempat selesai, semua 8 tahap. Branch `lobby-adu-kata`, tag `puzzle`. Tidak di-push dan tidak di-deploy.

## Yang jadi

- **Gajah** menggantikan mesin berkain kuning. Tidak ada lagi mesin yang tertutup.
- **Potongan:** enam gaya, 60 sampai 2.000 keping, ditambah kepingan kejutan berbentuk hewan dan benda.
- **Gambar:** 8 lukisan, 4 foto tempat, dan 4 ilustrasi sendiri yang berisi semua karakter kita. Bisa juga foto dari dinding lobby dan unggahan sendiri. Sumbernya ada di `CREDITS.md`.
- **Main:** 1 sampai 5 orang, dua mode, dan semua alat di spek. Yang lain bisa menyusul di tengah.
- **Simpan:** otomatis di browser semua pemain, bisa dilanjutkan di room lain, dan bisa diunduh jadi file `.sepermainan`.
- **Rekor:** buku catatan gajah dengan grafik, hanya membandingkan puzzle yang setara.

## Hasil tes

- 343 tes unit lolos, termasuk 2.000 keping di semua gaya dan lima bot dengan delay 200 ms.
- Tes browser di Chrome laptop, Android, dan Safari versi Windows semuanya lolos. Empat sempat gagal lalu lolos saat diulang: tiga karena laptop ini tidur di tengah tes, satu karena dua kelompok tes kujalankan bersamaan.
- Chrome dan Safari melihat potongan yang sama persis. 1.000 dan 2.000 keping tetap 60 fps di laptop ini. Buka tutup 20 kali tidak menambah memori.
- `cek:deploy`: semua OK. Foto pribadi kalian tidak ikut ke mana-mana.

## Yang belum

- **Memotong 2.000 keping gaya Liar masih 4 sampai 5 detik**, targetnya di bawah 4. Gaya lain sudah. Potongannya disiapkan selagi memilih, jadi biasanya tidak terasa.
- **Aku tidak bisa mendengar**, jadi bunyi klik, hujan, dan musiknya belum dinilai siapa pun.
- Belum dicoba di MacBook, dua laptop asli, atau lewat internet. Cubit trackpad di Safari kutulis dari cara kerjanya, belum pernah kucoba.
- Membuka foto HEIC tergantung browsernya. Chrome menolak dengan pesan untuk mengubahnya ke JPG.

## Cek 5 ini dulu

1. Main 60 keping sendirian dengan suara menyala. Bunyi "klik"-nya enak didengar berulang kali?
2. Zoom dan geser pakai trackpad, di laptopmu dan di MacBook. Arah dan kecepatannya pas?
3. Main berdua dari dua laptop, pakai foto kalian. Gambarnya sampai utuh di laptop dia?
4. Tutup tab di tengah permainan, lalu lanjutkan dari rak "Belum selesai".
5. Buka mode Polos 150 keping. Susahnya masih seru, atau bikin kesal?
