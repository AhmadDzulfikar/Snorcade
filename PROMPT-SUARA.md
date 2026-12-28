# PROMPT: Suara, notifikasi, dan emote

Balapannya sudah sangat bagus. Tugas ini membuat arena terasa **hidup**: suara, notifikasi yang jelas, celetukan NPC, suara dan gerakan karakter, serta emote.

File ini menggantikan semua bagian suara di `PROMPT-BALAPAN.md` dan `PROMPT-PULAU-TEMPURUNG.md`. Cara kerja lama tetap berlaku: dialog Syafiq dan Gw sebelum tiap tahap, commit terpisah, update `PROGRESS.md`, tanpa em-dash. **Jangan mengubah physics, kecepatan, atau keseimbangan item.** Photobooth jangan disentuh.

Sebelum mulai, baca code yang ada dan buat daftar: suara, notifikasi, item, jurus, makhluk, dan tombol keyboard yang **sudah ada**. Kalau nama atau isinya berbeda dari file ini, ikuti yang ada di game.

---

## 1. Prinsip utama

1. **Maksimal 2 sampai 3 suara menonjol dalam satu waktu.** Sisanya mengecil atau tidak dimainkan
2. Setiap suara penting harus bisa ditebak artinya **tanpa melihat layar**
3. Suara milik pemain lebih jelas daripada suara lawan. Suara dekat lebih jelas daripada yang jauh
4. Suara yang sering muncul harus pendek, lembut, dan bervariasi. Suara langka boleh megah
5. Semua informasi dari suara juga ada secara visual, supaya game tetap bisa dimainkan tanpa suara
6. Gaya suara mengikuti gambarnya: kenyal, hangat, dan lucu. Bukan realistis penuh, bukan 8-bit

---

## 2. Mixer

### 2.1 Jalur suara

```
Master (limiter)
├── Musik
├── Mesin      (kart sendiri, kart lain, angin, ban)
├── Efek       (item, tabrakan, loncat, boost)
├── Karakter   (NPC, pemain, emote)
├── Suasana    (ombak, ayam, penonton, goa)
└── Info       (countdown, gacha, notifikasi, peringatan, UI)
```

### 2.2 Prioritas

| Tingkat | Isi | Aturan |
|---|---|---|
| 1 | Countdown, finish, peringatan dikejar | Selalu terdengar |
| 2 | Kita kena serangan, kita mengenai orang, item didapat | Selalu terdengar, jalur lain mengecil |
| 3 | Boost, loncat, mendarat, item milik sendiri | Boleh memotong suara tingkat 4 dan 5 |
| 4 | Celetukan NPC, emote, item milik lawan yang dekat | Ditunda sebentar, lalu dibatalkan kalau masih ramai |
| 5 | Ayam, penonton, kart lawan, benturan kecil | Pertama yang dibuang |

### 2.3 Aturan anti berisik

- Suara bersamaan: maksimal 24 di laptop dan 14 di HP
- Suara yang sama tidak boleh dimainkan ulang dalam 80 ms. Kalau beruntun, gabungkan
- Setiap suara yang sering muncul punya 3 sampai 5 variasi, ditambah perubahan nada acak sekitar 4%. Jangan memutar variasi yang sama dua kali berturut-turut
- **Ducking:** saat suara tingkat 1 atau 2 muncul, Musik turun 6 dB dan Mesin turun 4 dB. Turun dalam 40 ms, lalu kembali dalam 300 ms
- Saat celetukan NPC, Musik turun 4 dB
- Mesin lawan hanya dari **2 kart terdekat**
- Tidak boleh ada suara pecah. Pasang limiter di Master
- Semua angka ada di satu file, `audio/mix.ts`

---

## 3. Sumber suara

Pakai kombinasi berikut:

