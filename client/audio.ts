/** Semua suara dibuat langsung dengan WebAudio, tanpa file audio. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

type AudioWindow = typeof window & { webkitAudioContext?: typeof AudioContext };

function nyalakan() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  // iPhone memakai status "interrupted" setelah telepon atau layar terkunci.
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}

/** Dipanggil sekali. Audio baru hidup setelah sentuhan pertama. */
export function siapkanAudio(awalMuted: boolean) {
  muted = awalMuted;
  for (const e of ["pointerup", "touchend", "keydown"]) window.addEventListener(e, nyalakan, { passive: true, capture: true });
}
export function setMuted(v: boolean) {
  muted = v;
  if (master && ctx) master.gain.setTargetAtTime(v ? 0 : 0.5, ctx.currentTime, 0.02);
}

interface Nada { f: number; ke?: number; t?: number; lama: number; vol?: number; tipe?: OscillatorType }
function nada({ f, ke = f, t = 0, lama, vol = 0.2, tipe = "triangle" }: Nada) {
  if (!ctx || !master || muted || ctx.state !== "running") return;
  const mulai = ctx.currentTime + t;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipe;
  osc.frequency.setValueAtTime(f, mulai);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, ke), mulai + lama);
  g.gain.setValueAtTime(0.0001, mulai);
  g.gain.linearRampToValueAtTime(vol, mulai + Math.min(0.02, lama / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, mulai + lama);
  osc.connect(g).connect(master);
  osc.start(mulai);
  osc.stop(mulai + lama + 0.02);
}

const urut = (nadaNya: number[], jeda: number, o: Omit<Nada, "f">) => nadaNya.forEach((f, i) => nada({ ...o, f, t: (o.t ?? 0) + i * jeda }));

export const suara = {
  langkah: () => nada({ f: 150 + Math.random() * 50, ke: 80, lama: 0.05, vol: 0.06 }),
  pop: () => nada({ f: 380, ke: 760, lama: 0.09, vol: 0.18 }),
  boing: () => { nada({ f: 180, ke: 520, lama: 0.16, vol: 0.25 }); nada({ f: 520, ke: 240, t: 0.15, lama: 0.2, vol: 0.18 }); },
  katak: () => { nada({ f: 150, ke: 120, lama: 0.12, tipe: "sawtooth", vol: 0.12 }); nada({ f: 210, ke: 330, t: 0.14, lama: 0.2, tipe: "sawtooth", vol: 0.12 }); },
  kudanil: () => { nada({ f: 92, ke: 60, lama: 0.4, tipe: "sawtooth", vol: 0.13 }); nada({ f: 70, ke: 110, t: 0.42, lama: 0.25, tipe: "sawtooth", vol: 0.1 }); },
  kura: () => { nada({ f: 90, ke: 260, lama: 0.45, tipe: "square", vol: 0.05 }); nada({ f: 700, ke: 900, t: 0.45, lama: 0.09, vol: 0.12 }); nada({ f: 700, ke: 900, t: 0.57, lama: 0.12, vol: 0.12 }); },
  dengkur: (vol = 1) => { nada({ f: 72, ke: 95, lama: 0.9, tipe: "sawtooth", vol: 0.05 * vol }); nada({ f: 320, ke: 210, t: 1, lama: 0.6, tipe: "sine", vol: 0.03 * vol }); },
  koin: () => { nada({ f: 988, lama: 0.08, vol: 0.16 }); nada({ f: 1319, t: 0.08, lama: 0.35, vol: 0.16 }); },
  fanfare: () => urut([523, 659, 784, 1047], 0.11, { lama: 0.28, vol: 0.16 }),
  masukKoin: () => { nada({ f: 1400, ke: 700, lama: 0.08, vol: 0.14 }); nada({ f: 988, t: 0.16, lama: 0.09, vol: 0.16 }); nada({ f: 1319, t: 0.24, lama: 0.4, vol: 0.16 }); },
  awas: () => { nada({ f: 980, lama: 0.07, tipe: "square", vol: 0.05 }); nada({ f: 780, t: 0.09, lama: 0.07, tipe: "square", vol: 0.05 }); },
  ayam: () => urut([720, 900, 640, 860], 0.07, { ke: 420, lama: 0.09, tipe: "square", vol: 0.05 }),
  klik: () => nada({ f: 440, lama: 0.16, vol: 0.2 }),
  mulai: () => nada({ f: 880, lama: 0.5, vol: 0.22 }),
  boost: () => { nada({ f: 220, ke: 900, lama: 0.35, tipe: "sawtooth", vol: 0.07 }); nada({ f: 440, ke: 1200, lama: 0.3, vol: 0.08 }); },
  bentur: (k = 1) => nada({ f: 130, ke: 55, lama: 0.14, vol: 0.12 + 0.16 * k }),
  gandeng: () => urut([523, 784], 0.12, { lama: 0.25, vol: 0.14 }),
  lepas: () => urut([523, 392], 0.1, { lama: 0.16, vol: 0.1 }),
  duduk: () => nada({ f: 220, ke: 90, lama: 0.18, vol: 0.2 }),
  minum: () => urut([240, 280, 330], 0.13, { lama: 0.09, tipe: "sine", vol: 0.2 }),
  emote: [
    () => urut([660, 880], 0.09, { lama: 0.12, vol: 0.13 }),
    () => urut([523, 659, 880], 0.1, { lama: 0.2, tipe: "sine", vol: 0.16 }),
    () => urut([500, 560, 500, 560, 500], 0.09, { lama: 0.07, vol: 0.14 }),
    () => nada({ f: 300, ke: 130, lama: 0.35, tipe: "sawtooth", vol: 0.09 }),
    () => urut([440, 587], 0.13, { lama: 0.14, vol: 0.14 }),
    () => urut([440, 554, 659], 0.09, { lama: 0.14, vol: 0.14 }),
  ],
};

/** Musik lobby: petikan pelan empat akor, dijadwalkan sedikit demi sedikit. */
const AKOR = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 392]];
const POLA = [0, 2, 1, 3, 2, 1, 3, 2];
let musik = 0;
export function aturMusik(nyala: boolean) {
  clearInterval(musik);
  musik = 0;
  if (!nyala) return;
  let langkah = 0;
  musik = window.setInterval(() => {
    if (document.hidden) return;
    const a = AKOR[Math.floor(langkah / 16) % 4]!;
    const i = langkah % 16;
    if (i === 0 || i === 10) nada({ f: a[0]! / 2, lama: 0.9, tipe: "sine", vol: 0.07 });
    if (i % 2 === 0 || i === 7 || i === 13) nada({ f: a[POLA[i % 8]!]! * (i > 11 ? 2 : 1), lama: 0.45, vol: 0.028 });
    langkah++;
  }, 230);
}
