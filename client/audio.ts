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

export const suara = {
  langkah: () => nada({ f: 150 + Math.random() * 50, ke: 80, lama: 0.05, vol: 0.06 }),
  pop: () => nada({ f: 380, ke: 760, lama: 0.09, vol: 0.18 }),
  boing: () => { nada({ f: 180, ke: 520, lama: 0.16, vol: 0.25 }); nada({ f: 520, ke: 240, t: 0.15, lama: 0.2, vol: 0.18 }); },
  katak: () => { nada({ f: 150, ke: 120, lama: 0.12, tipe: "sawtooth", vol: 0.12 }); nada({ f: 210, ke: 330, t: 0.14, lama: 0.2, tipe: "sawtooth", vol: 0.12 }); },
  dengkur: () => { nada({ f: 72, ke: 95, lama: 0.9, tipe: "sawtooth", vol: 0.05 }); nada({ f: 320, ke: 210, t: 1, lama: 0.6, tipe: "sine", vol: 0.03 }); },
};