| Jenis | Cara membuat |
|---|---|
| Mesin, nitro, angin, ban, gacha, UI | Sintesis WebAudio, atau loop CC0 yang nadanya diubah sesuai kecepatan |
| Ayam, ombak, burung, benturan, kayu, air, sorakan | Rekaman CC0. Kenney, atau Freesound dengan filter **CC0 saja** |
| Kalimat NPC dan pemain | Dibuat sekali di laptop saya dengan **Kokoro TTS** (lisensi Apache 2.0), lalu disimpan sebagai file |
| Tawa, teriakan, kaget, menguap | Rekaman CC0 atau suara mulut sintetis. **Jangan** menyuruh TTS membaca "HAHAHA", karena hasilnya kaku |

Aturan:

- Catat nama, link, dan lisensi setiap file di `CREDITS.md`. Kalau lisensinya tidak jelas, jangan dipakai
- Jangan mengambil suara dari game, film, atau YouTube. Jangan meniru suara tokoh terkenal atau orang asli
- Jangan membuat suara lewat `speechSynthesis` browser, karena hasilnya berbeda di setiap perangkat
- Rapikan semua file: potong jeda kosong di awal, beri fade di akhir, dan samakan kerasnya
- Buat script `npm run audio:build` yang memproses dari `audio-source/` ke `public/audio/`
- Format yang jalan di Chrome dan Safari iPhone. Total suara balapan di bawah 4 MB, dan tidak dimuat di lobby
- Kalau tidak bisa mengunduh atau menjalankan TTS, beri saya perintah atau link yang tepat, lalu lanjut memakai suara sementara. Tandai yang masih sementara di `PROGRESS.md`

---

## 4. Suara balapan

### 4.1 Mulai

| Momen | Suara |
|---|---|
| Kamera memperlihatkan arena | Musik pembuka singkat, ombak, penonton ramai |
| Kart berbaris | Semua mesin menyala bergantian, lalu menggeram pelan |
| 3, 2, 1 | Tiga nada yang sama. Setiap hitungan disertai lampu dan getaran mesin |
| **GO!** | Nada lebih tinggi dan panjang, klakson kura-kura, sorakan, lalu mesin meraung |
| Start sempurna | Ban menggigit, lalu "whoosh" |
| Gas terlalu cepat | Mesin terbatuk dan ban berdecit |

### 4.2 Mesin: "ngenggggg"

- Nada mengikuti kecepatan dan gas, dengan **perpindahan gigi**: naik, turun sebentar, lalu naik lagi. Jangan hanya satu dengungan yang makin tinggi
- Dua lapis: suara rendah yang bulat, dan suara tinggi yang muncul saat kencang
- Saat gas dilepas: nada turun dan ada letupan kecil dari knalpot
- Tiga kart punya karakter berbeda: Buggy berat, Bemo cempreng, Bak Mandi "blup blup"
- Volume mesin sendiri dibuat tidak melelahkan setelah 3 menit. Kurangi frekuensi tajam di sekitar 2 sampai 5 kHz
- Kart lain terdengar datang dan lewat, dengan perubahan nada saat menyalip
- Di goa ada gema. Di udara, suara mesin menjadi ringan dan ban hilang

### 4.3 Nitro dan boost: menggelegar

Susun berlapis supaya terasa besar tanpa sekadar keras:

1. 0 ms: "tss" pendek dan dentuman rendah
2. 60 ms: semburan api yang meraung, dan nada mesin melonjak
3. Selama aktif: angin kencang dan getaran rendah
4. Akhir: "pshhh" dan nada turun

Musik mengecil sesaat di awal supaya dentumannya terasa. Daun boost memakai versi kecil, Es Teh Jumbo versi sedang, dan Sambal Level 10 versi paling besar.

### 4.4 Drift, loncat, dan mendarat

| Momen | Suara |
|---|---|
| Drift | Ban berdecit lembut. Setiap naik tingkat ada "ting" yang nadanya lebih tinggi |
| Lepas dari ramp | "Whoop", lalu suara sekitar menipis |
| Melayang | Angin, dan kain atau bendera berkibar |
| Gaya di udara | Putaran cepat "fwip fwip" dan teriakan senang karakter |
| Mendarat biasa | Bunyi empuk dan suspensi |
| **Mendarat mantap** | Bunyi empuk, tiga nada naik yang cerah, lalu semburan boost |
| Mantap beruntun | Nadanya naik setiap kali berhasil |
| Mendarat miring | Bunyi goyang dan "eh eh eh" dari karakter |
| Tercebur | Cebur besar, gelembung, lalu burung camar |

