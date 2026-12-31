# Cek suara, 10 menit

Gw nggak bisa mendengar. Yang sudah diperiksa cuma angkanya: keras, panjang, pecah atau nggak, dan urutannya. Enak atau nggaknya, lu yang menilai.

Pakai **headphone** dulu, lalu ulangi langkah 2 dan 4 dari **speaker HP**. Slider volumenya muncul kalau tombol speaker di kanan atas ditahan. Kalau yang salah cuma satu suara, catat namanya: semua suara ada di `/dev/suara` waktu `npm run dev`, dan angkanya di `client/audio/mix.ts`.

| Menit | Lakukan | Dengarkan | Kalau nggak cocok |
|---|---|---|---|
| 0 | Lobby, jalan, tekan beberapa tombol, dekati tiap mesin | Langkah pelan di karpet. Empat dengkuran berbeda. Tombol empuk, tombol kembali nadanya turun | Slider **Efek**. Lagunya: **Musik** |
| 1 | Balapan, satu lap, jangan pakai item | Mesinnya capek didengar nggak? Sudah diturunkan 3 dB | Slider **Mesin** |
| 2 | Ganti Bemo, lalu Bak Mandi | Bemo cempreng, Bak Mandi berat | Slider **Mesin** |
| 3 | Lewati Pantai, Hutan, Goa, Kampung | Suasananya berganti halus, sekitar satu detik | Slider **Suasana** |
| 4 | Ambil dan pakai semua item yang didapat | Tiap item harus bisa dikenali tanpa melihat layar | Slider **Efek** |
| 5 | Tekan F di tengah balapan | Semua jurus diawali nada yang sama, lalu suaranya sendiri | Slider **Efek** |
| 6 | Biarkan bot menyalip, dan serang mereka | Kalimatnya terbaca jelas? Suaranya cocok dengan orangnya? Terlalu cerewet? | Slider **Karakter**. Terjemahannya bisa dimatikan di panel yang sama |
| 7 | Lap 3 | Kura-kura menguap besar, siripnya bergemuruh, musiknya lebih cepat dengan drum | Slider **Suasana** dan **Musik** |
| 8 | Finish, lihat podium | Musik podium, tos, kembang api, dan satu celetukan | Slider **Musik** |
| 9 | Main Kubah Laut atau Puzzle sebentar | Harus sama seperti dulu, nggak ikut berubah | Catat, itu bug |

## Tiga pertanyaan

1. Suara mana yang paling mengganggu?
2. Suara mana yang kurang terasa?
3. Setelah tiga lap, mesinnya capek didengar nggak?

## Yang paling mungkin perlu diganti

- Suara lima bot dan dua pemain dari komputer. Seruan pendek seperti "Hmph!" dan "Ha ha ha!" paling rawan terdengar aneh. Penggantinya: rekaman kalian sendiri, caranya di `docs/rekam-suara.md`
- Suara hewan pendek (meong, kwek, embek) dibuat dari rumus, jadi mungkin lebih mirip mainan daripada hewan
- Sorakan penonton cuma punya empat rekaman, jadi bisa terasa berulang
