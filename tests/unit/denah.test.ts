import { describe, expect, it } from "vitest";
import { bacaKode } from "../../shared/room";
import { DUNIA, geser, HALANGAN, HIASAN, MUNCUL, nabrak, OBJEK } from "../../shared/world";

/** Semua titik yang bisa dicapai dengan berjalan dari tempat muncul, memakai aturan gerak yang sungguhan. */
function jelajah() {
  const L = 8;
  const kunci = (x: number, y: number) => `${Math.round(x)},${Math.round(y)}`;
  const mulai: { x: number; y: number } = { ...MUNCUL[0] };
  const sudah = new Map([[kunci(mulai.x, mulai.y), mulai]]);
  const antre = [mulai];
  while (antre.length) {
    const p = antre.pop()!;
    for (const [dx, dy] of [[L, 0], [-L, 0], [0, L], [0, -L]]) {
      const q = geser(p.x, p.y, dx!, dy!);
      const k = kunci(q.x, q.y);
      if (!sudah.has(k)) { sudah.set(k, q); antre.push(q); }
    }
  }
  return [...sudah.values()];
}

describe("denah lobby", () => {
  const titik = jelajah();
  const petak = new Set(titik.map((p) => `${Math.floor(p.x / 24)},${Math.floor(p.y / 24)}`));
  it("semua mesin, sofa, cermin, papan skor, foto, dan mesin minuman bisa dicapai dari pintu", () => {
    for (const o of OBJEK) {
      const [x, y] = [o.x + o.berdiri.x, o.y + o.berdiri.y];
      expect(nabrak(x, y), `${o.id} tertutup benda lain`).toBe(false);
      expect(Math.min(...titik.map((p) => Math.hypot(p.x - x, p.y - y))), o.id).toBeLessThan(12);
    }
  });
  it("tidak ada celah yang mengurung: semua lantai kosong saling terhubung", () => {
    for (let x = 32; x < DUNIA.w - 28; x += 24) for (let y = DUNIA.dinding + 20; y < DUNIA.h - 20; y += 24) {
      if (nabrak(x, y)) continue;
      const [a, b] = [Math.floor(x / 24), Math.floor(y / 24)];
      expect([-1, 0, 1].some((i) => [-1, 0, 1].some((j) => petak.has(`${a + i},${b + j}`))), `${x},${y} tidak terjangkau`).toBe(true);
    }
  });
  it("alas benda tidak saling tumpuk dan tidak keluar ruangan", () => {
    for (const [i, a] of HALANGAN.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(DUNIA.w);
      expect(a.y + a.h).toBeLessThanOrEqual(DUNIA.h);
      for (const b of HALANGAN.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, JSON.stringify([a, b])).toBe(false);
    }
    expect(HALANGAN).toHaveLength(OBJEK.filter((o) => o.alas).length + HIASAN.length);
  });
  it("lantai kosong tidak lebih luas dari dua kali lebar mesin", () => {
    // Kotak kosong terbesar, dihitung dari gambarnya: mesin sekitar 260 x 230, benda lain sesuai alasnya ditambah tingginya.
    const isi = [...OBJEK.filter((o) => o.alas).map((o) => ({ x: o.x, y: o.y, w: o.jenis === "mesin" ? 250 : o.alas!.w, h: 150 })), ...HIASAN.map((h) => ({ x: h.x, y: h.y, w: h.alas.w, h: 90 })), { x: MUNCUL[0].x + 50, y: 880, w: 280, h: 92 }];
    let besar = 0;
    for (let x = 0; x < DUNIA.w; x += 16) for (let y = DUNIA.dinding; y < DUNIA.h; y += 16) for (let s = besar + 16; x + s <= DUNIA.w && y + s <= DUNIA.h; s += 16) {
      if (isi.some((b) => b.x - b.w / 2 < x + s && x < b.x + b.w / 2 && b.y - b.h < y + s && y < b.y)) break;
      besar = s;
    }
    expect(besar).toBeLessThanOrEqual(500);
  });
});

describe("kode room", () => {
  const K = "ABCDEFGH23";
  it.each([K, ` ${K.toLowerCase()} `, "abcde fgh23", "ABCDE-FGH23", `https://main.sepermainan.workers.dev/?room=${K}`, `Main bareng yuk di Sepermainan! http://localhost:5173/?room=${K.toLowerCase()}&debug=1`])("membaca %s", (t) => expect(bacaKode(t)).toEqual({ room: K, foto: false }));
  it("mengenali link photobooth", () => expect(bacaKode(`Foto bareng yuk! https://x.dev/?room=${K}&ke=foto`)).toEqual({ room: K, foto: true }));
  it.each(["", "ABC", "ABCDEFGH2", "ABCDEFGH234", "ABCDEFGHI0", "https://x.dev/", "https://x.dev/?room=ABC", "https://x.dev/?room=%E0%A4%A"])("menolak %s", (t) => expect(bacaKode(t)).toBeNull());
});
