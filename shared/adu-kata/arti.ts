/** Arti kata dalam bahasa Indonesia. Kata berimbuhan memakai arti kata dasarnya, dan tidak pernah ada arti yang dikarang. */
export type Kelas = "n" | "v" | "a" | "x";
/** Arti per kelas kata, urut dari yang paling umum: benda, kerja, sifat, lainnya. */
export type Lema = readonly (readonly [Kelas, string])[];
export type Bentuk = "s" | "ing" | "ed" | "er" | "est" | "ly";

/** Bentuk yang tidak beraturan, dari kata dasarnya. */
const TAK_TERATUR: Record<string, string> = {
  s: `child children;man men;woman women;foot feet;tooth teeth;goose geese;mouse mice;ox oxen;leaf leaves;wife wives;knife knives;life lives;half halves;wolf wolves;shelf shelves;thief thieves;loaf loaves;calf calves;scarf scarves;elf elves;self selves;hoof hooves;person people;do does;go goes;have has;be is;be are;be am;die dies;lie lies;tie ties;quiz quizzes;policeman policemen;fireman firemen;gentleman gentlemen;snowman snowmen;fisherman fishermen`,
  ed: `run ran;go went;go gone;get got;get gotten;make made;take took;take taken;come came;see saw;see seen;know knew;know known;think thought;find found;tell told;feel felt;leave left;bring brought;begin began;begin begun;keep kept;hold held;write wrote;write written;stand stood;hear heard;mean meant;meet met;pay paid;sit sat;speak spoke;speak spoken;lead led;grow grew;grow grown;lose lost;fall fell;fall fallen;send sent;build built;understand understood;draw drew;draw drawn;break broke;break broken;spend spent;rise rose;rise risen;drive drove;drive driven;buy bought;wear wore;wear worn;choose chose;choose chosen;eat ate;eat eaten;drink drank;drink drunk;sing sang;sing sung;swim swam;swim swum;fly flew;fly flown;throw threw;throw thrown;catch caught;teach taught;fight fought;seek sought;sell sold;win won;sleep slept;ride rode;ride ridden;hide hid;hide hidden;bite bit;bite bitten;give gave;give given;forget forgot;forget forgotten;forgive forgave;forgive forgiven;freeze froze;freeze frozen;steal stole;steal stolen;wake woke;wake woken;shake shook;shake shaken;show shown;blow blew;blow blown;ring rang;ring rung;sink sank;sink sunk;swing swung;stick stuck;strike struck;shoot shot;shine shone;light lit;slide slid;dig dug;hang hung;feed fed;bleed bled;breed bred;speed sped;bend bent;lend lent;burn burnt;dream dreamt;learn learnt;smell smelt;spell spelt;spill spilt;swear swore;swear sworn;tear tore;tear torn;sweep swept;weep wept;creep crept;deal dealt;kneel knelt;lay laid;say said;have had;do did;do done;be was;be were;be been;become became;bind bound;spin spun;spring sprang;spring sprung;sting stung;swell swollen;weave wove;weave woven;wind wound;withdraw withdrew;withdraw withdrawn;undo undone;overcome overcame;mistake mistook;mistake mistaken;beat beaten;shrink shrank;shrink shrunk;stink stank;sew sewn;sow sown;saw sawn;tread trod;arise arose;arise arisen;awake awoke;flee fled;fling flung;grind ground;cling clung;lie lied;die died;tie tied;babysit babysat;misunderstand misunderstood;rebuild rebuilt;repay repaid;outgrow outgrew;bear borne`,
  ing: `lie lying;die dying;tie tying;picnic picnicking;panic panicking`,
  er: `good better;bad worse;far farther;far further`,
  est: `good best;bad worst;far farthest;far furthest`,
  ly: `true truly;whole wholly;due duly;full fully`,
};
const PETA = new Map<string, { dasar: string; bentuk: Bentuk }>();
for (const [b, isi] of Object.entries(TAK_TERATUR)) for (const p of isi.split(";")) { const [dasar, jadi] = p.trim().split(" "); PETA.set(jadi!, { dasar: dasar!, bentuk: b as Bentuk }); }

