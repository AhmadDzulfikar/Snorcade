# SPEC: Koin Dua

> Diperbarui 28 Desember 2026 mengikuti `PROMPT-BALAPAN.md`. Kalau ada yang masih bertentangan, urutannya: `PROMPT-SUARA.md` (untuk suara, notifikasi, dan emote), `PROMPT-PULAU-TEMPURUNG.md`, lalu `PROMPT-BALAPAN.md`, lalu file ini.

Arcade online kecil untuk **dua orang**: saya dan pacar saya. Kami punya karakter masing-masing, jalan-jalan di lobby yang dilihat dari atas, mendekati mesin, lalu main bareng dari HP atau laptop masing-masing.

"Koin Dua" adalah nama sementara. Simpan nama di satu konstanta supaya gampang diganti. Jangan pakai nama, logo, atau dekorasi arcade yang sudah ada di dunia nyata.

---

## 0. Cara kerja kamu (Claude Code)

1. Kerjakan fase di bagian 11 **berurutan**. Kamu hanya boleh berhenti menunggu saya di titik yang ditandai **TUNGGU SAYA**.
2. Sebelum menulis code tiap fase, sebutkan fase dan judulnya, lalu jelaskan apa yang dibuat dan kenapa, dalam dialog singkat:
   - `🧑🏻‍🚀 Syafiq` bertanya
   - `🧛🏻‍♂ Gw` menjawab
3. Bahasa ke saya: Indonesia santai. Istilah teknis tetap bahasa Inggris. Jangan pakai em-dash, di chat maupun di teks UI.
4. Cek dokumentasi resmi terbaru untuk Cloudflare Workers, Durable Objects, Phaser, dan Three.js. Jangan menebak API dari ingatan.
5. Di akhir tiap fase: jalankan semua tes, perbaiki yang gagal, lalu commit terpisah.
6. Catat progres di `PROGRESS.md`: yang selesai, yang belum dites di HP asli, dan keputusan yang kamu ambil sendiri.
7. Kalau ada yang belum jelas, pilih opsi paling sederhana, catat, lalu lanjut.
8. Jangan menambah fitur di luar spec. Tulis ide di `IDEAS.md`.
9. Setiap fase harus menghasilkan sesuatu yang **bisa dimainkan**, bukan cuma kerangka.

---

## 1. Konteks

- Pemain: tepat 2 orang. Saya pakai Android dan laptop Windows. Dia pakai iPhone dan MacBook.
- Semua lewat browser. Tidak ada app yang di-install.
- Biasanya kami main dari tempat berbeda, jadi harus tahan delay dan koneksi HP yang naik turun.
- Target biaya: **Rp0**.
- Yang paling penting: **lucu, terasa hidup, dan langsung bisa main**.
- **Tanpa database, tanpa akun, tanpa login.** Skor hanya hidup selama kami ada di room. Kalau dua-duanya keluar, skor boleh kembali ke 0.

---

## 2. Konsep: "Mesinnya hidup"

Ini yang membuat arcade kami beda: **setiap mesin adalah hewan besar yang sedang tidur.** Waktu kami mendekat, dia bangun, melirik, lalu bereaksi.

| Mesin | Hewan | Tingkah |
|---|---|---|
| Adu Tepuk | Katak gendut | Perutnya drum. Pipinya kembung saat menunggu |
| Photobooth | Kuda nil | Mulutnya terbuka jadi pintu bilik, tirainya lidah |
| Balapan | Kura-kura berhelm | Layarnya di tempurung, matanya mengikuti kami |
| Belum tersedia | Tertutup kain | Cuma terlihat ekor atau telinga, dan kainnya naik turun karena bernapas |

**Ide khas kedua: butuh dua koin.** Tidak ada mesin yang menyala dengan satu koin. Di waiting room ada dua lubang koin. Saat kita menekan "Siap", koin bergambar muka karakter kita jatuh ke lubangnya. Kalau dua koin sudah masuk, mesinnya menyala.

Semua hewan dan karakter harus desain original. Jangan mirip karakter terkenal.

---

## 3. Arah desain

### 3.1 Rasa

Seperti mainan kayu bercat di toko kecil yang hangat: bentuk gemuk, warna solid, garis tebal. Sentuhan nostalgianya datang dari **karpet arcade bermotif** di lantai.