Sesuaikan bunyi mendarat dengan medannya: pasir, kayu, tanah, atau air.

### 4.5 Gacha item

1. **Mengambil kotak:** "pop" kotak bekal terbuka
2. **Masih mengacak:** kocokan berirama, seperti kotak kecil yang diguncang. Mulai cepat, lalu melambat, dan tiap gambar berganti berbunyi "tik"
3. **Sudah pasti:** satu bunyi sederhana dan tegas, "ting!"
   - Item ngebut: nada naik
   - Item bertahan: nada bulat dan hangat
   - Item menyerang atau jebakan: nada pendek dan nakal
4. **Item langka** mendapat kilauan tambahan
5. Menekan tombol saat slot kosong: "tuk" pelan, tanpa pesan

Bunyi gacha hanya terdengar untuk pemain itu sendiri.

### 4.6 Item

Setiap item punya bunyi yang dikenali saat **keluar** dan saat **kena**:

| Item | Keluar | Selama aktif | Kena atau selesai |
|---|---|---|---|
| Es Teh Jumbo | sedotan "sruput" dan es berdenting | nitro sedang | "aaah" segar |
| Sambal Level 10 | wajan mendesis, lalu ledakan api | api meraung, karakter "huh hah huh hah" | desis padam |
| Tudung Saji | "klang" dan dengung pelindung | dengung sangat pelan | menangkis: "TANG!" nyaring |
| Klepon Gelinding | "bloop" | menggelinding kenyal, "boing" saat memantul | "splat" manis |
| Cilok Ngejar | "swoosh" dan peluit kecil | bunyi peringatan makin cepat bagi yang dikejar | "plok!" |
| Tumpahan Boba | "blub blub" bola berjatuhan | | tergelincir "wiiiu" |
| Kerupuk Raksasa | "gedebuk" kerupuk berdiri | | "KRIUK!" yang memuaskan |
| Awan Hujan | guntur kecil | rintik di atas korban | matahari muncul, "ding" |
| Tarik Layangan | benang ditarik "zrrrt" | regangan yang makin tinggi | "twang!" |

### 4.7 Jurus

Jurus lebih megah daripada item. Mulai dengan satu nada khas yang sama untuk semua jurus, supaya pemain langsung tahu ada jurus keluar. Setelah itu:

| Jurus | Suara |
|---|---|
| Klakson Telolet | Melodi klakson bus buatan sendiri, dengan gelombang dorongan |
| Mode Bajaj | Mesin berubah menjadi "tek tek tek tek" |
| Bekal Ibu | Rantang dibuka, bunyi hangat, lalu dua "ting" |
| Karpet Terbang | Angin berkilau dan lonceng lembut |
| Zoomies (Oyen) | Cakar menggaruk cepat dan "mrrrAAAOW" |
| Barisan anak bebek (Bebi) | "kwek kwek kwek" kecil berbaris |
| Seruduk (Joni) | Kaki menghentak, mendengus, lalu "DUAK" |
| Tidur sebentar (Tapi) | Dengkur, jam weker, lalu nitro |
| Tempel tembok (Cici) | "plek plek plek" lengket |

### 4.8 Lingkungan

| Sumber | Aturan |
|---|---|
| **Kumpulan ayam** | Berkokok dan berkotek pelan saat pemain dalam jarak 35 m **dan** ayamnya terlihat di layar. Saat didekati: "petok petok!" panik dan kepakan sayap. Paling banyak 3 suara ayam sekaligus |
| **Monster atau makhluk besar** | Saat jarak 40 m: napas berat dan geraman rendah. Saat jarak 15 m: geraman lebih jelas, layar bergetar sangat tipis, dan musik mengecil. Lucu dan menegangkan, bukan horor |
| Kura-kura raksasa | Dengkuran jauh di lap 1, mengigau di lap 2, dan bangun dengan suara besar di lap 3 |
| Pantai, hutan, goa, kampung | Suasana masing-masing, dengan perpindahan halus selama 1 detik |
| Geiser dan kelapa jatuh | Bunyi peringatan sebelum terjadi |
| Penonton | Lebih ramai saat pemain lewat, menyalip, atau berada di lap terakhir |

