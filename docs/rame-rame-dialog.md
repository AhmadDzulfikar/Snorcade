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

## Tahap 3: balapan sampai 6 orang

🧑🏻‍🚀 Syafiq: Garasinya muat enam kart?

🧛🏻‍♂ Gw: Muat, tapi nggak rata. Kart lu besar di depan, yang lain berjajar kecil di belakang. Semuanya digambar satu "tukang gambar" ke satu kanvas, dan yang di belakang cuma digambar ulang kalau orangnya ganti sesuatu. Berdua tetap dua podium besar kayak dulu.

🧑🏻‍🚀 Syafiq: Yang milih map siapa? Bisa ribut.

🧛🏻‍♂ Gw: Orang pertama yang masuk. Yang lain klik gambar map buat ngusulin, terus muncul usulnya di map itu. Yang milih tetap satu orang.

🧑🏻‍🚀 Syafiq: Kalau ada yang ketiduran nggak mencet Siap?

🧛🏻‍♂ Gw: Begitu dua orang siap, jalan hitungan 20 detik. Habis itu berangkat. Yang belum siap ditinggal di garasi, kursinya dipinjam bot, dan dia ikut di balapan berikutnya.

🧑🏻‍🚀 Syafiq: Bot-nya siapa yang ngitung? Kan server nggak ngitung.

🧛🏻‍♂ Gw: Satu laptop jadi **host**, dia yang nyetirin semua bot. Kalau bertiga ke atas, server memperhatikan dulu siapa yang kabarnya paling teratur sebelum lampu hijau, itu yang dipilih. Kalau dia putus, server langsung nunjuk yang paling teratur berikutnya. Enam pemain berarti nggak ada bot, jadi nggak perlu host.

🧑🏻‍🚀 Syafiq: Dua orang putus bareng?

🧛🏻‍♂ Gw: Kart dua-duanya jalan sendiri 20 detik, terus dipegang lagi sama orangnya begitu balik. Ini dites dengan pemain tiruan yang memakai aturan jaringan yang sama, belum dengan laptop beneran.

🧑🏻‍🚀 Syafiq: Kotak item diambil dua orang barengan dapetnya siapa?

🧛🏻‍♂ Gw: Yang kabarnya duluan sampai di server. Yang satunya nggak dapat apa-apa, kotaknya kelihatan pecah di semua layar.

🧑🏻‍🚀 Syafiq: Kuotanya aman?

🧛🏻‍♂ Gw: Yang dihitung cuma pesan masuk, jadi enam orang tiga kali lipat berdua. Makanya kart yang diam cuma ngabarin tiap 0,6 detik, dan di garasi nggak ngirim posisi sama sekali.

## Tahap 4: photobooth sampai 4 laptop

🧑🏻‍🚀 Syafiq: Kenapa cuma empat, room-nya kan enam?

🧛🏻‍♂ Gw: Videonya langsung antarlaptop. Berdua itu satu kabel. Berempat jadi enam kabel, dan tiap laptop ngirim video tiga kali. Lebih dari itu, WiFi rumah mulai megap-megap.

🧑🏻‍🚀 Syafiq: Satu kabel putus, bubar semua?

🧛🏻‍♂ Gw: Nggak. Dihitung per pasang. Dicoba dua kali, dan kalau tetap diblokir WiFi, cuma pasangan itu yang ganti ke gambar bergerak 4 kali per detik lewat server. Kalau itu juga gagal, yang tampil siluet karakternya. Fotonya tetap jadi, karena foto aslinya dikirim terpisah.

🧑🏻‍🚀 Syafiq: Kalau tadi gagal gara-gara laptop lagi sibuk doang?

🧛🏻‍♂ Gw: Kejadian beneran waktu dites. Jadi sambil pakai gambar cadangan, dia diam-diam nyoba lagi tiap 15 detik. Begitu nyambung, balik ke video.

🧑🏻‍🚀 Syafiq: Wajahnya nggak ketutupan orang lain?

🧛🏻‍♂ Gw: Ini gw hitung, bukan kira-kira. Tesnya memeriksa kotak kepala tiap orang di semua frame, tiga dan empat orang. Kalau frame-nya sempit, semuanya dikecilin bareng, jadi nggak ada yang kepalanya raksasa sendiri.

🧑🏻‍🚀 Syafiq: Kok foto rame lebih kecil dari foto berdua?

🧛🏻‍♂ Gw: Tiap orang di foto grup memang tercetak lebih kecil. Ngirim lebih besar dari yang tercetak cuma bikin nunggu. Yang dikirim maksimal 1.400 piksel.

🧑🏻‍🚀 Syafiq: Orang kelima gimana?

🧛🏻‍♂ Gw: Dia dibilangin booth-nya penuh dan tetap bebas main di lobby. Di layar hasil ada tombol **Gantian**, buat ngasih kursi lu ke yang nunggu. Kalau lu belum download, diingetin dulu.

## Tahap 5: hompimpa

🧑🏻‍🚀 Syafiq: Aturannya sama kayak waktu kecil?

🧛🏻‍♂ Gw: Persis. Telapak atau punggung, kelompok paling sedikit yang lolos. Beda sendiri langsung menang. Sisa dua orang lanjut suit.

🧑🏻‍🚀 Syafiq: Terus yang kalah dapat apa?

🧛🏻‍♂ Gw: Rebutan latar. Yang menang dapat frame-nya, peringkat kedua dapat latarnya. Kalau yang menang langsung dari hompimpa, sisanya hompimpa sekali lagi buat latar.

🧑🏻‍🚀 Syafiq: Bisa ngintip nggak? Buka console terus lihat pilihan orang.