### 3.2 Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `krem` | `#FFF4DC` | dinding, background halaman |
| `susu` | `#FFFDF6` | panel dan dialog |
| `tinta` | `#16303D` | teks utama dan outline gambar |
| `abu` | `#4F6470` | teks sekunder |
| `karpet` | `#274C5E` | lantai lobby, area gelap (teks `krem`) |
| `tomat` | `#C93A24` | tombol utama (teks putih) |
| `kunyit` | `#F6B73C` | koin, sorotan (teks `tinta`) |
| `mint` | `#8FD3B6` | status siap dan online (teks `tinta`) |
| `permen` | `#F7A6B8` | aksen, pipi (teks `tinta`) |

Pasangan warna di atas sudah dihitung dan lolos kontras 4.5:1. Kalau membuat pasangan baru, hitung dulu.

Motif karpet: konfeti geometris (segitiga, coretan, titik) dengan `kunyit`, `mint`, dan `permen` di atas `karpet`. Buat kontrasnya rendah supaya karakter tetap jelas.

### 3.3 Font

- Judul, skor, papan nama mesin: **Lilita One**
- Teks lain: **Nunito**, minimal 16px
- Simpan file font di project sendiri. Sentence case, jangan ALL CAPS

### 3.4 Gambar

- Semua dibuat sebagai **SVG buatan sendiri**, lalu dijadikan texture. Outline `tinta` 4px, sudut membulat, satu bayangan oval di bawah objek
- Sudut pandang: dari atas agak miring (3/4), supaya muka karakter tetap terlihat
- Urutan gambar berdasarkan posisi Y, supaya karakter bisa lewat di belakang mesin
- Jangan mengunduh asset kecuali lisensinya CC0, dan catat sumbernya di `CREDITS.md`

### 3.5 Gerak dan suara

- Semua terasa kenyal: squash and stretch saat berhenti, melompat, dan menekan tombol
- Mesin bernapas pelan saat tidur
- Suara dibuat dengan WebAudio: langkah kaki, koin jatuh, dengkuran, fanfare. Musik lobby pelan dan bisa dimatikan
- Audio baru dinyalakan setelah sentuhan pertama, karena aturan browser di iPhone
- Hormati `prefers-reduced-motion`

### 3.6 Hindari

- Neon ungu-pink, glow berlebihan, glassmorphism
- Emoji sebagai ikon UI
- Dialog bertumpuk dan teks panjang. Pemain harus paham dalam 3 detik

---

## 4. Karakter

Bentuk chibi: kepala besar, badan kecil, tangan dan kaki pendek.

Editor karakter saat pertama masuk, bisa diubah lagi lewat cermin di lobby:

Langkah pertama memilih **Cowok** atau **Cewek**, lalu detailnya:

| | Cowok | Cewek |
|---|---|---|
| Kepala | 8 gaya rambut | 8 gaya rambut, atau kerudung (4 gaya) |
| Muka | alis lebih tebal, kumis tipis atau kacamata | bulu mata, blush atau kacamata |
| Baju | kaos, kemeja, hoodie, jaket, batik | kaos, blouse, hoodie, cardigan, dress, batik |
| Bawahan | celana panjang, celana pendek | celana panjang, rok panjang, rok pendek |
| Aksesori | topi, peci, headphone, tas | bando telinga, pita, topi, tas |

- Kerudung hanya ada di Cewek, dan tidak pernah jadi pilihan awal otomatis
- Untuk semua: warna kulit (6), warna rambut atau kerudung (8), warna baju (8), warna bawahan (6), mata (5), mulut (4), sepatu (4)
- Nama maksimal 12 karakter
- Wardrobe bisa dibuka kapan saja lewat tombol baju (`C`) atau cermin, di lobby dan waiting room. Ada "Simpan" dan "Batal"

Buat sebagai lapisan terpisah (paper doll), supaya kombinasi baru tidak perlu digambar ulang.

Animasi: diam, jalan 4 arah, duduk, melompat senang, melambai.

Emote cepat: lambaikan tangan, hati, ketawa, ngambek, "sini dong!", dan "main ini yuk!".

**Gandeng tangan:** kalau dua karakter berdekatan, muncul tombol "Gandeng". Kalau pasangannya setuju, mereka jalan bersama. Yang mengajak menjadi penuntun arah, dan siapa pun bisa melepas kapan saja.

---

## 5. Lobby

Ukuran sekitar 28 x 18 tile dengan tile 64px. Kamera mengikuti karakter sendiri. Di laptop terlihat sekitar 1.600 x 760 px dunia. UI tidak menutupi papan nama, papan skor, atau karakter.

Isi:

