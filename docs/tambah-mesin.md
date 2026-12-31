# Menambah mesin baru

Lobby, ruang tunggu, koin, skor, dan room berenam sudah diurus. Mesin baru cukup membawa dua hal: aturannya di server, dan layarnya di browser.

Contoh yang jalan ada di `docs/contoh-mesin/`, namanya **Tepuk Cepat**: siapa yang duluan menekan tombol 20 kali, menang. Untuk membuktikan panduan ini masih benar:

```
npm run contoh:mesin
```

Perintah itu menyalin project ke folder sementara, menjalankan semua langkah di bawah, lalu memainkannya di dua browser. Project aslinya tidak disentuh.

## Langkahnya

| Ke | Apa | Contoh |
|---|---|---|
| 1 | Daftarkan namanya di `shared/mesin.ts` | `tepuk: { id: "tepuk", name: "Tepuk Cepat", tagline: "...", animal: "katak", siap: true, kapasitas: 2 }` |
| 2 | Taruh mesinnya di lantai lobby, di `shared/world.ts` bagian `OBJEK` | `{ id: "tepuk", jenis: "mesin", x: 1130, y: 640, alas: mesin, berdiri: depan }` |
| 3 | Beri warna papannya di `WARNA_MESIN`, `client/art/ruangan.ts` | `tepuk: "#8FD3B6"` |
| 4 | Tulis aturannya di `server/games/tepuk.ts`, lalu daftarkan di `server/games/daftar.ts` | `docs/contoh-mesin/server.ts` |
| 5 | Tulis layarnya di `client/games/tepuk/index.ts`, lalu daftarkan di `client/games/daftar.ts` | `docs/contoh-mesin/layar.ts` |

Isi persis tiap langkah ada di `docs/contoh-mesin/langkah.json`.

`kapasitas` adalah paling banyak berapa orang sekaligus, dan hanya ditulis di sini. Dua berarti orang ketiga melihat "penuh". Untuk lebih dari dua orang, server dan layarnya harus siap menerima kursi 0 sampai `kapasitas - 1`: tulis `BikinGame<number>`, dan pakai `k.ikut` untuk tahu kursi mana yang ikut. Contohnya `server/games/balap.ts`.

`animal` harus salah satu yang sudah digambar di `client/art/hewan.ts`. Hewan baru berarti menggambar tiga suasananya (tidur, bangun, senang) dan menambah suara `hewan.<nama>` di `client/audio/`.

## Yang harus ada di server

`BikinGame` menerima satu `KonteksServer`, dan mengembalikan:

- `pesan(dari, tipe, isi)`: pesan dari pemain. Kembalikan `false` kalau isinya tidak sah. Periksa bentuknya dengan zod `strictObject`, karena siapa pun bisa mengirim apa saja
- `siap()`: `true` kalau dua layar sudah memuat. Kalau belum, startnya diundur sendiri
- `pergi(s)` dan `masuk(s)`: pemain keluar dan masuk lagi
- `detak()` dan `berikutnya()`: untuk batas waktu. Kembalikan `null` kalau tidak perlu
- Panggil `k.selesai(hasil, pemenang)` tepat sekali. Skor di papan lobby bertambah sendiri

Aturan paling penting: **server yang menghitung, layar cuma menampilkan.** Di Tepuk Cepat, laptop hanya bilang "aku menekan", dan server yang menambah angkanya.

## Yang harus ada di layar

`mount(ctx)` mengembalikan `pause`, `resume`, dan `destroy`.

- Mulai pada `ctx.startAt` menurut `ctx.serverNow()`, supaya dua layar mulai bersamaan
- `ctx.mode` bernilai `"sendiri"` kalau tidak ada pasangan. Di situ semua dihitung sendiri
- Kirim lewat `ctx.send`, terima lewat `ctx.on`. Hasil dari server datang sebagai `"hasil"`
- Panggil `ctx.finish(...)` setelah layar hasilnya tampil. Tombol "Main lagi" dan "Balik ke lobby" muncul sendiri
- `destroy` harus mematikan semua yang dinyalakan: timer, pendengar, suara, dan WebGL
- Ikuti `ctx.settings.reducedMotion` dan `ctx.settings.quality`

## Setelah jadi

1. Tambahkan pesannya ke tes di `tests/unit/`, memakai `RuangPalsu` untuk room tanpa browser
2. `npm run cek:deploy` memastikan ukurannya masih aman dan tidak ada alat tes yang ikut terbit
