# Main rame-rame, dalam obrolan

## Tahap 1: kart menumpuk di Garasi

🧑🏻‍🚀 Syafiq: Kart gua di garasi jadi kue lapis tiap ganti kart. Kenapa?

🧛🏻‍♂ Gw: Dua kart itu digambar ke satu kanvas, dibagi dua petak. Sebelum gambar baru, kanvasnya harus dilap dulu. Ternyata yang dilap cuma petak kanan.

🧑🏻‍🚀 Syafiq: Kok bisa cuma setengah?

🧛🏻‍♂ Gw: Three.js punya "batas potong", semacam penggaris yang bilang "gambar di petak ini saja". Penggarisnya disalin pas `setRenderTarget` dipanggil. Kodenya mencabut penggaris itu sesudah dipanggil, jadi telat. Yang kepakai masih penggaris terakhir, petak kanan.

🧑🏻‍🚀 Syafiq: Terus kenapa baru kelihatan pas ganti kart?

🧛🏻‍♂ Gw: Pas diam, gambar barunya jatuh persis di atas yang lama, jadi nggak ketahuan. Begitu berputar, tiap posisi tertinggal. Kedalamannya juga nggak dilap, makanya kart berikutnya ikut nyangkut di tumpukan yang sama.

🧑🏻‍🚀 Syafiq: Tempat lain aman?

🧛🏻‍♂ Gw: Cuma garasi yang menggambar dengan cara ini. Podium dan layar hasil dilap otomatis tiap gambar, Ghost di panel cuma titik hijau biasa. Kart pasangan ada di petak kanan, jadi dari dulu kebetulan selamat.

🧑🏻‍🚀 Syafiq: Buktinya beres?

🧛🏻‍♂ Gw: Tesnya memotret kart waktu baru dibuka, ganti 20 kali secepatnya, balik ke kart awal, lalu potret lagi. Sebelum dibetulkan bedanya 33 sampai 76 persen. Sekarang di bawah 0,4 persen, di Chrome dan di WebKit, mesinnya Safari.

## Tahap 2: room 6 orang dan Puzzle 6

🧑🏻‍🚀 Syafiq: Tinggal ganti angka 5 jadi 6 kan?

🧛🏻‍♂ Gw: Harusnya. Makanya sekarang angkanya cuma ditulis sekali, `ROOM_MAX`. Kapasitas mesin ada di data mesinnya masing-masing. Kalau nanti mau 8, ganti satu angka itu, terus tambah warna dan tempat muncul.

🧑🏻‍🚀 Syafiq: Gua takut main berdua jadi beda rasanya.

🧛🏻‍♂ Gw: Sebelum nyentuh apa pun, gw rekam dulu semua pesan yang diterima dua orang selama satu balapan penuh dan satu sesi foto. Tesnya memutar ulang skenario yang sama dan membandingkan satu per satu. Kalau ada pesan yang berubah, nambah, atau hilang, tesnya merah.

🧑🏻‍🚀 Syafiq: Terus "satu paket" itu apa?

🧛🏻‍♂ Gw: Bayangin enam orang masing-masing ngirim surat tiap detik, dan pak pos nganter surat satu-satu ke lima orang lain. Capek. Sekarang pak posnya nunggu sebentar, semua surat dimasukin satu amplop, tiap orang dapat satu amplop. Isinya sama, bolak-baliknya jauh lebih sedikit.

🧑🏻‍🚀 Syafiq: Berarti ada nunggunya dong?

🧛🏻‍♂ Gw: Paling lama seperdua belas detik, dan cuma kalau bertiga ke atas. Berdua tetap diantar langsung.

🧑🏻‍🚀 Syafiq: Kalau enam orang ngumpul di satu titik, namanya numpuk nggak?

🧛🏻‍♂ Gw: Nggak. Label lu selalu tampil. Yang lain rebutan tempat, dan yang lebih jauh dari lu ngalah, namanya hilang sampai ada ruang lagi.