- Pintu masuk dengan keset "Berdua lebih seru"
- Tiga mesin aktif dan tiga mesin tertutup kain
- **Dinding foto:** strip photobooth dari sesi ini, tergantung di dinding dan bisa disentuh untuk diperbesar. Hilang kalau sesi selesai
- **Papan skor** dijaga burung hantu: menang masing-masing, dan jumlah main bareng hari ini
- Sofa yang bisa diduduki berdua
- Mesin minuman: tekan, lalu karakter memegang minuman selama 1 menit. Cuma lucu-lucuan
- Cermin untuk mengubah karakter

Kontrol:

| | HP | Laptop |
|---|---|---|
| Jalan | joystick yang muncul di tempat jempol kiri menyentuh | WASD atau panah |
| Aksi | tombol besar kanan bawah | E atau Enter |
| Emote | tombol kecil di atas tombol aksi | angka 1 sampai 6 |

Saat mendekati mesin: hewannya bangun, papan namanya menyala, dan tombol **"Main"** muncul. Mesin yang belum jadi bertuliskan **"Segera buka"**. Jarak untuk memunculkan tombol dibuat lebih dekat daripada jarak untuk menghilangkannya, supaya tidak berkedip.

Kalau pasangan sedang menunggu di sebuah mesin, tampilkan penunjuk arah di tepi layar: "[nama] nunggu di Balapan". Ambil nama dari profil.

---

## 6. Alur mesin (sama untuk semua game)

```
lobby -> buka mesin -> waiting room -> dua koin masuk -> countdown 3 2 1
      -> main -> hasil -> "Main lagi" atau "Balik ke lobby"
```

Waiting room adalah **tampilan web biasa** (HTML, bukan canvas), berisi:

- Nama mesin, cara main dalam 3 gambar kecil, dan kontrolnya
- Dua kartu pemain dan dua lubang koin
- Tombol "Siap", yang bisa dibatalkan sebelum countdown
- "Latihan sendiri" kalau mesinnya mendukung
- Kalau pasangan belum online: tombol "Salin ajakan" untuk dikirim lewat WhatsApp

Aturan session, dengan **server sebagai penentu status**:

`idle -> waiting -> countdown -> playing -> result -> idle`

- Kalau salah satu terputus saat main (kecuali Balapan, lihat 8.3): game dijeda maksimal 20 detik dan muncul "Nungguin balik...". Kalau dia kembali, lanjut. Kalau tidak, game selesai tanpa ada yang dianggap kalah
- Refresh halaman mengembalikan pemain ke room yang sama. Kalau game sedang berjalan, dia masuk lagi ke game itu
- Satu pemain hanya boleh ada di satu mesin
- Kalau pemain yang sama membuka dua tab, tab lama berhenti dan memberi tahu

---

## 7. Kontrak game

Ini bagian terpenting supaya game baru gampang ditambah. Lobby **tidak boleh tahu** isi game apa pun.

```ts
// shared/machines.ts
export interface MachineDefinition {
  id: string;
  name: string;
  tagline: string;
  animal: string;
  supportsSolo: boolean;
  orientation: "any" | "landscape";
  howTo: { image: string; text: string }[];
  load: () => Promise<{ mount: (ctx: GameContext) => GameInstance }>;
}

export interface GameContext {
  container: HTMLElement;
  me: Player;
  partner: Player | null;
  seed: number;              // sama untuk dua pemain
  startAt: number;           // waktu server
  serverNow: () => number;   // jam yang sudah disinkronkan
  send: (type: string, payload: unknown) => void;
  on: (type: string, fn: (payload: unknown, from: string) => void) => () => void;
  finish: (result: unknown) => void;
  settings: { reducedMotion: boolean; muted: boolean; quality: "low" | "high" };
}

export interface GameInstance {
  pause(): void;
  resume(): void;
  destroy(): void;           // wajib membersihkan listener, audio, kamera, dan WebGL
}
```

- Setiap game ada di `client/games/<id>/`, dengan aturan server di `server/games/<id>.ts`
- Game dimuat hanya saat dibuka (dynamic import), supaya lobby tetap ringan
- Buat tes otomatis: buka dan tutup tiap game 20 kali tanpa memori atau WebGL context yang terus bertambah

---

## 8. Game

### 8.1 Adu Tepuk (katak)

**Ditunda.**

Game pertama dan paling sederhana, untuk membuktikan alur di bagian 6.

- Tap perut katak secepat mungkin selama 10 detik
- Dua bar saling dorong di tengah layar
- Setiap beberapa detik katak **menelan lalat emas**: tap pada saat itu bernilai 3
- Tap dikirim berkelompok tiap 100 ms. Server menghitung dan membatasi maksimal 20 tap per detik

### 8.2 Photobooth (kuda nil)

**Jangan disentuh dulu.** Akan ada prompt terpisah.