Semua suara lingkungan punya posisi di arena, jadi terdengar dari kiri, kanan, dekat, atau jauh.

### 4.9 Posisi dan lap

| Momen | Suara |
|---|---|
| Menyalip | "swish" dan nada naik kecil |
| Disalip | nada turun kecil |
| Naik ke posisi 1 | tiga nada bangga |
| Lap baru | lonceng |
| Lap tercepat | lonceng dengan kilauan |
| **Lap terakhir** | fanfare pendek, lalu musik lebih cepat dan ditambah lapisan drum |
| Hampir menabrak | "whoosh" sangat dekat |
| Salah arah | dua nada rendah, diulang tiap 2 detik |

### 4.10 Finish

1. Melewati garis: gerak lambat 0,5 detik, mesin menjauh, jepretan kamera, dan sorakan
2. Musik hasil berbeda:
   - **Posisi 1:** fanfare lengkap, kembang api, dan penonton heboh
   - **Posisi 2 dan 3:** fanfare ceria yang lebih pendek
   - **Posisi 4 sampai 6:** lagu santai yang lucu, tidak mengejek
3. Tabel hasil: setiap baris masuk dengan "tik" yang nadanya naik. Penghargaan masuk dengan "ding"
4. Karakter pemain dan pemenang bereaksi

---

## 5. Notifikasi

Buat satu sistem notifikasi. Yang dibedakan bukan hanya warna, tapi juga ikon, posisi, dan bunyi.

| Jenis | Contoh teks | Tampilan | Bunyi |
|---|---|---|---|
| **Kita mengenai orang** | "Kena! Oyen keok sama Klepon" | Kuning `#F6B73C`, teks `#16303D`, ikon target. Masuk dari kanan dengan efek membesar | Puas dan naik: "ting-TING!" |
| **Kita kena** | "Aduh! Kena Klepon dari Oyen" | **Merah `#C93A24`**, teks putih, ikon ledakan. Berguncang, dan tepi layar merah sebentar | Berat dan turun: "dum-wub" |
| **Berhasil menangkis** | "Ditangkis! Cilok dari Joni mental" | Hijau `#8FD3B6`, teks `#16303D`, ikon tudung saji | "TANG!" |
| **Sedang dikejar** | "Awas, Cilok di belakang!" | Merah berkedip pelan di bawah layar, dengan arah datangnya | Bunyi yang makin cepat |
| **Mendarat mantap** | "Mantap!", lalu "Mantap x2!" | Kuning, dekat kart | Tiga nada naik |
| **Info** | "Lap terakhir!" | Krem, di tengah atas | Sesuai bagian 4.9 |

Aturan:

- Kalau notifikasi "kita kena" atau "kita mengenai" belum ada, tambahkan
- Selalu sebut **siapa** dan **pakai apa**
- Tampil 1,6 detik. Paling banyak 2 sekaligus. Yang lebih penting menggantikan yang kurang penting
- Beberapa korban sekaligus digabung: "Kena 3 orang!"
- Serangan antar bot tidak perlu notifikasi
- Jangan menutupi jalan di depan kart, minimap, atau tombol HP
- Dengan `prefers-reduced-motion`: tanpa guncangan dan tanpa kedipan

---

## 6. Celetukan NPC

### 6.1 Sifat

| Bot | Sifat | Suara |
|---|---|---|
| Oyen | sombong dan kasar, tapi lucu | serak, cepat, nada tinggi |
| Bebi | baik dan menyemangati | lembut dan ceria |
| Kambing Joni | galak dan irit bicara | berat dan lambat |
| Tapi | selalu mengantuk | pelan dan melantur |
| Cici | licik dan sarkas | cepat dan licin |

Kalimatnya dalam **bahasa Inggris**. Di atas kart muncul balon teks bahasa Inggris, dengan terjemahan Indonesia kecil di bawahnya. Terjemahan bisa dimatikan di pengaturan.

