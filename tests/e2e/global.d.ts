type Kd = { lobby: { aku: { x: number; y: number }; dia: { x: number; y: number } | null; events: { on(e: string, f: () => void): void; off(e: string, f: () => void): void } }; net: { putusSebentar(ms: number): void; status: string; on(t: "pemain", f: (m: { p: { profile: { look: { jenis: string; kepala: string } } } | null }) => void): void } };
interface Window { __kd: Kd }
