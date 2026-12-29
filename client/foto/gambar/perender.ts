import { type CahayaLatar, melayang, type Orang } from "../adegan";
import type { MukaTerukur } from "../otak/potong";

/**
 * Satu-satunya pelukis adegan. Preview, frame kecil, dan PNG akhir semuanya lewat sini,
 * jadi yang terlihat di layar sama dengan yang tercetak.
 */
const VS = `#version 300 es
uniform float uBalik; out vec2 v;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = vec2(p.x, mix(p.y, 1.0 - p.y, uBalik)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const KEPALA = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
`;
/** Tepi mask 256 piksel ditarik ke tepi warna di gambar aslinya. */
const FS_HALUS = `${KEPALA}uniform sampler2D uA, uM; uniform float uPaket;
vec3 warna(vec2 p){ return uPaket > 0.5 ? texture(uA, vec2(p.x, p.y * 0.5)).rgb : texture(uA, p).rgb; }
float mask(vec2 p){ return uPaket > 0.5 ? clamp((texture(uA, vec2(p.x, 0.5 + clamp(p.y, 0.003, 0.997) * 0.5)).g - 0.05) / 0.9, 0.0, 1.0) : texture(uM, p).r; }
void main(){
  if (uPaket > 0.5) { o = vec4(mask(v)); return; }
  // Sebagian besar piksel jelas orang atau jelas latar. Hitungan yang mahal hanya untuk yang dekat tepi.
  vec2 r = vec2(2.6 / 256.0); float m0 = mask(v), m1 = mask(v + r), m2 = mask(v - r), m3 = mask(v + vec2(r.x, -r.y)), m4 = mask(v + vec2(-r.x, r.y));
  if (max(max(max(m1, m2), max(m3, m4)), m0) - min(min(min(m1, m2), min(m3, m4)), m0) < 0.03) { o = vec4(smoothstep(0.3, 0.7, m0)); return; }
  vec3 c = warna(v); float n = 0.0, b = 0.0, lo = 1.0, hi = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 q = v + vec2(x, y) * vec2(1.15 / 256.0);
    float m = mask(q); vec3 d = warna(q) - c;
    float w = exp(-float(x * x + y * y) * 0.22 - dot(d, d) * 70.0);
    n += w * m; b += w; lo = min(lo, m); hi = max(hi, m);
  }
  float a = n / max(b, 1e-4);
  o = vec4(hi - lo < 0.04 ? smoothstep(0.3, 0.7, a) : smoothstep(0.2, 0.86, a));
}`;
const FS_PISAH = `${KEPALA}uniform sampler2D uA, uM; uniform float uPaket, uSisi;
void main(){ vec3 c = texture(uA, uPaket > 0.5 ? vec2(v.x, v.y * 0.5) : v).rgb; float a = texture(uM, v).r; if (uSisi > 0.5) a = 1.0 - a; o = vec4(c * a, a); }`;
const FS_BLUR = `${KEPALA}uniform sampler2D uA; uniform vec2 uLangkah;
void main(){ vec4 s = texture(uA, v) * 0.227; s += (texture(uA, v + uLangkah * 1.385) + texture(uA, v - uLangkah * 1.385)) * 0.316; s += (texture(uA, v + uLangkah * 3.231) + texture(uA, v - uLangkah * 3.231)) * 0.0703; o = s; }`;
/** Warna latar lama yang tercampur di pinggir rambut diganti warna orangnya sendiri. */
const FS_BERSIH = `${KEPALA}uniform sampler2D uA, uM, uD, uL; uniform float uPaket;
void main(){ vec3 c = texture(uA, uPaket > 0.5 ? vec2(v.x, v.y * 0.5) : v).rgb; float a = texture(uM, v).r; vec4 d = texture(uD, v), l = texture(uL, v);
  vec3 D = d.rgb / max(d.a, 0.004), L = l.rgb / max(l.a, 0.004);
  vec3 F = clamp(D + a * (c - a * D - (1.0 - a) * L), 0.0, 1.0);
  F = d.a < 0.02 ? c : F; o = vec4(mix(F, c, smoothstep(0.92, 1.0, a)), a); }`;
