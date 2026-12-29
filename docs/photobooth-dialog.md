# Dialog photobooth

Penjelasan singkat tiap tahap, buat dibaca pagi-pagi.

## Tahap 1: satu laptop, cek kamera, potong latar, studio

🧑🏻‍🚀 Syafiq: Kok bisa rambutnya kepotong rapi? AI-nya kan cuma ngasih gambar 256 x 256?

🧛🏻‍♂ Gw: Betul, jawaban AI-nya kecil dan buram. Jadi AI cuma dipakai buat bilang "kira-kira orangnya di sini". Setelah itu ada **guided filter**: tepi yang buram tadi ditarik sampai menempel ke tepi warna di foto aslinya. Rambut warnanya beda dengan tembok, jadi helainya ikut ketahuan.

🧑🏻‍🚀 Syafiq: Terus kenapa di website lain suka ada sisa warna tembok di pinggir rambut?

🧛🏻‍♂ Gw: Karena piksel di pinggir rambut itu campuran, misalnya 40% rambut dan 60% tembok. Kalau cuma dibuat tembus pandang, warna temboknya masih ikut. Di sini warna temboknya dihitung lalu dikurangi, jadi yang tersisa murni warna rambut.

🧑🏻‍🚀 Syafiq: Preview dan foto pakai cara yang sama?

🧛🏻‍♂ Gw: Mirip, beda ketelitian. Preview harus cepat, sekitar 40 milidetik per frame. Pas jepret, frame resolusi penuhnya dihitung ulang, dan daerah kepala dihitung sekali lagi dari dekat. Itu makan waktu sekitar setengah detik, jadi dikerjakan di **worker**, semacam dapur belakang, supaya tombolnya tidak macet.

🧑🏻‍🚀 Syafiq: Kalau aku geser badan ke atas, kok bagian bawahnya tidak kelihatan kepotong lurus?

🧛🏻‍♂ Gw: Potongan lurus dari tepi kamera diganti ujung melengkung yang memudar. Ada juga magnet kecil dan tombol "Tempel ke bawah".

## Tahap 2: frame, latar, jepret, cetak, PNG

🧑🏻‍🚀 Syafiq: Gimana caranya hasil PNG sama persis dengan yang kulihat di preview?

🧛🏻‍♂ Gw: Pelukisnya cuma satu. Posisi disimpan dalam satuan "tinggi area cetak = 1", bukan piksel. Preview melukis di kanvas kecil, cetakan melukis di kanvas 1000 piksel, tapi angkanya sama. Di tes, bedanya kurang dari 1 dari 255.

🧑🏻‍🚀 Syafiq: Kalau mau nambah frame baru?

🧛🏻‍♂ Gw: Bikin satu file di `client/foto/data/frame/`. Isinya ukuran, posisi foto, posisi teks, dan gambar SVG di bawah dan di atas foto. Begitu filenya ada, dia langsung muncul di rak.

🧑🏻‍🚀 Syafiq: Kenapa muka tidak jadi gelap di latar malam?

🧛🏻‍♂ Gw: Warna latar dinormalkan dulu, jadi cuma mewarnai, tidak menggelapkan. Terus ada penjaga muka: di sekitar muka pengaruhnya dikecilkan, dan terangnya tidak boleh turun dari aslinya. Ini dites di semua latar, untuk lima warna kulit, dengan kekuatan 100%.

🧑🏻‍🚀 Syafiq: Kalau ganti frame setelah foto, kok tidak perlu foto ulang?

🧛🏻‍♂ Gw: Yang disimpan bukan foto jadi, tapi potongan orangnya. Latar dan frame baru dipasang belakangan.

## Tahap 3: dua laptop

🧑🏻‍🚀 Syafiq: Videonya lewat server kita?

🧛🏻‍♂ Gw: Tidak. Server cuma jadi mak comblang: laptop A titip "alamatku ini", laptop B balas "alamatku ini", lalu videonya jalan langsung antar laptop. Itu namanya **WebRTC**. Server tidak pernah melihat videonya.

🧑🏻‍🚀 Syafiq: Kok bisa kami kelihatan di satu tempat?

🧛🏻‍♂ Gw: Tiap laptop memotong orangnya sendiri, lalu mengirim video yang isinya dua lapis: gambar orang di atas, dan bentuk potongannya di bawah. Laptop satunya tinggal menumpuk dua potongan di latar yang sama. Kamar kalian ditutup abu-abu sebelum dikirim.

🧑🏻‍🚀 Syafiq: Foto akhirnya pecah dong, kan videonya dikompres?

🧛🏻‍♂ Gw: Foto tidak diambil dari video. Pas jepret, tiap laptop memotret dirinya sendiri dalam resolusi penuh, lalu potongannya dikirim terpisah dalam bagian-bagian kecil. Yang hilang di jalan diminta lagi. Dua laptop menyusun dari bahan yang sama, jadi PNG-nya sama sampai ke byte terakhir.

