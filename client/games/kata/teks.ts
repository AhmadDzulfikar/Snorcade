import type { IdLawan, Jimat, Niat, Tantangan } from "../../../shared/adu-kata/pertarungan";

/** Celetukan lawan: Inggris, lalu terjemahannya. Tidak pernah mengejek kemampuan bahasa pemain. */
export type Saat = "mulai" | "puji" | "kena" | "serang" | "menang" | "kalah";
type Baris = readonly [string, string];
export const CELETUK: Record<IdLawan, Record<Saat, readonly Baris[]>> = {
  bebi: {
    mulai: [["Let's play nicely!", "Main yang akur, ya!"], ["I brought snacks!", "Aku bawa camilan!"]],
    puji: [["What a lovely word!", "Kata yang indah!"], ["You are so good at this!", "Kamu jago banget!"]],
    kena: [["Ouch, my feathers!", "Aduh, buluku!"], ["That tickles!", "Geli, ah!"]],
    serang: [["Sorry in advance!", "Maaf duluan, ya!"], ["Quack attack!", "Serangan kwek!"]],
    menang: [["Hug first, rematch later!", "Pelukan dulu, main lagi nanti!"]], kalah: [["You earned a big hug!", "Kamu pantas dapat pelukan!"]],
  },
  tapi: {
    mulai: [["Five more minutes...", "Lima menit lagi..."], ["Is it morning?", "Sudah pagi?"]],
    puji: [["Even I woke up for that.", "Aku sampai bangun, lho."], ["Nice. Now shhh.", "Bagus. Sekarang ssst."]],
    kena: [["Hey, my pillow!", "Hei, bantalku!"], ["I was dreaming!", "Aku lagi mimpi!"]],
    serang: [["Fine, I am awake.", "Iya, iya, aku bangun."], ["This one took a long nap.", "Yang ini hasil tidur lama."]],
    menang: [["I won in my sleep.", "Aku menang sambil tidur."]], kalah: [["Good. Back to bed.", "Asyik. Balik tidur."]],
  },
  cici: {
    mulai: [["I like shiny letters.", "Aku suka huruf yang berkilau."], ["Do not mind my hands.", "Abaikan saja tanganku."]],
    puji: [["Can I keep that word?", "Katanya boleh buat aku?"], ["Ooh, so shiny!", "Wah, berkilau!"]],
    kena: [["Not the tail!", "Jangan ekornya!"], ["I just fixed that!", "Baru aku benerin!"]],
    serang: [["Sticky fingers!", "Jari lengket!"], ["Catch me on the wall!", "Kejar aku di dinding!"]],
    menang: [["I also took the trophy.", "Pialanya juga aku ambil."]], kalah: [["Fine, take it back.", "Ya sudah, aku balikin."]],
  },
  joni: {
    mulai: [["Head first, always!", "Kepala duluan, selalu!"], ["My horns are ready.", "Tandukku siap."]],
    puji: [["That is a strong word!", "Kata yang kuat!"], ["Respect, my friend.", "Salut, kawan."]],
    kena: [["My beard is fine!", "Janggutku aman!"], ["Baaah! Good hit!", "Mbeek! Kena!"]],
    serang: [["Make some room!", "Minggir dulu!"], ["Short words, long horns!", "Kata pendek, tanduk panjang!"]],
    menang: [["Grass tastes like victory.", "Rumputnya rasa kemenangan."]], kalah: [["I will eat this book.", "Bukunya aku makan saja."]],
  },
  oyen: {
    mulai: [["This is my spot.", "Ini tempatku."], ["I knocked over the ink.", "Tintanya aku jatuhin."]],
    puji: [["Not bad, human.", "Lumayan, manusia."], ["I may purr a little.", "Aku jadi mau mendengkur."]],
    kena: [["I meant to do that.", "Memang sengaja, kok."], ["Mind the whiskers!", "Awas kumisku!"]],
    serang: [["Scratch time!", "Waktunya mencakar!"], ["That letter is mine now.", "Huruf itu punyaku."]],
    menang: [["Feed me, champion style.", "Kasih makan sang juara."]], kalah: [["I let you win. Meow.", "Aku yang ngalah. Meong."]],
  },
  uhu: {
    mulai: [["Welcome to my tower.", "Selamat datang di menaraku."], ["Silence in the library.", "Harap tenang di perpustakaan."]],
    puji: [["Excellent vocabulary!", "Kosakatamu hebat!"], ["Write that one down.", "Catat kata itu."]],
    kena: [["My glasses!", "Kacamataku!"], ["A fine argument.", "Pendapat yang bagus."]],
    serang: [["Open your books!", "Buka bukunya!"], ["Lesson one: duck.", "Pelajaran pertama: menunduk."]],
    menang: [["Class dismissed.", "Pelajaran selesai."]], kalah: [["You pass with honors!", "Kamu lulus dengan pujian!"]],
  },
};
/** Kita memakai kata yang pernah dia pakai. Dia kaget, bukan marah. */
export const KAGET: readonly Baris[] = [["Hey, that's my word!", "Hei, itu kataku!"], ["Wait, I said that first!", "Lho, itu kan kataku duluan!"], ["You remembered it?!", "Kok kamu ingat?!"]];
export const TANDA: Record<Exclude<Niat, "tidur" | "seruduk">, string> = { pulih: "Dia akan memulihkan diri", bangun: "Dia bangun dan menyerang keras", curi: "Dia akan mencuri huruf spesial", cakar: "Dia akan mencakar satu huruf", tantangan: "Tantangan dari Profesor Uhu" };
export const TANDA_KINI: Record<Niat, string> = { pulih: "Memulihkan diri", tidur: "Tidur, tidak menyerang", bangun: "Bangun! Serangan keras", curi: "Mencuri huruf spesial", seruduk: "Kata 4 huruf atau kurang diseruduk lebih keras", cakar: "Mencakar satu huruf", tantangan: "Tantangan" };
export const tulisTantangan = (t: Tantangan) => (t.jenis === "huruf" ? `Pakai huruf ${t.huruf.toUpperCase()}` : `Kata ${t.panjang} huruf atau lebih`);
export const JIMAT_TEKS: Record<Jimat, { nama: string; ket: string }> = {
  kacamata: { nama: "Kacamata Baca", ket: "Sekali saja: menyorot 4 huruf awal dari kata yang bagus" },
  pulpen: { nama: "Pulpen Merah", ket: "Kata 5 huruf dapat tambahan 3 kerusakan" },
  pembatas: { nama: "Pembatas Buku", ket: "Satu huruf pilihanmu tidak ikut dikocok" },
  teh: { nama: "Teh Hangat", ket: "Mulai dengan darah 110" },
  tipex: { nama: "Tip-Ex", ket: "Dua kali: ubah satu huruf jadi huruf vokal" },
};
export const LAWAN_TEKS: Record<IdLawan, string> = { bebi: "Baik hati, suka memuji", tapi: "Tidur dua ronde, lalu menyerang keras", cici: "Mencuri huruf spesial", joni: "Menyeruduk kata pendek", oyen: "Mencakar satu huruf", uhu: "Bos, memberi tantangan" };