const FS_GABUNG = `${KEPALA}uniform sampler2D uA, uM; uniform float uUtuh; void main(){ o = vec4(texture(uA, v).rgb, uUtuh > 0.5 ? 1.0 : texture(uM, v).r); }`;
const FS_ALFA = `${KEPALA}uniform sampler2D uA; void main(){ o = vec4(texture(uA, v).a); }`;
/** Latar menutupi area cetak. Di luar area, gambarnya dicerminkan. */
const FS_LATAR = `${KEPALA}uniform sampler2D uA; uniform vec4 uArea; uniform float uAspek, uAspekLatar, uBuram;
void main(){ vec2 p = (v - uArea.xy) / uArea.zw; float t = max(1.0, uAspek / uAspekLatar);
  vec2 q = vec2((p.x - 0.5) * uAspek / (uAspekLatar * t) + 0.5, (p.y - 0.5) / t + 0.5); o = texture(uA, q, uBuram); }`;
const FS_LAPIS = `${KEPALA}uniform sampler2D uA; void main(){ o = texture(uA, v); }`;
const FS_REDUP = `${KEPALA}uniform vec4 uArea; uniform float uRedup, uSudut; uniform vec2 uUkuran;
void main(){ vec2 p = (v - uArea.xy - uArea.zw * 0.5) * uUkuran; vec2 s = uArea.zw * uUkuran * 0.5; vec2 d = abs(p) - s + uSudut; float j = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uSudut;
  o = vec4(vec3(0.086, 0.188, 0.239) * 1.0, 1.0) * uRedup * smoothstep(-0.5, 0.5, j); }`;
const ORANG = `uniform vec4 uArea; uniform vec4 uLetak; uniform float uAspek, uSumber; uniform vec2 uCermin; uniform vec4 uPotong; uniform float uPusat, uGeserAlfa;
vec2 keSumber(vec2 s){ vec2 p = (s - uArea.xy) / uArea.zw; p.x *= uAspek; vec2 q = vec2((p.x - uAspek * 0.5 - uLetak.x) / (uLetak.z * uSumber), (p.y - 0.5 - uLetak.y) / uLetak.z) + 0.5;
  return vec2(uCermin.x > 0.5 ? 1.0 - q.x : q.x, uCermin.y > 0.5 ? 1.0 - q.y : q.y); }
float bingkai(vec2 q){ if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
  // Badan yang terpotong tepi kamera diberi ujung melengkung yang memudar, jadi tidak pernah terlihat garis lurus.
  float x = (q.x - uPusat) * uSumber; float b = 0.03 + 0.34 * x * x;
  float a = mix(1.0, smoothstep(b, b + 0.09, 1.0 - q.y), uPotong.z);
  a *= mix(1.0, smoothstep(0.0, 0.07, q.x), uPotong.x) * mix(1.0, smoothstep(0.0, 0.07, 1.0 - q.x), uPotong.y); return a; }
float geser(float a){ return uGeserAlfa == 0.0 ? a : clamp(uGeserAlfa > 0.0 ? smoothstep(0.0, 1.0 - uGeserAlfa * 0.75, a) : smoothstep(-uGeserAlfa * 0.8, 1.0, a), 0.0, 1.0); }
`;
const FS_BAYANG = `${KEPALA}${ORANG}uniform sampler2D uA; uniform vec3 uTinta; uniform float uKuat, uBahu; uniform vec2 uGeser;
void main(){ vec2 q = keSumber(v - uGeser); vec2 t = clamp(q, 0.0, 1.0); float a = texture(uA, t).r * smoothstep(-0.05, 0.0, q.x) * smoothstep(-0.05, 0.0, 1.0 - q.x) * smoothstep(-0.05, 0.0, q.y); if (q.y > 1.0) a *= uPotong.z > 0.0 ? 0.0 : 1.0; a *= mix(1.0, smoothstep(0.0, 0.16, 1.0 - q.y), uPotong.z);
  // Di sekitar kepala bayangannya hampir tidak ada, supaya tidak ada kabut abu-abu di pinggir rambut.
  o = vec4(uTinta, 1.0) * a * uKuat * mix(0.12, 1.0, smoothstep(uBahu - 0.12, uBahu + 0.3, q.y)); }`;