### 6.2 Kalimat

**Oyen**
- Start: "Try not to blink!"
- Menyalip kita: (tertawa) "Is that all you've got?" / "Eat my dust, slowpoke!"
- Kita salip: "Hey! That was my spot!" / "Lucky. Pure luck."
- Mengenai kita: "Bullseye! Cry about it!" / "Oops. Not sorry!"
- Kita kenai: "You'll pay for that!" / "My beautiful fur!"
- Menang: "Too easy. Next!" Kalah: "The sun was in my eyes!"

**Bebi**
- Start: "Good luck, everyone!"
- Menyalip kita: "Excuse me, coming through!" / "You're doing great, keep going!"
- Kita salip: "Wow, nice move!" / "Go, go, go!"
- Mengenai kita: "Oh no, I'm so sorry!" / "Are you okay back there?"
- Kita kenai: "Ouch! Good shot, though!" / "Hey, that tickles!"
- Menang: "We all did so well!" Kalah: "That was fun! Again?"

**Kambing Joni**
- Start: "Don't even try."
- Menyalip kita: "Move it!" / "Out of my way, kid."
- Kita salip: "Nobody passes me." / "Enjoy it while it lasts."
- Mengenai kita: "That's how it's done." / "Stay down."
- Kita kenai: "Big mistake." / "You call that a hit?"
- Menang: "Told you so." Kalah: "Rematch. Now."

**Tapi**
- Start: "Is it morning already?"
- Menyalip kita: "Oh, did I just pass you?" / "Don't mind me. Just sleepwalking."
- Kita salip: "Wait for me..." / "Five more minutes..."
- Mengenai kita: "Huh? Did I do that?" / "Sorry, I was dreaming."
- Kita kenai: "I'm awake! I'm awake!" / "Who turned off the lights?"
- Menang: "I won? In my sleep?" Kalah: "Time for a nap."

**Cici**
- Start: "Watch and learn."
- Menyalip kita: "Too slow, too slow!" / "Catch me if you can!"
- Kita salip: "Fine. I let you pass." / "Enjoy that spot. It's a rental."
- Mengenai kita: "Surprise!" / "Didn't see that coming, did you?"
- Kita kenai: "Rude! But clever." / "Okay, I deserved that."
- Menang: "All part of the plan." Kalah: "I was just warming up."

Tambahkan 1 variasi lagi untuk setiap situasi dengan gaya yang sama. Tidak ada kata kasar sungguhan, hinaan fisik, atau hinaan gender. Simpan semuanya di `content/voice-lines.ts` dengan teks Inggris dan Indonesia.

### 6.3 Kapan bicara

- Hanya bot dalam jarak 25 m dari pemain
- Peluang: menyalip kita 35%, kita salip 25%, mengenai kita 60%, kita kenai 50%
- Jeda: satu bot minimal 20 detik, dan semua bot minimal 8 detik
- **Satu suara bicara dalam satu waktu**
- Jangan mengulang 3 kalimat terakhir dari bot yang sama
- Diam saat countdown, saat pemain sedang dikejar, dan 2 detik setelah pemain kena serangan. Kalimat "mengenai kita" dimainkan setelah jeda itu
- Kadang mereka cukup tertawa, mendengus, atau bersuara hewan tanpa kalimat

---

## 7. Suara dan gerakan pemain

Kedua karakter, cowok dan cewek, punya suara sendiri. Pendek, ekspresif, dan masing-masing 3 variasi.

| Situasi | Suara | Gerakan |
|---|---|---|
| Boost | "Woohoo!" | badan terdorong ke belakang, rambut atau kerudung berkibar |
| Loncat | "Yeah!" | kedua tangan terangkat |
| Mendarat mantap | "Nice!" | mengepalkan tangan |
| Kena serangan | "Ouch!" | terpental dan mata berputar |
| Mengenai orang | tertawa kecil | menunjuk ke depan |
| Menyalip | "See ya!" | melambai ke samping |
| Disalip | "Hey!" | menoleh |
| Dikejar item | napas kaget | menoleh ke belakang |
| Belok tajam | | badan ikut miring |
| Menang | bersorak | menari di podium |
| Kalah | "Aww..." | lemas, lalu tepuk tangan |