Kami biasanya di tempat berbeda, jadi **foto dari dua HP digabung menjadi satu strip**.

Alur:

1. Izin kamera diminta setelah menekan "Nyalain kamera", dengan penjelasan singkat
2. Pilih latar dan bingkai bersama (minimal 6)
3. Empat kali jepret. Sebelum tiap jepretan muncul **tantangan pose yang sama** untuk kami berdua: "muka kaget", "tunjuk ke kanan" dan "tunjuk ke kiri", "bikin setengah hati"
4. Countdown sama di dua HP, memakai jam server
5. Hasil dibuka satu per satu sebagai kejutan. Tidak ada live video, supaya sederhana dan hemat kuota
6. Hias bersama: stiker, tulisan tangan, tanggal
7. "Simpan" ke HP, atau "Pajang di dinding"

Mode kedua, **"Kita lagi bareng"**: cukup satu HP untuk foto berdua.

Aturan:

- Foto **tidak pernah disimpan di server**. Server hanya meneruskannya ke HP pasangan, dan strip digabung di masing-masing HP
- Foto hanya dipajang di dinding kalau dua-duanya setuju, dan hanya ada di memori browser. Siapa pun bisa menurunkannya
- Ingatkan untuk menyimpan foto ke HP sebelum keluar, karena setelah itu hilang
- Matikan kamera begitu selesai atau keluar. Lampu kamera tidak boleh tetap menyala
- Tiap jepretan dikirim sebagai JPEG di bawah 300 KB. Strip akhir maksimal 1200px di sisi terpanjang. Hapus metadata
- iPhone: pakai `playsinline`, dan gunakan Web Share untuk menyimpan foto, dengan download biasa sebagai cadangan
- Kalau izin ditolak: jelaskan cara menyalakannya, dan tawarkan memakai karakter sebagai pengganti foto

### 8.3 Balapan (kura-kura)

Go-kart 3D di "Arena Tempurung" dengan Three.js. Game pertama yang dibuat. Detail lengkapnya ada di `PROMPT-BALAPAN.md` bagian 4, ringkasnya:

- 3 lap, 80 sampai 100 detik. Berdua: 2 pemain + 4 bot. Sendiri: 1 pemain + 5 bot, tidak dihitung di papan skor. Ada juga Kejar waktu
- Tingkat bot: Santai, Seru, Ngebut. Bot memakai aturan fisika yang sama dengan pemain
- Model mengemudi buatan sendiri, fixed timestep 60 Hz, semua angka di `tuning.ts`
- Kart pasangan bisa ditembus. Kalau pasangan terputus, balapan tidak dijeda dan autopilot mengemudi sampai 20 detik
- Tidak ada item senjata

---

## 9. Skor

- Penghitung sederhana: menang saya, menang dia, dan jumlah main bareng
- Disimpan di memori server selama room aktif, bukan di database
- Tidak ada tiket, toko, streak, atau hadiah
- Balapan: 1 poin untuk pemain manusia yang finish lebih dulu, walaupun ada bot di depannya
- Lap tercepat sesi ini beserta namanya, di memori server, terlihat di papan skor
- Di layar hasil, tonjolkan momen lucunya, bukan siapa yang kalah

---

## 10. Teknis

### 10.1 Stack

- TypeScript strict dan Vite
- **Phaser** untuk lobby, HTML dan CSS biasa untuk semua menu, **Three.js** hanya di game balapan
- **Cloudflare Workers** dengan static assets, dan satu **Durable Object** per room untuk realtime. Satu project, satu deploy, satu domain. Kelas Durable Object memakai backend SQLite karena itu syarat free plan, tapi **jangan membuat tabel atau menyimpan apa pun**
- `zod` untuk validasi pesan, Vitest untuk unit test, Playwright untuk tes dua pemain

### 10.2 Realtime

- Satu Durable Object per kode room. Semua state ada di memori. Hilangnya state saat room kosong itu disengaja
- Selama masih ada pemain, skor tidak boleh hilang. Kalau memakai WebSocket Hibernation API, simpan skor di attachment WebSocket supaya bisa dipulihkan
- Posisi lobby dikirim maksimal 12 kali per detik, dan hanya saat bergerak
- Semua yang lewat jaringan punya tipe di `shared/protocol.ts`, dengan nomor versi
- Sinkronkan jam saat tersambung, supaya countdown sama di dua HP
- Reconnect otomatis dengan jeda bertahap. Tampilkan status koneksi yang kecil tapi jujur
- Hitung perkiraan pemakaian free plan untuk 3 jam main per hari, dan tulis di README

### 10.3 Room