const FS_NYALA = `${KEPALA}${ORANG}uniform sampler2D uA; uniform vec4 uNyala; uniform vec2 uBelah;
void main(){ vec2 q = keSumber(v); if (q.x < -0.05 || q.x > 1.05 || q.y < -0.05 || q.y > 1.0) discard; float a = texture(uA, clamp(q, 0.0, 1.0)).r; float s = uBelah.y == 0.0 ? 1.0 : smoothstep(-0.03, 0.03, (q.x - uBelah.x) * uBelah.y);
  a = smoothstep(0.03, 0.42, a) * s * uNyala.a; o = vec4(uNyala.rgb * a, a); }`;
/** Orangnya: setelan, cahaya latar, dan penjaga muka. */
const FS_ORANG = `${KEPALA}${ORANG}uniform sampler2D uA; uniform vec4 uMuka[2]; uniform int uJumlah; uniform vec2 uGain; uniform vec3 uSetel; uniform vec3 uWarna; uniform vec4 uCahaya; uniform float uUtuh; uniform vec2 uPiksel;
vec3 kurva(vec3 c, float g){ return g * c / (1.0 + (g - 1.0) * c); }
void main(){ vec2 q = keSumber(v); float bk = bingkai(q); if (bk <= 0.0) discard;
  vec4 t = texture(uA, q); float a = uUtuh > 0.5 ? (q.x < 0.0 ? 0.0 : 1.0) : geser(t.a) * bk; if (a <= 0.002) discard;
  vec3 c = t.rgb;
  // Tiap muka punya gain sendiri. Di antara dua muka nilainya berubah pelan-pelan.
  float g = 1.0, jaga = 0.0;
  if (uJumlah > 0) { vec2 d0 = (q - uMuka[0].xy) / uMuka[0].zw; float e0 = dot(d0, d0); jaga = exp(-e0 * 0.42); g = uGain.x;
    if (uJumlah > 1) { vec2 d1 = (q - uMuka[1].xy) / uMuka[1].zw; float e1 = dot(d1, d1); jaga = max(jaga, exp(-e1 * 0.42));
      float w = smoothstep(-0.5, 0.5, (length((q - uMuka[0].xy) * vec2(uSumber, 1.0)) - length((q - uMuka[1].xy) * vec2(uSumber, 1.0))) / max(0.05, length((uMuka[0].xy - uMuka[1].xy) * vec2(uSumber, 1.0)))); g = mix(uGain.x, uGain.y, w); } }
  c = kurva(c, g * exp2(uSetel.x * 1.5));
  float l = luma(c); c = clamp(mix(vec3(0.45), c, 1.0 + uSetel.y * (uSetel.y > 0.0 ? 0.55 : 0.6)), 0.0, 1.0);
  vec3 h = vec3(1.0 + 0.2 * uSetel.z, 1.0 + 0.015 * uSetel.z, 1.0 - 0.24 * uSetel.z); h /= luma(h); c = clamp(c * h, 0.0, 1.0);
  vec3 bersih = c;
  // Samakan dengan latar. Rona latar dinormalkan dulu, jadi mewarnai tanpa menggelapkan.
  float k = uCahaya.w; vec3 rona = uWarna / max(0.05, luma(uWarna));
  float badan = 1.0 - jaga;
  c *= mix(vec3(1.0), rona, k * (0.10 + 0.55 * badan));
  c *= mix(1.0, mix(0.72, 1.06, uCahaya.z), k * badan);
  vec2 arah = uCahaya.xy;
  float sisi = dot((q - vec2(uPusat, 0.45)) * vec2(uSumber, 1.0), arah);
  c *= 1.0 + clamp(sisi, -0.6, 0.6) * 0.55 * k * (0.25 + 0.75 * badan);
  if (uUtuh < 0.5) { float tepi = clamp(t.a - texture(uA, q + arah * vec2(0.012 / uSumber, 0.012)).a, 0.0, 1.0); c += uWarna * tepi * k * 0.75 * (0.35 + 0.65 * badan); }
  c = clamp(c, 0.0, 1.0);
  // Penjaga muka: terangnya tidak boleh turun, dan warnanya tetap dekat warna kulit asli.
  float la = luma(bersih), lb = max(luma(c), 0.001);
  vec3 aman = mix(c, c * max(1.0, la / lb), jaga);
  aman = mix(aman, bersih, jaga * 0.45);
  o = vec4(clamp(aman, 0.0, 1.0) * a, a); }`;