- Tidak bersuara setiap kali: peluang 40%, dan jeda minimal 6 detik. Gerakannya selalu ada
- Suara pasangan terdengar sesuai posisinya
- **Suara kami sendiri:** kalau ada file di `audio-source/players/cowok/` atau `audio-source/players/cewek/` dengan nama situasi (misalnya `boost-1.wav`), pakai file itu menggantikan suara bawaan. Tulis daftar nama filenya di `docs/rekam-suara.md`, supaya saya dan pasangan saya bisa merekam sendiri. Ingatkan di sana bahwa rekaman ikut terunggah saat deploy dan bisa diunduh orang yang punya link-nya

---

## 8. Emote

### 8.1 Cara pakai

- Tekan **`G`** untuk membuka panel emote. Tekan lagi atau `Esc` untuk menutup
- Saat terbuka, tekan angka **1 sampai 6**. Panel langsung tertutup setelah memilih, atau tertutup sendiri setelah 3 detik
- Kalau sudah hafal, angka 1 sampai 6 bisa langsung ditekan tanpa membuka panel
- HP: tombol wajah kecil yang tidak dekat dengan tombol drift dan item. Sentuh, lalu pilih
- Setiap emote di panel menampilkan gambar, nama, dan **angka tombolnya**
- Panel kecil di sisi layar. Kart tetap bisa dikendalikan dan jalan tidak tertutup
- Kalau `G` atau angka sudah dipakai fungsi lain, pilih tombol lain yang kosong dan beri tahu saya

### 8.2 Daftar

| Tombol | Emote | Suara | Gerakan |
|---|---|---|---|
| 1 | Hai! | "Hey!" | melambai |
| 2 | Sayang | "Love you!" dan nada lembut | membentuk hati dengan tangan |
| 3 | Ngakak | tertawa | badan berguncang |
| 4 | Ngambek | "Hmph!" | melipat tangan dan memalingkan muka |
| 5 | Joget | irama pendek | menari |
| 6 | Kejar aku! | "Catch me!" | menjulurkan lidah dan menunjuk ke belakang |

Berlaku di lobby, waiting room, balapan, dan layar hasil. Emote lobby yang sudah ada dan tidak termasuk daftar ini ("sini dong!" dan "main ini yuk!") dipindahkan ke tombol 7 dan 8, khusus di lobby.

### 8.3 Aturan

- Balon emote muncul di atas karakter selama 2 detik. Kalau pasangan di luar layar, muncul di tepi layar searah posisinya
- Jeda 2 detik antar emote, dan dijaga juga di server
- Emote tidak mengubah kecepatan atau arah kart
- NPC yang dekat kadang membalas: Bebi melambai, Oyen menjulurkan lidah, Joni mendengus, Tapi menguap, dan Cici pura-pura tidak melihat
- **Emote kembar:** kalau kami berdua memakai emote yang sama dalam 2 detik saat berdekatan, muncul versi spesial. Contohnya, dua "Sayang" membentuk satu hati besar

---

## 9. Tombol suara

- Tombol speaker selalu ada **di pojok**, di lobby, waiting room, balapan, dan layar hasil. Shortcut `M`
- Satu kali tekan: semua suara mati atau hidup. Ikonnya jelas berbeda
- Tekan lama atau klik kanan: panel volume berisi **Musik, Mesin, Efek, Karakter, Suasana**
- Pilihan tersimpan di `localStorage` dan langsung berlaku. Suara mati memakai fade 100 ms, supaya tidak ada bunyi "klik"
- Gabungkan dengan tombol musik dan suara yang sudah ada di lobby. Jangan ada dua sistem
- Di balapan, jangan bertabrakan dengan tombol X, posisi, atau minimap
- iPhone: secara default ikuti tombol silent HP. Sediakan pilihan **"Tetap bunyi walau mode silent"** yang memakai `navigator.audioSession.type = "playback"` kalau tersedia. Jelaskan bahwa pilihan ini bisa menghentikan musik dari app lain

