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
