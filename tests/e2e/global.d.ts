type Kd = { lobby: { aku: { x: number; y: number; pindah(x: number, y: number, a: string, j: boolean): void }; dia: { x: number; y: number } | null; events: { on(e: string, f: () => void): void; off(e: string, f: () => void): void } }; net: { putusSebentar(ms: number): void; status: string; on(t: "pemain", f: (m: { p: { profile: { look: { jenis: string; kepala: string } } } | null }) => void): void } };
type PesertaUji = { id: string; kart: Record<string, unknown> };
type V3 = [number, number, number];
type Balap = { otomatis: boolean; cepat: number; beku: boolean; sudut: { dari: V3; ke: V3 } | null; renderer: { info: { memory: { geometries: number } } }; r: { waktu: number; jalur: { titik(s: number, d: number): { x: number; y: number; z: number; arah: number }; proyeksi(x: number, z: number): unknown }; peserta: PesertaUji[]; tempuh(p: PesertaUji): number } };
interface Window { __kd: Kd; __balap?: Balap }