- Buka web, tekan "Bikin room", lalu kirim link `?room=KODE` ke pasangan
- Kode acak 10 karakter, tanpa huruf yang mirip (0 dan O, 1 dan I)
- Maksimal **2 pemain**. Orang ketiga melihat "Room-nya sudah penuh"
- Tiap browser menyimpan ID acak rahasia di `localStorage`, supaya refresh atau koneksi putus tidak dianggap orang baru
- Kalau satu pemain hilang lebih dari 2 menit, tempatnya kosong lagi
- Karakter, nama, pengaturan suara, dan room terakhir disimpan di `localStorage`

### 10.4 Keamanan

- Cek `Origin` sebelum menerima WebSocket
- Identitas pemain diambil dari koneksinya, bukan dari isi pesan. ID rahasia tidak pernah dikirim ke pasangan
- Validasi semua pesan, batasi ukuran 16 KB (foto 300 KB) dan jumlah pesan per detik
- Pastikan foto yang diterima benar-benar JPEG sebelum ditampilkan
- Nama dan tulisan selalu ditampilkan sebagai teks, tidak pernah sebagai HTML
- CSP ketat, `noindex`, tanpa analytics pihak ketiga. Jangan menulis isi foto atau kode room ke log
- Tes wajib: orang ketiga ditolak, pesan yang mengaku sebagai pemain lain ditolak, pesan terlalu besar ditolak

### 10.5 Khusus HP

- Pakai `100dvh` dan `env(safe-area-inset-*)`. Cegah zoom dan scroll tidak sengaja di area game
- Game balapan: minta memutar HP dengan gambar kecil. Jangan mengandalkan fullscreen, karena tidak selalu didukung di iPhone
- Saat pindah tab atau HP terkunci: jeda dengan rapi, lalu sambung lagi
- Lobby pertama kali dimuat: usahakan di bawah 2 MB

### 10.6 Alat bantu untuk saya

- `npm run bot`: **pemain palsu** yang jalan-jalan, ikut masuk mesin, memasukkan koin, dan main. Supaya saya bisa mengetes sendirian
- `?debug=1` (hanya di development): ping, fps, dan jumlah pesan per detik
- Simulasi delay 150 ms dan koneksi putus 5 detik

---

## 11. Fase

### Fase 0: Fondasi

Setup project, tes, dan deploy halaman kosong. Checklist untuk saya: akun Cloudflare, login Wrangler.

**TUNGGU SAYA** kalau butuh login. Sambil menunggu, lanjutkan yang bisa jalan di lokal.

### Fase 1: Jalan bareng

Bikin room dan kirim link, koneksi realtime, lobby sederhana, dua karakter bergerak, joystick, dan bot.

**Selesai kalau:** dua browser melihat satu sama lain bergerak halus dengan delay 150 ms.

### Fase 2: Bikin lucu

Karakter dan editornya, karpet, tiga hewan mesin (tidur, bangun, senang), emote, gandeng tangan, suara.

**TUNGGU SAYA:** tunjukkan screenshot lobby di ukuran HP dan laptop, plus semua hewan. Saya mau cek kelucuannya sebelum lanjut.

### Fase 3: Balapan go-kart

| Tahap | Isi | Berhenti? |
|---|---|---|
| A | Wardrobe, cowok dan cewek, zoom, chip status | Tidak |
| B | Alur mesin dan waiting room | Tidak |
| C | Lintasan dan rasa mengemudi, satu kart, belum ada bot | Tidak |
| D | 5 bot, posisi, lap, HUD, hasil, main sendiri | **TUNGGU SAYA** |
| E | Balapan berdua, host bot, autopilot, reconnect | Tidak |
| F | Kejar waktu, podium, suara, penonton, performa | Selesai |

### Fase 4: Photobooth

Menunggu prompt terpisah. Termasuk dinding foto di lobby.

### Fase 5: Adu Tepuk

Ditunda sampai Balapan selesai.

### Fase 6: Pengecekan akhir

Semua tes keamanan, cek di 360px, 390px, 430px, dan desktop, cek di iPhone Safari dan Android Chrome, lalu tulis `SECURITY.md` dan panduan menambah mesin baru di `docs/tambah-mesin.md`.

---

## 12. Antrean mesin berikutnya

Jangan dibuat sekarang. Ini isi tiga mesin yang tertutup kain:

1. **Capit boneka** (gurita): satu orang mengatur kiri kanan, satu lagi maju mundur
2. **Ingat kartu** (gajah): mencari pasangan kartu bersama, bisa memakai foto kami
3. **Air hockey** (penguin): paling sulit karena puck harus dihitung di server. Buat paling akhir
