# Laporan kosakata Adu Kata

Semua 6 tahap selesai. Branch `lobby-adu-kata`, tag `kosakata`. Tidak di-push dan tidak di-deploy.

## Yang jadi

- **Lawan Naik Kelas**, aktif dari awal: bot memilih kata B2 sampai C2 dari 1.111 kata. Pilihan "Kata lawan" ada di Lawan bot, Petualangan, dan Lawan bos. Melawan pasangan tidak berubah.
- **Di pertarungan:** label level, cara baca, dan C1 atau C2 ditahan 3,5 detik (Spasi untuk lanjut). Kata yang pernah muncul bertanya "Ingat artinya?" dulu.
- **Kata Curian** menambah 20%, dan papanmu sesekali memuat kata yang pernah dipakai bot.
- **Buku Kata:** kartu bergaris, saringan level, kemajuan, Latihan 1 menit, dan salinan lengkap. Layar hasil menampilkan "Kata baru hari ini".

## Kesulitannya tetap sama (400 pertarungan per tingkat)

| Tingkat | Kerusakan per ronde | Kita menang | C1 dan C2 yang keluar |
|---|---|---|---|
| Santai | 9,4 jadi 9,9 | 87% jadi 87% | 34% |
| Seru | 11,0 jadi 11,6 | 59% jadi 52% | 51% |
| Jago | 13,1 jadi 13,5 | 29% jadi 22% | 66% |

Rentang kerusakan di permintaanmu kugeser lebih rendah. Dengan angka aslinya, peluang menangmu di Santai turun dari 87% ke 25%.

## Yang perlu kamu tahu

- Arti dan contohnya **kutulis sendiri**. 831 cocok dengan FreeDict atau Wordnet Bahasa, 206 berbeda dan kuperiksa lagi, **74 tidak ada di dua kamus itu**. Belum ada orang yang memeriksanya.
- Empat kata dibuang karena tidak pantas: lust, deviant, damn, retard. Sebelas kata tidak punya cara baca.
- Kata Curian hanya ada saat main sendirian, karena catatan belajar tidak boleh dikirim ke server.
- Tes: 15 tes unit baru dan 3 tes browser baru lolos, tes lama juga lolos. Dua sempat gagal: satu karena laptop sedang berat dan lolos saat diulang, satu karena tesnya menekan tombol terlalu cepat dan sudah kubetulkan.

## 30 kata acak untuk kamu nilai

| Kata | Level | Arti | Contoh |
|---|---|---|---|
| accrue | C2 | bertambah, terkumpul | Interest will accrue on your savings. |
| agile | C2 | gesit, lincah | The agile monkey jumped from tree to tree. |
| cloister | C2 | serambi biara | The monks walk silently in the cloister. |
| colon | B2 | titik dua | Put a colon before the list. |
| contested | C1 | diperebutkan | Both countries claim the contested island. |
| creation | B2 | penciptaan, ciptaan | The cake was her own creation. |
| curator | C2 | kurator | The museum curator chose the paintings. |
| decay | B2 | membusuk | Sugar makes your teeth decay. |
| derelict | C2 | terbengkalai | Nobody lives in that derelict house. |
| grievance | C2 | keluhan | Workers can report a grievance to the boss. |
| hibernate | C1 | hibernasi, tidur musim dingin | Bears hibernate through the cold winter. |
| informant | C2 | informan | The police got a tip from an informant. |
| itinerary | C1 | rencana perjalanan | Our itinerary includes three days in Bali. |
| mesh | C2 | jaring, cocok menyatu | A wire mesh keeps the insects out. |
| opulence | C2 | kemewahan | The hotel is famous for its opulence. |
| outfit | B2 | setelan baju | She bought a new outfit for the party. |
| plumage | C2 | bulu burung | The male bird has bright red plumage. |
| potent | B2 | ampuh, kuat | This is a potent medicine for pain. |
| protrude | C2 | menonjol keluar | Two teeth protrude from his lower lip. |
| recluse | C2 | penyendiri | The recluse never leaves his house. |
| retention | C1 | penyimpanan, daya ingat | Good sleep improves your memory retention. |
| sedate | C1 | tenang, membius | The doctor will sedate the scared dog. |
| span | B2 | membentang | The bridge spans the wide river. |
| squander | C1 | menghambur-hamburkan | Do not squander your money on toys. |
| toxic | B2 | beracun | The factory put toxic waste in the river. |
| tract | C1 | hamparan tanah, saluran tubuh | They own a large tract of farm land. |
| tumor | B2 | tumor | The doctor removed a small tumor. |
| unto | B2 | kepada | Do unto others what you want for yourself. |
| usher | B2 | mengantar masuk | A man will usher you to your seat. |
| wink | B2 | kedipan sebelah mata | He gave me a wink and a smile. |

Kalau ada yang salah, ubah di `content/kosakata/arti.csv`, atau isi kolom `cek` supaya bot berhenti memakainya. Lalu jalankan `npm run kosakata:build`.