🧛🏻‍♂ Gw: Nggak bisa. Sebelum semua milih, server cuma ngabarin "si A sudah milih", bukan milih apa. Isinya memang belum dikirim ke laptop siapa pun. Tesnya membaca semua pesan yang sampai dan mencari bocorannya.

🧑🏻‍🚀 Syafiq: Kalau seri terus?

🧛🏻‍♂ Gw: Lima putaran, habis itu kuda nil kesal: "Lama ah, aku yang pilih!" Gw simulasikan 10.000 kali buat tiga dan empat orang, selalu ada satu pemenang dan peluangnya rata.

## Tahap 6: Kubah Laut untuk semua orang

🧑🏻‍🚀 Syafiq: Berarti dinner gua ditonton orang?

🧛🏻‍♂ Gw: Ditonton iya, diganggu nggak. Kursinya tetap dua. Yang mendekat dibisikin pelayan "Mejanya lagi dipakai, dansa dulu yuk". Kamera cuma mendekat di layar kalian berdua, dan Kartu Ngobrol cuma dikirim ke kalian. Laptop yang lain memang nggak pernah nerima isinya.

🧑🏻‍🚀 Syafiq: Terus "Sst, lagi pada dinner" ke mana?

🧛🏻‍♂ Gw: Dihapus, bareng gaya Guri yang nutup pintu dan suaranya. Sekarang dia selalu bukain pintu.

🧑🏻‍🚀 Syafiq: Dansa barengan nggak tabrakan?

🧛🏻‍♂ Gw: Tiap pasangan dapat tempat sendiri di lantai mutiara, dengan jejak kaki dan hitungan sendiri. Lantainya gw besarin sedikit waktu ramai, tapi nggak nyentuh karpet meja.

🧑🏻‍🚀 Syafiq: Musiknya?

🧛🏻‍♂ Gw: Satu buat semua, karena dansanya ngikutin ketukan. Pasangan kedua masuk di tengah waltz yang sama, nggak ngulang dari awal. Selama ada yang dansa, papan lagu cuma bisa ngantriin lagu berikutnya.

🧑🏻‍🚀 Syafiq: Yang jomblo?

🧛🏻‍♂ Gw: Joget sendiri, tanpa panah, nggak dinilai siapa-siapa.

🧑🏻‍🚀 Syafiq: Kalau room-nya nanti jadi delapan?

🧛🏻‍♂ Gw: Kubah Laut ikut sendiri. Di kodenya memang nggak ada angka batas buat ruangan ini, dan ada tes yang menjaganya.

## Tahap 7: diukur, bukan dikira-kira

🧑🏻‍🚀 Syafiq: Main 30 menit berenam, laptopnya jebol nggak?

🧛🏻‍♂ Gw: Nggak. 15 balapan, 5 kali ke Kubah Laut, nggak ada galat. Memori room di server diam di 3 MB dari awal sampai akhir. Di browser naik dari 16,7 ke 19,1 MB, dan makin lama makin pelan.

🧑🏻‍🚀 Syafiq: Naik itu berarti bocor dong?

🧛🏻‍♂ Gw: Gw curiga juga, jadi isinya gw bongkar. Yang nambah ternyata kode game yang diterjemahkan browser jadi bahasa mesin, biar jalannya makin cepat. Barang game-nya sendiri, kart, tombol, suara, balik ke jumlah semula tiap balapan selesai. Bocor itu kalau sampah game-nya numpuk. Ini nggak.

🧑🏻‍🚀 Syafiq: Terus kemarin kok server naik terus?

🧛🏻‍♂ Gw: Salah alat ukur. Yang gw timbang waktu itu satu rumah, termasuk alat perekam bawaan server lokal yang di Cloudflare nggak ada. Sekarang yang ditimbang cuma kamarnya.

🧑🏻‍🚀 Syafiq: Ada yang rusak pas dites?

🧛🏻‍♂ Gw: Bot-nya. Lu keluar dari Kubah Laut, kelima bot betah di dalam, jadi garasinya sepi selamanya. Itu cuma bot tes, bukan game-nya, tapi udah gw betulin. Sama panduan nambah mesin, langkah pertamanya nunjuk file yang salah gara-gara gw pindahin.

🧑🏻‍🚀 Syafiq: Itu doang?

🧛🏻‍♂ Gw: Ada satu lagi, dan ini di game-nya. Tes empat laptop sekali lolos, terus gw ulang empat kali, eh dua kali gagal. Waktu AI kameranya memanas, halamannya beku belasan detik. Server ngira dia putus, terus tiga orang lainnya langsung berangkat tanpa dia.

🧑🏻‍🚀 Syafiq: Itu kan gara-gara lu jalanin empat AI di satu laptop.

🧛🏻‍♂ Gw: Yang bikin sering kejadian iya. Tapi WiFi lu tersendat dua detik pas lagi nyiapin kamera, hasilnya sama: lu ditinggal. Sekarang yang putus sebentar tetap dihitung ada. Yang masih ngunduh juga ditunggu, paling lama 3 menit. Yang beneran diam tetap ditinggal setelah 90 detik.

🧑🏻‍🚀 Syafiq: Kuotanya beneran cukup?

🧛🏻‍♂ Gw: Gw hitung pesan yang beneran dikirim browser. Balapan berenam tanpa berhenti 16.300 permintaan sejam, jadi 6 jam sehari. Berdua sekitar 18 jam. Kalau habis, layarnya bilang balik lagi jam 7 pagi, terus nyambung sendiri.

🧑🏻‍🚀 Syafiq: Jadi udah pasti jalan kalau gua ajak anak-anak?

🧛🏻‍♂ Gw: Belum pasti. Semua ini beberapa browser di satu laptop. Enam laptop beneran, WiFi beneran, kamera beneran, belum pernah dicoba. Daftar 15 menitnya ada di `docs/cek-perangkat.md`.