type Uniform = number | readonly number[];
interface Program { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }
interface RT { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number }
export interface Area { x: number; y: number; w: number; h: number }

/** Gambar satu orang di GPU, sudah terpotong dan warnanya sudah bersih. */
export interface Sumber { w: number; h: number; jadi: RT | null; samar: RT | null; dekat: RT | null; mentah: { warna: WebGLTexture; mask: WebGLTexture; rt: RT[] } | null; utuh: boolean; muka: readonly MukaTerukur[] }
export interface LatarGL { belakang: WebGLTexture; tengah: WebGLTexture | null; depan: WebGLTexture | null; aspek: number; cahaya: CahayaLatar }
export interface OrangGL { sumber: Sumber; orang: Orang; /** Kilau di garis luar saat kena efek. */ nyala?: { warna: readonly [number, number, number]; kuat: number; /** Batas dan sisi, kalau satu sumber berisi dua orang. */ belah?: readonly [number, number] } | null }
export interface AdeganGL {
  latar: LatarGL | null;
  /** Dari belakang ke depan. */ orang: OrangGL[];
  hapusLatar: boolean;
  efekBelakang?: HTMLCanvasElement | OffscreenCanvas | null;
  efekDepan?: HTMLCanvasElement | OffscreenCanvas | null;
}
const SATU: Area = { x: 0, y: 0, w: 1, h: 1 };

export class Perender {
  readonly gl: WebGL2RenderingContext;
  private prog = new Map<string, Program>();
  private rtCetak: RT | null = null;
  private efekTex: [WebGLTexture, WebGLTexture];
  private milik = new Set<WebGLTexture>();
  mati = false;

