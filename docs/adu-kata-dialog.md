# Dialog Adu Kata

Penjelasan singkat tiap tahap.

## Tahap 1: data kata, solver, dan aturan

🧑🏻‍🚀 Syafiq: Daftar katanya 169 ribu, kok unduhannya cuma 320 KB?

🧛🏻‍♂ Gw: Katanya diurutkan abjad, jadi kata yang bersebelahan mirip. `HEAVEN` lalu `HEAVENLY` cukup ditulis "sama 6 huruf, tambah LY". Daftarnya jadi separuh, lalu server mengompresnya lagi.

🧑🏻‍🚀 Syafiq: Terus artinya dari mana?

🧛🏻‍♂ Gw: Dari kamus FreeDict dan WikDict, ditambah sekitar 4.300 arti yang kutulis sendiri. Kamus itu disusun sukarelawan, jadi kata sehari-hari malah sering kosong atau aneh. 300 kata paling umum kuperiksa satu per satu. Kalau suatu kata tidak punya arti, tempatnya dikosongkan. Tidak ada yang dikarang.

🧑🏻‍🚀 Syafiq: `RUNNING` kok bisa jadi "berlari (run)"?

🧛🏻‍♂ Gw: Ada aturan imbuhan: `-ING`, `-ED`, `-ER`, `-S`, dan bentuk tidak beraturan seperti `WENT`. Kata dasarnya dicari dulu, lalu artinya disesuaikan. Yang tidak yakin dilewati.

🧑🏻‍🚀 Syafiq: Gimana caranya papan selalu punya kata 6 huruf?

🧛🏻‍♂ Gw: Dibalik. Bukan mengacak lalu berharap, tapi satu kata 6 huruf ditanam dulu, baru sisanya diisi dan semuanya dikocok. Jadi server pun bisa membuat papan yang adil tanpa menyimpan kamus.

## Tahap 2: satu pertarungan lawan bot

🧑🏻‍🚀 Syafiq: Kalau aku ngetik M, kok suaranya tidak mati seperti di lobby?

🧛🏻‍♂ Gw: Papan huruf mendengar keyboard paling dulu, lalu menghentikan pesannya. Lobby tidak pernah tahu kamu menekan M.

🧑🏻‍🚀 Syafiq: Bot-nya curang tidak?

🧛🏻‍♂ Gw: Tidak. Dia punya papan sendiri dan mencari kata sungguhan. Bedanya cuma berapa kata yang dia kenal dan sepanjang apa yang dia suka. Dia juga sengaja tidak selalu memilih yang terbaik. Pencariannya jalan di **worker**, jadi ketikanmu tidak tersendat.

## Tahap 3: gambar

🧑🏻‍🚀 Syafiq: Karakterku pakai baju yang sama dengan di lobby?

🧛🏻‍♂ Gw: Iya, gambarnya memang yang itu juga, cuma dibesarkan. Badannya dimiringkan ke arah lawan dan posenya diganti. Jadi baju baru di wardrobe otomatis ikut ke sini.

🧑🏻‍🚀 Syafiq: Kenapa papan katanya tidak pernah berubah tinggi?

🧛🏻‍♂ Gw: Supaya matamu tidak perlu mencari-cari. Kata 16 huruf mengecil, tidak turun baris, dan tempat artinya tetap ada walau kosong.

## Tahap 4: lawan pasangan

🧑🏻‍🚀 Syafiq: Bisa tidak dia mengintip kataku lewat alat developer?

🧛🏻‍♂ Gw: Tidak bisa. Selama dia belum mengunci katanya, server cuma mengirim "sudah siap". Huruf dan papanmu tidak ikut dikirim sama sekali, dan itu dites di pesan jaringannya.

🧑🏻‍🚀 Syafiq: Kalau WiFi-ku putus di tengah ronde?

🧛🏻‍♂ Gw: Waktu berhenti untuk kalian berdua, paling lama 30 detik. Papan, darah, dan sisa waktunya disimpan server, jadi setelah refresh kamu balik ke ronde yang sama.

🧑🏻‍🚀 Syafiq: Terus siapa yang memeriksa katanya sah atau tidak?

🧛🏻‍♂ Gw: Laptop lawanmu. Server cuma memeriksa hurufnya memang ada di papanmu. Dengan begitu server tetap ringan di paket gratis.

## Tahap 5: huruf spesial, lawan, Kata Hidup, jimat

🧑🏻‍🚀 Syafiq: Es mengurangi waktu lawan 10 detik. Kalau lawannya bot, atau aku main tanpa waktu?

🧛🏻‍♂ Gw: Bot tidak peduli waktu. Jadi di situ Es mengurangi serangan berikutnya 20%. Rasanya mirip: ronde berikutnya dia lebih lemah.

🧑🏻‍🚀 Syafiq: Serangan spesial lawan itu tiba-tiba?

🧛🏻‍♂ Gw: Selalu ada tandanya satu ronde sebelumnya, di bawah nomor ronde. Misalnya Oyen mengasah cakar dulu, baru ronde depannya satu ubinmu terkunci.

## Tahap 6: Petualangan, bos berdua, Buku Kata, suara

🧑🏻‍🚀 Syafiq: Bos dimainkan berdua, terus siapa yang memilihkan kata bosnya?

🧛🏻‍♂ Gw: Laptop kalian berdua menghitung kata yang sama dari seed yang sama, lalu server memakai yang sampai lebih dulu. Server tidak punya kamus, jadi tidak bisa memilih sendiri.

🧑🏻‍🚀 Syafiq: Buku Kata hilang kalau ganti laptop?

🧛🏻‍♂ Gw: Iya, disimpan di browser masing-masing. Tombol "Salin semua" gunanya untuk itu juga.

## Tahap 7: penyeimbangan

🧑🏻‍🚀 Syafiq: Tahu dari mana peluang menangnya sekian persen?

🧛🏻‍♂ Gw: Komputer memainkan ratusan pertarungan dengan pemain tiruan yang kosakatanya menengah, lalu angkanya disetel sampai dekat target. Tapi pemain tiruan bukan kalian. Kalau tingkat Seru terasa terlalu gampang atau susah, itu yang paling perlu kudengar.
