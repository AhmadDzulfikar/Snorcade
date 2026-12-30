# Ruang rahasia, dijelaskan sambil ngobrol

## Tahap 1: room muat lima orang

🧑🏻‍🚀 Syafiq: Kenapa nggak tinggal ganti angka 2 jadi 5?

🧛🏻‍♂ Gw: Karena di banyak tempat code-nya nggak bilang "2 orang", tapi bilang "aku dan dia". Balapan, Adu Kata, dan Photobooth semuanya mengira nomor pemain cuma 0 atau 1.

🧑🏻‍🚀 Syafiq: Terus game-nya dirombak semua?

🧛🏻‍♂ Gw: Nggak satu pun. Gw pisahkan dua hal: **nomor pemain di room** (0 sampai 4) dan **nomor kursi di mesin** (0 atau 1). Server yang menerjemahkan. Jadi kalau orang ketiga dan kelima main balapan, game-nya tetap melihat pemain 0 dan 1, seperti dulu.

🧑🏻‍🚀 Syafiq: Kalau pas lagi balapan gw keluar sebentar, kursinya direbut?

🧛🏻‍♂ Gw: Nggak. Kursi yang lagi dipakai main tetap punya lu sampai mainnya selesai. Di photobooth sama, sejak ada foto, supaya foto lu nggak terkirim ke orang lain yang duduk di kursi itu.

## Tahap 2: kode enam huruf

🧑🏻‍🚀 Syafiq: Enam huruf nggak gampang ditebak?

🧛🏻‍♂ Gw: Ada sekitar 887 juta kemungkinan, dan orang cuma boleh mencoba 10 kali per menit. Masalahnya, server room juga harus ikut membatasi, karena hitungan Cloudflare itu per lokasi dan nggak persis.

🧑🏻‍🚀 Syafiq: Ngecek kode kan harus nanya ke room-nya. Berarti room-nya kebuat dong?

🧛🏻‍♂ Gw: Objeknya bangun sebentar buat menjawab, tapi nggak ada pemain, nggak ada jadwal, dan nggak ada yang ditulis. Begitu selesai menjawab, dia hilang lagi. Ada tesnya.

## Tahap 3: barang yang dibawa

🧑🏻‍🚀 Syafiq: Kenapa bunga dan minuman satu sistem?

🧛🏻‍♂ Gw: Karena pertanyaannya sama: siapa memegang apa. Kalau dipisah, nanti ada orang yang bisa memegang mawar dan minuman di tangan yang sama.

🧑🏻‍🚀 Syafiq: Kalau gw tekan Simpan pas dia tekan Terima?

🧛🏻‍♂ Gw: Yang duluan sampai di server yang jadi. Gw tes semua urutan yang mungkin untuk empat tombol yang ditekan bersamaan, dan bunganya nggak pernah jadi dua.

## Tahap 4: pintu dan foto

🧑🏻‍🚀 Syafiq: Kalau nggak ada password, berarti orang bisa buka foto kita lewat link dong?

🧛🏻‍♂ Gw: Nggak. Ada dua lapis. Pertama, semua alamat `/rahasia/` harus lewat server dulu, dan server menjawab 404 kalau nggak ada tanda masuk. Kedua, nama file aslinya diacak setiap build, dan cuma server yang tahu.

🧑🏻‍🚀 Syafiq: Tanda masuknya dari mana kalau gw nggak ngetik apa-apa?

🧛🏻‍♂ Gw: Pas lu masuk Kubah Laut, server room mengirim tiket acak lewat koneksi yang sudah ada. App menukarnya otomatis dengan cookie. Tiketnya sekali pakai dan basi dalam satu menit. Cookie-nya nggak bisa dibaca JavaScript.

🧑🏻‍🚀 Syafiq: Fotonya diedit?

🧛🏻‍♂ Gw: Cuma dikecilkan ke 1400px dan metadatanya dibuang, termasuk lokasi. Nggak dipotong dan nggak diubah.

## Tahap 5: ruangan dan makan malam

🧑🏻‍🚀 Syafiq: Kenapa makanannya datang bareng?

🧛🏻‍♂ Gw: Server mencatat jam tudungnya dibuka, dan dua laptop membukanya di jam itu. Jadi walau internet lu lebih lambat, "ting"-nya tetap barengan.

🧑🏻‍🚀 Syafiq: Gw nyuapin tapi dia nggak mau?

🧛🏻‍♂ Gw: Sendoknya nunggu di depan mulutnya. Kalau dia menekan "Aaa...", baru masuk, dan yang berkurang isi piring lu.

## Tahap 6: kuartet dan dansa

🧑🏻‍🚀 Syafiq: Kepitingnya beneran main biola?

🧛🏻‍♂ Gw: Gerak penggeseknya dihitung dari not yang lagi bunyi. Satu not satu arah, nada tinggi membuat dia merem. Kalau lagunya lu matikan, dia berhenti.

🧑🏻‍🚀 Syafiq: Dansa jarak jauh kan delay. Gimana bisa barengan?

🧛🏻‍♂ Gw: Tiap laptop menilai langkahnya sendiri memakai jam audionya sendiri. Yang dikirim cuma "langkah ke-7 gw tepat". Server menunggu dua-duanya melapor, baru garisnya menyambung. Gw tes dengan delay 200 ms dan tetap dapat putaran.

## Tahap 7: ngobrol, botol, dan harapan

🧑🏻‍🚀 Syafiq: Pesan di botol disimpan di mana?

🧛🏻‍♂ Gw: Nggak di mana-mana. Server cuma meneruskan. Kalau dia lagi putus, botolnya balik ke lu. Yang mau menyimpan ya penerimanya, sebagai gambar.

🧑🏻‍🚀 Syafiq: Kalau dia iseng nulis kode HTML?

🧛🏻‍♂ Gw: Muncul sebagai huruf biasa. Ada tesnya untuk botol, harapan, dan nama.
