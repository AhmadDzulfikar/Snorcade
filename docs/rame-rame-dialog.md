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
