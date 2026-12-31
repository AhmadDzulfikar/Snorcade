/**
 * Celetukan lawan di balapan. Suaranya bahasa Inggris, subtitle kecilnya bahasa Indonesia.
 * Tiap baris: [Inggris, Indonesia]. Setelah mengubah teksnya, jalankan lagi `npm run bicara:build` supaya suaranya ikut berubah.
 */
export const SITUASI = ["mulai", "nyalip", "disalip", "mengenai", "kena", "menang", "kalah"] as const;
/** mulai: di garis start. nyalip: dia menyalip kita. disalip: kita menyalip dia. mengenai: dia mengenai kita. kena: kita mengenai dia. */
export type Situasi = (typeof SITUASI)[number];
export type Kalimat = readonly [inggris: string, indonesia: string];
export type IdBot = "oyen" | "bebi" | "joni" | "tapi" | "cici";

export const CELETUKAN: Record<IdBot, Record<Situasi, readonly Kalimat[]>> = {
  // Sombong dan kasar, tapi lucu.
  oyen: {
    mulai: [["Try not to blink!", "Jangan sampai kedip!"], ["Hope you like looking at my tail!", "Siap-siap lihatin ekorku ya!"]],
    nyalip: [["Ha ha ha! Is that all you've got?", "Hahaha! Segitu doang?"], ["Eat my dust, slowpoke!", "Makan tuh debuku, lelet!"], ["Beep beep! Champion coming through!", "Tin tin! Juara mau lewat!"]],
    disalip: [["Hey! That was my spot!", "Hei! Itu tempatku!"], ["Lucky. Pure luck.", "Hoki. Hoki doang."], ["I was letting you win. For a second.", "Itu sengaja kukasih. Sebentar aja."]],
    mengenai: [["Bullseye! Cry about it!", "Kena! Nangis sana!"], ["Oops. Not sorry!", "Ups. Nggak nyesel!"], ["Nine lives, and perfect aim!", "Nyawa sembilan, bidikan sempurna!"]],
    kena: [["You'll pay for that!", "Awas, kubalas nanti!"], ["My beautiful fur!", "Buluku yang indah!"], ["Do you know who I am?", "Kamu tahu nggak aku siapa?"]],
    menang: [["Too easy. Next!", "Kegampangan. Berikutnya!"], ["Autographs later, please!", "Tanda tangannya nanti ya!"]],
    kalah: [["The sun was in my eyes!", "Tadi silau!"], ["This track is broken!", "Lintasannya yang rusak!"]],
  },
  // Baik dan menyemangati.
  bebi: {
    mulai: [["Good luck, everyone!", "Semoga lancar, semuanya!"], ["Seatbelts on! Let's have fun!", "Sabuknya dipasang! Ayo senang-senang!"]],
    nyalip: [["Excuse me, coming through!", "Permisi, numpang lewat!"], ["You're doing great, keep going!", "Kamu hebat, terus ya!"], ["Sorry! I'll wave from up here!", "Maaf ya! Aku dadah dari depan!"]],
    disalip: [["Wow, nice move!", "Wah, keren!"], ["Go, go, go!", "Ayo, ayo, ayo!"], ["That was so pretty!", "Tadi itu cantik banget!"]],
    mengenai: [["Oh no, I'm so sorry!", "Aduh, maaf banget!"], ["Are you okay back there?", "Kamu nggak apa-apa di belakang?"], ["I'll bake you cookies later!", "Nanti kubuatin kue ya!"]],
    kena: [["Ouch! Good shot, though!", "Aduh! Tapi bidikannya bagus!"], ["Hey, that tickles!", "Hei, geli!"], ["Quack! You got me!", "Kwek! Kena deh aku!"]],
    menang: [["We all did so well!", "Kita semua hebat!"], ["Group hug, everybody!", "Sini, pelukan bareng!"]],
    kalah: [["That was fun! Again?", "Seru! Lagi yuk?"], ["Next time I'll flap harder!", "Lain kali kukepakin lebih kenceng!"]],
  },
  // Galak dan irit bicara.
  joni: {
    mulai: [["Don't even try.", "Nggak usah coba-coba."], ["Stay behind me.", "Di belakangku aja."]],
    nyalip: [["Move it!", "Minggir!"], ["Out of my way, kid.", "Minggir, bocah."], ["My road.", "Jalanku."]],
    disalip: [["Nobody passes me.", "Nggak ada yang nyalip aku."], ["Enjoy it while it lasts.", "Nikmatin aja selagi bisa."], ["Hmph. I'll remember that.", "Hmph. Kuingat itu."]],
    mengenai: [["That's how it's done.", "Begitu caranya."], ["Stay down.", "Diam di situ."], ["Told you to move.", "Kan udah kubilang minggir."]],
    kena: [["Big mistake.", "Salah besar."], ["You call that a hit?", "Itu namanya serangan?"], ["Not the beard!", "Jangan jenggotku!"]],
    menang: [["Told you so.", "Udah kubilang."], ["As expected.", "Sudah kuduga."]],
    kalah: [["Rematch. Now.", "Ulang. Sekarang."], ["I need better hooves.", "Aku butuh kuku yang lebih bagus."]],
  },
  // Selalu mengantuk.
  tapi: {
    mulai: [["Is it morning already?", "Udah pagi ya?"], ["Wake me up at the finish line.", "Bangunin aku di garis finish ya."]],
    nyalip: [["Oh, did I just pass you?", "Eh, barusan aku nyalip kamu ya?"], ["Don't mind me. Just sleepwalking.", "Cuekin aja. Lagi jalan sambil tidur."], ["Shh. I'm still dreaming.", "Sst. Aku masih mimpi."]],
    disalip: [["Wait for me...", "Tungguin..."], ["Five more minutes...", "Lima menit lagi..."], ["You drive. I'll nap.", "Kamu yang nyetir. Aku tidur."]],
    mengenai: [["Huh? Did I do that?", "Hah? Itu aku ya?"], ["Sorry, I was dreaming.", "Maaf, tadi lagi mimpi."], ["Oops. Wrong button.", "Ups. Salah pencet."]],
    kena: [["I'm awake! I'm awake!", "Aku bangun! Aku bangun!"], ["Who turned off the lights?", "Siapa yang matiin lampu?"], ["That was a rude alarm clock.", "Alarmnya nggak sopan."]],
    menang: [["I won? In my sleep?", "Aku menang? Sambil tidur?"], ["Can I sleep on the trophy?", "Boleh tidur di pialanya nggak?"]],
    kalah: [["Time for a nap.", "Waktunya tidur siang."], ["Was that a race?", "Tadi itu balapan ya?"]],
  },
  // Licik dan sarkas.
  cici: {
    mulai: [["Watch and learn.", "Lihat dan pelajari."], ["I already know who wins.", "Aku udah tahu siapa yang menang."]],
    nyalip: [["Too slow, too slow!", "Kelamaan, kelamaan!"], ["Catch me if you can!", "Kejar kalau bisa!"], ["Nice car. Shame about the speed.", "Mobilnya bagus. Sayang lambat."]],
    disalip: [["Fine. I let you pass.", "Oke. Sengaja kukasih lewat."], ["Enjoy that spot. It's a rental.", "Nikmatin. Itu cuma sewa."], ["All according to plan.", "Semua sesuai rencana."]],
    mengenai: [["Surprise!", "Kejutan!"], ["Didn't see that coming, did you?", "Nggak nyangka kan?"], ["Compliments of the house!", "Hadiah dari kami!"]],
    kena: [["Rude! But clever.", "Nggak sopan! Tapi pintar."], ["Okay, I deserved that.", "Oke, emang pantas."], ["My tail! I need that!", "Ekorku! Masih kupakai itu!"]],
    menang: [["All part of the plan.", "Semua bagian dari rencana."], ["Sticky toes, sweet victory.", "Kaki lengket, menang manis."]],
    kalah: [["I was just warming up.", "Tadi baru pemanasan."], ["Next time I'll bring glue.", "Lain kali kubawa lem."]],
  },
};
