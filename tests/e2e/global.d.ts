type Kd = { lobby: { aku: { x: number; y: number; pindah(x: number, y: number, a: string, j: boolean): void }; dia: { x: number; y: number } | null; events: { on(e: string, f: () => void): void; off(e: string, f: () => void): void } }; net: { putusSebentar(ms: number): void; status: string; on(t: "pemain", f: (m: { p: { profile: { look: { jenis: string; kepala: string } } } | null }) => void): void } };
type PesertaUji = { id: string };
type Balap = { otomatis: boolean; cepat: number; renderer: { info: { memory: { geometries: number } } }; r: { waktu: number; peserta: PesertaUji[]; tempuh(p: PesertaUji): number } };
interface Window { __kd: Kd; __balap?: Balap }