  constructor(readonly kanvas: HTMLCanvasElement) {
    const gl = kanvas.getContext("webgl2", { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 tidak tersedia");
    this.gl = gl;
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.efekTex = [this.tekstur(), this.tekstur()];
  }

  // ---- Dasar WebGL ----
  private program(nama: string, fs: string): Program {
    const ada = this.prog.get(nama);
    if (ada) return ada;
    const { gl } = this;
    const p = gl.createProgram()!;
    for (const [jenis, isi] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(jenis)!;
      gl.shaderSource(s, isi);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${nama}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${nama}: ${gl.getProgramInfoLog(p)}`);
    const baru = { p, u: new Map() };
    this.prog.set(nama, baru);
    return baru;
  }
  private jalankan(nama: string, fs: string, ke: RT | null, tex: Record<string, WebGLTexture>, u: Record<string, Uniform>, campur = false) {
    const { gl } = this;
    const P = this.program(nama, fs);
    gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ke?.fb ?? null);
    gl.viewport(0, 0, ke?.w ?? this.kanvas.width, ke?.h ?? this.kanvas.height);
    if (campur) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
    const lok = (n: string) => { let l = P.u.get(n); if (l === undefined) { l = gl.getUniformLocation(P.p, n); P.u.set(n, l); } return l; };
    gl.uniform1f(lok("uBalik"), ke ? 0 : 1);
    let i = 0;
    for (const [n, t] of Object.entries(tex)) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(lok(n), i++); }
    for (const [n, x] of Object.entries(u)) {
      if (n === "uJumlah") gl.uniform1i(lok(n), x as number);
      else if (n === "uMuka") gl.uniform4fv(lok("uMuka[0]") ?? lok(n), x as number[]);
      else if (typeof x === "number") gl.uniform1f(lok(n), x);
      else if (x.length === 2) gl.uniform2f(lok(n), x[0]!, x[1]!);
      else if (x.length === 3) gl.uniform3f(lok(n), x[0]!, x[1]!, x[2]!);
      else gl.uniform4f(lok(n), x[0]!, x[1]!, x[2]!, x[3]!);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private tekstur(): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture()!;
    this.milik.add(t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  private hapusTekstur(t: WebGLTexture | null | undefined) { if (t) { this.milik.delete(t); this.gl.deleteTexture(t); } }
  private rt(w: number, h: number, lama?: RT | null): RT {
    if (lama && lama.w === w && lama.h === h) return lama;
    this.hapusRt(lama);
    const { gl } = this;
    const tex = this.tekstur();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  private hapusRt(r: RT | null | undefined) { if (r) { this.hapusTekstur(r.tex); this.gl.deleteFramebuffer(r.fb); } }
  private isi(t: WebGLTexture, g: TexImageSource, tembus = false) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, tembus);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  // ---- Sumber gambar orang ----
  sumber(): Sumber { return { w: 16, h: 9, jadi: null, samar: null, dekat: null, mentah: null, utuh: false, muka: [] }; }
  /** Frame kamera dan mask kecilnya. Atau satu video berisi gambar di atas dan mask di bawah (`paket`). */
  aturMentah(s: Sumber, g: TexImageSource, w: number, h: number, mask: Uint8Array | null, paket = false) {
    if (this.mati) return;
    const { gl } = this;
    s.w = w;
    s.h = h;
    const m = (s.mentah ??= { warna: this.tekstur(), mask: this.tekstur(), rt: [] });
    this.isi(m.warna, g);
    s.utuh = !paket && mask === null;
    if (mask) {
      gl.bindTexture(gl.TEXTURE_2D, m.mask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, mask);
    }
    s.jadi = this.rt(w, h, s.jadi);
    if (s.utuh) { this.jalankan("gabung", FS_GABUNG, s.jadi, { uA: m.warna, uM: m.mask }, { uUtuh: 1 }); return this.samarkan(s); }
    const P = paket ? 1 : 0;
    const q = [Math.max(8, Math.round(w / 4)), Math.max(8, Math.round(h / 4))] as const;
    const R = m.rt;
    R[0] = this.rt(w, h, R[0]);
    for (let i = 1; i < 4; i++) R[i] = this.rt(q[0], q[1], R[i]);
    this.jalankan("halus", FS_HALUS, R[0], { uA: m.warna, uM: m.mask }, { uPaket: P });
    for (const [i, sisi] of [[1, 0], [2, 1]] as const) {
      this.jalankan("pisah", FS_PISAH, R[i]!, { uA: m.warna, uM: R[0].tex }, { uPaket: P, uSisi: sisi });
      for (const l of [1, 2.4]) {
        this.jalankan("blur", FS_BLUR, R[3]!, { uA: R[i]!.tex }, { uLangkah: [l / q[0], 0] });
        this.jalankan("blur", FS_BLUR, R[i]!, { uA: R[3]!.tex }, { uLangkah: [0, l / q[1]] });
      }
    }
    this.jalankan("bersih", FS_BERSIH, s.jadi, { uA: m.warna, uM: R[0].tex, uD: R[1]!.tex, uL: R[2]!.tex }, { uPaket: P });
    this.samarkan(s);
  }
  /** Potongan foto yang sudah matang: warna dan alfa terpisah. */
  aturMatang(s: Sumber, warna: TexImageSource, alfa: TexImageSource | null, w: number, h: number) {
    if (this.mati) return;
    const [a, b] = [this.tekstur(), this.tekstur()];
    this.isi(a, warna);
    if (alfa) this.isi(b, alfa);
    s.w = w;
    s.h = h;
    s.utuh = alfa === null;
    s.jadi = this.rt(w, h, s.jadi);
    this.jalankan("gabung", FS_GABUNG, s.jadi, { uA: a, uM: b }, { uUtuh: alfa ? 0 : 1 });
    this.hapusTekstur(a);
    this.hapusTekstur(b);
    this.samarkan(s);
  }
  /** Alfa yang diburamkan, untuk bayangan dan kilau di sekeliling badan. */
  private samarkan(s: Sumber) {
    const w = 160;
    const h = Math.max(8, Math.round((160 * s.h) / s.w));
    s.dekat = this.rt(w, h, s.dekat);
    s.samar = this.rt(w, h, s.samar);
    const bantu = (this.bantu = this.rt(w, h, this.bantu));
    this.jalankan("alfa", FS_ALFA, s.dekat, { uA: s.jadi!.tex }, {});
    const blur = (dari: RT, ke: RT, l: number) => {
      this.jalankan("blur", FS_BLUR, bantu, { uA: dari.tex }, { uLangkah: [l / w, 0] });
      this.jalankan("blur", FS_BLUR, ke, { uA: bantu.tex }, { uLangkah: [0, l / h] });
    };
    blur(s.dekat, s.dekat, 1);
    blur(s.dekat, s.samar, 2);
    blur(s.samar, s.samar, 3);
  }
  private bantu: RT | null = null;
  private diam: { rt: RT; latar: LatarGL; kunci: string } | null = null;
  buangSumber(s: Sumber) {
    for (const r of [s.jadi, s.samar, s.dekat, ...(s.mentah?.rt ?? [])]) this.hapusRt(r);
    this.hapusTekstur(s.mentah?.warna);
    this.hapusTekstur(s.mentah?.mask);
    s.jadi = s.samar = s.dekat = s.mentah = null;
  }

  // ---- Latar ----
  latar(lapis: { belakang: TexImageSource; tengah?: TexImageSource | null; depan?: TexImageSource | null }, aspek: number, cahaya: CahayaLatar): LatarGL {
    const { gl } = this;
    const buat = (g: TexImageSource | null | undefined) => {
      if (!g) return null;
      const t = this.tekstur();
      this.isi(t, g, true);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      return t;
    };
    return { belakang: buat(lapis.belakang)!, tengah: buat(lapis.tengah), depan: buat(lapis.depan), aspek, cahaya };
  }
  buangLatar(l: LatarGL | null) { if (l) for (const t of [l.belakang, l.tengah, l.depan]) this.hapusTekstur(t); }

  // ---- Melukis ----
  /** `area` dalam pecahan kanvas. `luar` 0 sampai 1: seberapa gelap bagian di luar area cetak. */
  private lukis(ke: RT | null, area: Area, a: AdeganGL, luar: number) {
    if (this.mati) return;
    const { gl } = this;
    const W = ke?.w ?? this.kanvas.width;
    const H = ke?.h ?? this.kanvas.height;
    const aspek = (area.w * W) / (area.h * H);
    const A = [area.x, area.y, area.w, area.h];
    gl.bindFramebuffer(gl.FRAMEBUFFER, ke?.fb ?? null);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0.086, 0.188, 0.239, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const L = a.latar;
    const latar = (t: WebGLTexture | null, buram: number) => { if (t && L) this.jalankan("latar", FS_LATAR, ke, { uA: t }, { uArea: A, uAspek: aspek, uAspekLatar: L.aspek, uBuram: buram }, true); };
    // Latar sedikit lebih lembut daripada orangnya. Di preview, dua lapis ini tidak berubah, jadi cukup dilukis sekali lalu disalin.
    if (ke || !L) { latar(L?.belakang ?? null, 0.9); latar(L?.tengah ?? null, 0.45); } else {
      const kunci = `${W}x${H}/${A.join()}`;
      if (this.diam?.latar !== L || this.diam.kunci !== kunci) {
        const rt = this.rt(W, H, this.diam?.rt);
        for (const [t, buram] of [[L.belakang, 0.9], [L.tengah, 0.45]] as const) if (t) this.jalankan("latar", FS_LATAR, rt, { uA: t }, { uArea: A, uAspek: aspek, uAspekLatar: L.aspek, uBuram: buram }, t !== L.belakang);
        this.diam = { rt, latar: L, kunci };
      }
      this.jalankan("lapis", FS_LAPIS, ke, { uA: this.diam.rt.tex }, {});
    }
    this.efek(ke, a.efekBelakang, 0);
    const c = L?.cahaya ?? { arah: [0, -1] as [number, number], warna: [1, 1, 1] as [number, number, number], terang: 0.8 };
    for (const x of a.orang) {
      const { sumber: s, orang: o } = x;
      if (!s.jadi || !s.samar) continue;
      // Foto yang sudah jadi mengikuti keadaan saat dijepret, jadi hanya kamera langsung yang melihat saklar ini.
      const utuh = s.utuh || (!a.hapusLatar && s.mentah !== null);
      const sb = s.w / s.h;
      const kiri = aspek / 2 + o.letak.x - (o.letak.z * sb) / 2;
      const kanan = kiri + o.letak.z * sb;
      const samping = [Math.min(1, Math.max(0, kiri / 0.04)), Math.min(1, Math.max(0, (aspek - kanan) / 0.04))];
      if (o.mirror) samping.reverse();
      const pusat = s.muka.length ? s.muka.reduce((n, m) => n + m.x + m.w / 2, 0) / s.muka.length : 0.5;
      const dasar: Record<string, Uniform> = {
        uArea: A, uLetak: [o.letak.x, o.letak.y, o.letak.z, 0], uAspek: aspek, uSumber: sb, uCermin: [o.mirror ? 1 : 0, o.jungkir ? 1 : 0],
        uPotong: utuh ? [0, 0, 0, 0] : [samping[0]!, samping[1]!, Math.min(1, melayang(o) / 0.05), 0], uPusat: pusat, uGeserAlfa: utuh ? 0 : o.setelan.tepi,
      };
      if (!utuh) {
        const g = 0.022 * o.letak.z;
        this.jalankan("bayang", FS_BAYANG, ke, { uA: s.samar.tex }, { ...dasar, uTinta: [0.05 * c.warna[0], 0.07 * c.warna[1], 0.12 * c.warna[2]], uKuat: 0.4, uBahu: s.muka.length ? Math.max(...s.muka.map((m) => m.y + m.h)) : 0.45, uGeser: [((-c.arah[0] * g) / aspek) * area.w, Math.max(0.2, -c.arah[1]) * g * area.h] }, true);
        if (x.nyala && x.nyala.kuat > 0) this.jalankan("nyala", FS_NYALA, ke, { uA: s.dekat!.tex }, { ...dasar, uNyala: [...x.nyala.warna, x.nyala.kuat], uBelah: x.nyala.belah ?? [0, 0] }, true);
      }
      const m = s.muka;
      const kotak = (i: number) => (m[i] ? [m[i]!.x + m[i]!.w / 2, m[i]!.y + m[i]!.h * 0.46, m[i]!.w * 0.62, m[i]!.h * 0.72] : [0.5, 0.4, 0.2, 0.3]);
      this.jalankan("orang", FS_ORANG, ke, { uA: utuh && s.mentah ? s.mentah.warna : s.jadi.tex }, {
        ...dasar, uMuka: [...kotak(0), ...kotak(1)], uJumlah: Math.min(2, m.length), uGain: o.gain, uSetel: [o.setelan.terang, o.setelan.kontras, o.setelan.hangat],
        uWarna: c.warna, uCahaya: [c.arah[0] * (o.mirror ? -1 : 1), c.arah[1] * (o.jungkir ? -1 : 1), c.terang, a.latar && !utuh ? o.samakan : 0], uUtuh: utuh ? 1 : 0, uPiksel: [1 / s.w, 1 / s.h],
      }, true);
    }
    latar(L?.depan ?? null, 0.2);
    this.efek(ke, a.efekDepan, 1);
    if (luar > 0) this.jalankan("redup", FS_REDUP, ke, {}, { uArea: A, uRedup: luar, uSudut: 6, uUkuran: [W, H] }, true);
  }
  private efek(ke: RT | null, k: HTMLCanvasElement | OffscreenCanvas | null | undefined, i: 0 | 1) {
    if (!k) return;
    this.isi(this.efekTex[i], k, true);
    this.jalankan("lapis", FS_LAPIS, ke, { uA: this.efekTex[i] }, {}, true);
  }
  preview(area: Area, a: AdeganGL, luar = 0.62) { this.lukis(null, area, a, luar); }
  /** Lukis satu foto di ukuran cetak. Hasilnya ImageData, tanpa menyentuh preview yang sedang tampil. */
  cetak(w: number, h: number, a: AdeganGL): ImageData {
    this.rtCetak = this.rt(w, h, this.rtCetak);
    this.lukis(this.rtCetak, SATU, a, 0);
    const px = new Uint8ClampedArray(w * h * 4);
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rtCetak.fb);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return new ImageData(px, w, h);
  }
  buang() {
    if (this.mati) return;
    this.mati = true;
    const { gl } = this;
    for (const t of this.milik) gl.deleteTexture(t);
    for (const { p } of this.prog.values()) gl.deleteProgram(p);
    this.milik.clear();
    this.prog.clear();
    // Konteksnya langsung dilepas, tidak menunggu dibersihkan browser.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.kanvas.width = this.kanvas.height = 1;
  }
}
