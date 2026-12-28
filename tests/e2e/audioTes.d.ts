type HitungSuara = { sekali: number; loop: number; total: number; tetap: number; buffer: number };
type UkurRamai = { puncakDb: number; kerasDb: number; mentok: number; tekuk: number; bersamaan: number; batas: number };
interface Window {
  __audio: { ctx: AudioContext | null; pilihan: { bisu: boolean; volume: Record<string, number> }; hitung(): HitungSuara; sisaBank(n: string): number; musikKini: string | null; onEmit: ((nama: string, main: boolean, t: number) => void) | null; emit(n: string, o?: object): boolean };
  __ramai: () => Promise<{ renderRamai(o?: { batas?: number; tanpaLimiter?: boolean }): Promise<{ hasil: { nama: string; main: boolean; tingkat: number }[]; ukur: UkurRamai; kiri: Float32Array; kanan: Float32Array; sr: number }>; jadiWav(a: Float32Array, b: Float32Array, sr: number): Uint8Array }>;
}