---

## 10. Tambahan supaya makin hidup

- Lobby: dengkuran tiap mesin berbeda dan terdengar saat mendekat. Langkah kaki berbeda di karpet dan kayu. Sofa berbunyi "puff"
- Waiting room: koin jatuh berputar, lalu mesin kura-kura menyala
- UI: satu bunyi tekan dan satu bunyi kembali. Jangan setiap hover berbunyi
- Android: getaran singkat saat kena serangan dan mendarat keras, bisa dimatikan
- Saat balapan dijeda atau pindah tab, suara mengecil lalu berhenti. Saat kembali, muncul perlahan

---

## 11. Teknis

- Satu `AudioContext` untuk seluruh game, dibuka pada sentuhan pertama. Pulihkan kalau terhenti setelah telepon masuk atau pindah app
- Game memanggil event, bukan file: `audio.emit("item.klepon.hit", { posisi, pelaku })`. Aturan volume, prioritas, dan variasi ada di sistem audio
- Suara mengikuti waktu game, bukan frame rate
- Mode berdua: server hanya mengirim kejadian. Setiap HP memutar suaranya sendiri. Kalimat NPC dipilih lewat seed, supaya kami mendengar kalimat yang sama
- Setelah keluar dari balapan, semua suara berhenti dan memorinya dilepas

---

## 12. Halaman tes dan penilaian

Buat `/dev/suara` (hanya di development) berisi:

- Tombol untuk setiap suara, dikelompokkan sesuai bagian file ini, dengan tanda **sementara** atau **final**
- Slider setiap jalur, meter volume, dan jumlah suara yang sedang aktif
- Tombol **"Simulasi ramai"**: 6 kart, 3 item, ayam, NPC bicara, dan notifikasi dalam 10 detik
- Tombol untuk menyalin isi `mix.ts`

**Kamu tidak bisa mendengar, jadi jangan mengaku suaranya sudah enak.** Yang bisa kamu periksa: panjang, keras, puncak, suara pecah, jeda kosong di awal, jumlah suara bersamaan, dan urutan waktunya. Render "Simulasi ramai" ke file, lalu ukur. Enak atau tidaknya, saya yang menilai.

---

## 13. Urutan

| Tahap | Isi | Berhenti? |
|---|---|---|
| 1 | Sistem audio, mixer, tombol suara, halaman tes | Tidak |
| 2 | Mesin, nitro, start, gacha, mendarat, finish, dan sistem notifikasi | **TUNGGU SAYA** |
| 3 | Semua item, jurus, lingkungan, posisi, dan lap | Tidak |
| 4 | Suara NPC, suara dan gerakan pemain | Tidak |
| 5 | Emote, lobby, waiting room, dan UI | Tidak |
| 6 | Penyetelan akhir dan semua tes | Selesai |

Di titik berhenti, minta saya memakai **headphone dan speaker HP**, lalu tanyakan: suara mana yang paling mengganggu, mana yang kurang terasa, dan apakah mesinnya capek didengar setelah 3 lap. Setel sebelum lanjut.

---

## 14. Tes yang wajib lolos

1. "Simulasi ramai" tidak pecah, dan jumlah suara tidak melewati batas
2. Suara tingkat 1 dan 2 selalu dimainkan, walaupun batas sudah penuh
3. Tidak pernah ada dua NPC bicara bersamaan, dan semua jeda dipatuhi dalam 30 balapan simulasi
4. "Kita kena" dan "kita mengenai" muncul dengan pelaku dan item yang benar
5. Tombol suara bekerja di semua layar dan tetap tersimpan setelah refresh
6. Emote bisa dipakai sambil mengemudi tanpa mengubah arah kart
7. Panel emote dan notifikasi tidak menutupi tombol di layar HP 360 px, landscape
8. Buka dan tutup balapan 20 kali: tidak ada suara tertinggal, dan memori tidak terus bertambah
9. Fps tidak turun lebih dari 5% dibanding sebelum ada suara
10. Semua file suara tercatat di `CREDITS.md` dengan lisensinya