🧑🏻‍🚀 Syafiq: Suitnya bisa diintip lewat DevTools?

🧛🏻‍♂ Gw: Tidak bisa. Sebelum dua-duanya memilih, server cuma bilang "dia sudah memilih", tanpa isinya. Ada tes yang membandingkan pesan ke pasangan untuk batu, gunting, dan kertas: ketiganya identik.

🧑🏻‍🚀 Syafiq: Kalau jaringannya memblokir video langsung?

🧛🏻‍♂ Gw: Dicoba tiga kali, lalu pindah ke "Tanpa video": pasanganmu tampil sebagai gambar yang berganti tiap detik, countdown tetap bareng, dan fotonya dititipkan lewat server per potong. Server hanya meneruskan, tidak menyimpan.

## Tahap 4: efek

🧑🏻‍🚀 Syafiq: Laptop tahu dari mana aku lagi nunjuk, bukan lagi bikin pistol?

🧛🏻‍♂ Gw: AI memberi 21 titik di tangan. Dari situ dihitung: jari mana yang lurus, mana yang dilipat, dan seberapa jauh ujung telunjuk dari ujung jari tengah. Satu jari lurus berarti petir. Dua jari rapat dengan jempol terbuka berarti pistol. Dua jari renggang berarti konfeti. Yang nanggung di tengah-tengah sengaja tidak dianggap apa-apa.

🧑🏻‍🚀 Syafiq: Terus kenapa harus ditahan 0,3 detik?

🧛🏻‍♂ Gw: Supaya tangan yang cuma lewat tidak memicu. Sebaliknya, kalau satu bacaan meleset sekejap, efeknya tidak langsung mati.

🧑🏻‍🚀 Syafiq: Petirnya beda terus bentuknya, tapi di dua laptop kok sama?

🧛🏻‍♂ Gw: Bentuknya diacak dari satu angka, namanya **seed**, ditambah jam server. Angka dan jamnya sama, jadi hasil acaknya juga sama. Yang dikirim cuma "petir, dari titik ini, ke arah ini", bukan gambarnya.

🧑🏻‍🚀 Syafiq: Pas dijepret petirnya ikut?

🧛🏻‍♂ Gw: Ikut. Daftar efek dan jamnya disimpan bareng foto, lalu dilukis ulang di ukuran cetak. Jadi garisnya tetap tajam, bukan hasil memperbesar layar.

## Tahap 5: sisa frame dan latar

🧑🏻‍🚀 Syafiq: 16 frame, kok tidak terasa cuma ganti warna?

🧛🏻‍♂ Gw: Karena yang dibedakan siluetnya dulu. Tiket punya tepi bergerigi, roll film berlubang sungguhan, lidah ujungnya membulat, amplop punya tutup, album ada piringan hitamnya. PNG-nya tembus pandang di luar bentuk itu.

🧑🏻‍🚀 Syafiq: Latar gambarnya ringan?

🧛🏻‍♂ Gw: Ringan. Itu bukan file gambar, tapi resep: "gambar bukit di sini, warna ini". Browser yang melukis di 2560 piksel. Tiap latar terdiri dari tiga lapis, dan lapis depannya lewat di depan badan kalian, jadi kelihatan ada di dalam tempatnya.

🧑🏻‍🚀 Syafiq: Foto aslinya boleh dipakai?

🧛🏻‍♂ Gw: Boleh, lisensinya CC0, artinya dilepas bebas oleh pemotretnya. Sumbernya aku catat satu-satu di `CREDITS.md`. Beberapa foto bagus aku buang karena ada orang lewat.

## Tahap 6: efek tambahan, aksesori, dinding foto, suara

🧑🏻‍🚀 Syafiq: Kalau kami tukar tempat duduk di satu laptop, kok helmnya tidak ketukar?

🧛🏻‍♂ Gw: Tiap orang punya "ciri": posisi terakhir, warna baju, dan warna rambut atau kerudungnya. Waktu kalian lewat bersilangan dan salah satu tertutup, posisinya tidak bisa dipercaya, jadi warnanya yang menentukan.

🧑🏻‍🚀 Syafiq: Foto di dinding lobby itu disimpan di mana?

🧛🏻‍♂ Gw: Di memori tab browser masing-masing. Server cuma tahu "dua-duanya setuju" dan "yang ini diturunkan". Begitu tabnya ditutup, fotonya hilang dari dinding. Makanya tetap di-download, ya.

🧑🏻‍🚀 Syafiq: Bunyi kuda nil ngunyah itu rekaman?

🧛🏻‍♂ Gw: Bukan, itu dengungan dan desis yang dibentuk dari rumus, sama seperti suara balapan. Aku tidak bisa mendengar, jadi enak atau tidaknya kamu yang menilai.
