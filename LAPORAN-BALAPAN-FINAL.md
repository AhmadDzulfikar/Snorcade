# Laporan Balapan final

Semua 7 tahap dikerjakan. Branch `lobby-adu-kata`, tag `balapan-final`. Tidak di-push dan tidak di-deploy.

## Yang jadi

- **Ucapan di foto, emote, Ghost, dan Kejar Waktu**
- **Enam bagian pulau**, ditambah kart **Bemo** dan **Bak Mandi**
- **Jurus** (F, atau ketuk foto di HP) dan **Boost Gandengan** kalau kalian berdampingan 2 detik
- **Pulau berubah:** air naik di lap 2, kura-kura bangun dan siripnya jadi ramp raksasa di lap 3
- **Layar loading** kura-kura tidur, dan **podium 3D** dengan tos dan tabel di samping
- **Semua suara**, termasuk 90 celetukan bot dengan subtitle. Mesin turun 3 dB
- `SECURITY.md`, panduan menambah mesin dengan contoh yang diuji, dan daftar cek suara serta perangkat di `docs/`

## Performa (10 kamera tetap, enam kart)

| | Target | Sebelum | Sesudah |
|---|---|---|---|
| Laptop: draw call / ribu segitiga | 250 / 350 | 192 sampai 390 / 299 sampai 632 | 43 sampai 70 / 137 sampai 331 |
| Layar HP: draw call / ribu segitiga | 120 / 120 | 120 sampai 222 / 96 sampai 191 | 30 sampai 50 / 53 sampai 119 |

Saat paling ramai, layar HP **123 ribu segitiga, sedikit di atas target**. Fps 60 di semuanya, tapi itu laptop ini, bukan HP asli. OneDrive memakan hampir dua inti prosesor selama pengerjaan.

## Yang belum

- **Belum ada yang mendengar suaranya.** Yang kutahu cuma tidak pecah dan volumenya wajar
- **Belum dicoba di iPhone, Android, MacBook, atau lewat internet.** Tesnya tiruan di Windows, dengan delay buatan 150 ms
- **Tes:** unit 401 lolos, browser 113 lolos dan 2 gagal. Satu karena suara lobby membuat gerakan tersendat di detik pertama. Itu sudah kubetulkan, dan tesnya sekarang mengukur setelah halaman tenang. Satu lagi di tiruan iPhone, dan lolos dua kali saat diulang sendirian
- Ghost dan rekor lap lama terhapus otomatis, karena bentuk treknya berubah

## Yang masih sementara

- **Suara bot dan pemain dibuat komputer.** Seruan seperti "Hmph!" paling rawan aneh. Bisa diganti rekaman kalian, caranya di `docs/rekam-suara.md`. Tidak ada yang perlu diunduh
- **Foto di Kubah Laut masih bisa dilihat siapa pun yang tahu alamat situsnya**

## 5 hal yang dicek pertama

1. **Balapan 3 lap pakai headphone**, ikuti `docs/cek-suara.md`
2. **Loncatan sirip di lap 3:** seru, atau kelamaan di udara?
3. **Main berdua di dua laptop:** air dan sirip berubah bersamaan, dan Boost Gandengan tidak terlalu gampang didapat
4. **Klakson Telolet dan Seruduk:** dorongannya terlalu kuat atau pas?
5. **HP asli** di Kampung dan Hutan, bagian yang paling berat
