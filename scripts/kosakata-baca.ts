/**
 * Cara baca dari CMU Pronouncing Dictionary, ditulis dengan huruf biasa: M AH0 T IH1 K Y AH0 L AH0 S menjadi muh-TIK-yuh-lus.
 * Suku kata yang ditekan ditulis dengan huruf besar.
 */
const VOKAL = new Set("AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split(" "));
const PENDEK = new Set(["AE", "EH", "IH", "UH", "AH"]);
const PANJANG = new Set(["AW", "AY", "EY", "IY", "OW", "OY", "UW"]);
/** Gabungan konsonan yang boleh memulai suku kata bahasa Inggris. */
const AWAL = new Set("B L,B R,B Y,CH,D R,D W,D Y,F L,F R,F Y,G L,G R,G W,G Y,HH Y,HH W,K L,K R,K W,K Y,M Y,N Y,P L,P R,P Y,S F,S K,S K R,S K W,S K Y,S L,S M,S N,S P,S P L,S P R,S P Y,S T,S T R,S W,SH R,T R,T W,TH R,TH W,V Y".split(","));
const HURUF: Record<string, string> = { B: "b", CH: "ch", D: "d", DH: "th", F: "f", G: "g", HH: "h", JH: "j", K: "k", L: "l", M: "m", N: "n", NG: "ng", P: "p", R: "r", S: "s", SH: "sh", T: "t", TH: "th", V: "v", W: "w", Y: "y", Z: "z", ZH: "zh" };
interface Suku { awal: string[]; v: string; tekan: string; akhir: string[] }

export function caraBaca(arpa: string): string {
  const f = arpa.split(" ");
  const suku: Suku[] = [];
  let tunda: string[] = [];
  for (const x of f) {
    const v = x.replace(/\d/, "");
    if (!VOKAL.has(v)) { tunda.push(x); continue; }
    const lalu = suku.at(-1);
    if (lalu && tunda.length) {
      // Konsonan sebanyak mungkin ikut suku kata berikutnya, kecuali satu sesudah vokal pendek yang ditekan.
      let n = tunda.length;
      while (n > 0 && !(n === 1 ? tunda.at(-1) !== "NG" : AWAL.has(tunda.slice(-n).join(" ")))) n--;
      if (lalu.tekan !== "0" && PENDEK.has(lalu.v) && n === tunda.length) n--;
      lalu.akhir = tunda.slice(0, tunda.length - n);
      tunda = tunda.slice(tunda.length - n);
    }
    suku.push({ awal: tunda, v, tekan: /\d/.exec(x)![0], akhir: [] });
    tunda = [];
  }
  if (!suku.length) return "";
  suku.at(-1)!.akhir = tunda;
  return suku.map((s) => { const t = tulis(s); return s.tekan === "1" ? t.toUpperCase() : t; }).join("-");
}
function tulis({ awal, v, tekan, akhir }: Suku): string {
  let a = [...akhir];
  let bunyi: string;
  const tutup = a.length > 0;
  const r = a[0] === "R";
  if (r && ["AA", "AO", "EH", "IH", "IY", "UH", "OW"].includes(v)) { bunyi = { AA: "ar", AO: "or", OW: "or", EH: "air", IH: "eer", IY: "eer", UH: "oor" }[v]!; a = a.slice(1); }
  else bunyi = { AA: "ah", AE: tutup ? "a" : "ah", AH: tutup ? "u" : "uh", AO: "aw", AW: "ow", AY: awal.length ? "y" : "eye", EH: tutup ? "e" : "eh", ER: tekan === "0" ? "er" : "ur", EY: "ay", IH: tutup ? "i" : "ih", IY: "ee", OW: "oh", OY: "oy", UH: "uu", UW: "oo" }[v]!;
  let ekor = a.map((x) => HURUF[x]).join("");
  // "ays" gampang dibaca dengan z, jadi s di ujung vokal panjang digandakan. "tyd" ditulis "tyde".
  if (a.length === 1 && a[0] === "S" && PANJANG.has(v)) ekor = "ss";
  if (v === "AY" && awal.length && a.length === 1 && a[0] !== "S") ekor += "e";
  return awal.map((x) => HURUF[x]).join("") + bunyi + ekor;
}
/** Kamus CMU: kata ke semua cara bacanya. */
export function bacaCmu(teks: string): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const b of teks.split("\n")) {
    const [k, ...f] = b.replace(/ #.*/, "").trim().split(" ");
    if (!k || !f.length) continue;
    const kata = k.replace(/\(\d+\)$/, "");
    m.set(kata, [...(m.get(kata) ?? []), f.join(" ")]);
  }
  return m;
}
