/**
 * Seruan pendek dua pemain di balapan, bahasa Inggris. Tiap situasi tiga variasi.
 * Bisa diganti rekaman sendiri: lihat `docs/rekam-suara.md`. Setelah itu jalankan `npm run bicara:build`.
 */
export const SERUAN = {
  boost: ["Woohoo!", "Wheee!", "Let's go!"],
  loncat: ["Yeah!", "Whoa!", "Yippee!"],
  mantap: ["Nice!", "Perfect!", "So smooth!"],
  kena: ["Ouch!", "Ow, ow!", "Oh no!"],
  mengenai: ["Ha ha ha!", "Gotcha!", "Hee hee hee!"],
  nyalip: ["See ya!", "Bye bye!", "Coming through!"],
  disalip: ["Hey!", "Hey, wait!", "No way!"],
  dikejar: ["Uh oh!", "Oh no, no, no!", "Behind me!"],
  menang: ["Yes! I did it!", "Woohoo! First place!", "Oh yeah, baby!"],
  kalah: ["Aww...", "Oh well.", "Next time!"],
  /** Dipakai emote: Hai, Sayang, Ngakak, Ngambek, Joget, Kejar aku. */
  emote: ["Hey!", "Love you!", "Ha ha ha ha!", "Hmph!", "Woo, dance!", "Catch me!"],
} as const;
export type Seruan = keyof typeof SERUAN;