const V = "aeiou";
const kembar = (s: string) => s.length > 2 && s.at(-1) === s.at(-2) && !V.includes(s.at(-1)!);
/** Konsonan, vokal, konsonan di akhir: "mak", "hop". Aslinya hampir selalu berakhiran e, karena kalau tidak hurufnya digandakan. */
const kvk = (s: string) => s.length > 2 && !V.includes(s.at(-1)!) && !"wxy".includes(s.at(-1)!) && V.includes(s.at(-2)!) && !V.includes(s.at(-3)!);
const batang = (s: string): string[] => [...(kvk(s) || /[cgsuvz]$/.test(s) ? [`${s}e`, s] : [s, `${s}e`]), ...(kembar(s) ? [s.slice(0, -1)] : [])];

/** Kemungkinan kata dasar, urut dari yang paling masuk akal. Yang menentukan benar atau tidaknya tetap kamusnya. */
export function calonDasar(k: string): { dasar: string; bentuk: Bentuk }[] {
  const hasil: { dasar: string; bentuk: Bentuk }[] = [];
  const tambah = (bentuk: Bentuk, ...d: string[]) => { for (const dasar of d) if (dasar.length >= 2 && dasar !== k) hasil.push({ dasar, bentuk }); };
  const t = PETA.get(k);
  if (t) hasil.push(t);
  if (k.endsWith("ies")) tambah("s", `${k.slice(0, -3)}y`, k.slice(0, -1));
  else if (/(s|x|z|ch|sh|o)es$/.test(k)) tambah("s", k.slice(0, -2), k.slice(0, -1));
  else if (k.endsWith("s") && !/(ss|us|is)$/.test(k)) tambah("s", k.slice(0, -1));
  if (k.endsWith("ing") && k.length > 5) tambah("ing", ...batang(k.slice(0, -3)));
  if (k.endsWith("ied")) tambah("ed", `${k.slice(0, -3)}y`);
  else if (k.endsWith("ed") && k.length > 4) tambah("ed", ...batang(k.slice(0, -2)));
  if (k.endsWith("ier")) tambah("er", `${k.slice(0, -3)}y`);
  else if (k.endsWith("er") && k.length > 4) tambah("er", ...batang(k.slice(0, -2)));
  if (k.endsWith("iest")) tambah("est", `${k.slice(0, -4)}y`);
  else if (k.endsWith("est") && k.length > 5) tambah("est", ...batang(k.slice(0, -3)));
  if (k.endsWith("ily")) tambah("ly", `${k.slice(0, -3)}y`);
  else if (k.endsWith("ically")) tambah("ly", k.slice(0, -4), k.slice(0, -2));
  else if (/[bpdtgkf]ly$/.test(k)) tambah("ly", k.slice(0, -2), `${k.slice(0, -1)}e`);
  else if (k.endsWith("ly") && k.length > 5) tambah("ly", k.slice(0, -2));
  return hasil;
}
/** Kelas kata yang bisa punya bentuk ini. "Corner" bukan "lebih jagung". */
const BOLEH: Record<Bentuk, readonly Kelas[]> = { s: ["n", "v"], ing: ["v"], ed: ["v"], er: ["a"], est: ["a"], ly: ["a"] };

export interface HasilArti { teks: string; /** Kata dasar, kalau yang ditulis arti kata dasarnya. */ dasar: string | null }
const pecah = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
/** Paling banyak dua arti yang paling umum, tanpa pengulangan. */
export function ringkas(l: Lema, kelas?: readonly Kelas[]): string {
  const daftar = l.filter(([k]) => !kelas || kelas.includes(k)).map(([, a]) => pecah(a));
  if (!daftar.length) return "";
  // Kalau kata ini punya dua kelas, ambil satu dari masing-masing. Kalau cuma satu, ambil dua arti pertamanya.
  const urut = daftar.length > 1 ? [daftar[0]![0]!, daftar[1]![0]!, ...daftar[0]!.slice(1)] : daftar[0]!;
  return [...new Set(urut)].slice(0, 2).join(", ");
}
export function cariArti(k: string, kamus: (k: string) => Lema | undefined): HasilArti | null {
  const sendiri = kamus(k);
  if (sendiri?.length) return { teks: ringkas(sendiri), dasar: null };
  for (const { dasar, bentuk } of calonDasar(k)) {
    const l = kamus(dasar);
    if (!l) continue;
    const a = ringkas(l, BOLEH[bentuk]);
    if (!a) continue;
    const satu = pecah(a)[0]!;
    if (bentuk === "er") return { teks: `lebih ${satu} (${dasar})`, dasar };
    if (bentuk === "est") return { teks: `paling ${satu} (${dasar})`, dasar };
    return { teks: `${bentuk === "s" ? a : satu} (${dasar})`, dasar };
  }
  return null;
}
