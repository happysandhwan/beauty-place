/**
 * The nail-art painter. Every design in the catalog is a small drawing program run against this pen.
 * It paints in nail space, measured in half-widths of the nail: x runs -1 (left edge) to 1 (right edge),
 * y runs up from the cuticle (0) to the free edge (L). The real outline of the nail it is painting for
 * (its shape and length) comes in as an ArtFrame, so tips, bands and placements follow that nail.
 *
 * Four layers come out, and the nail shader reads all of them:
 *   colour  RGBA (alpha = art coverage)
 *   metal   how metallic the art is (gold leaf, chrome lines)
 *   glitter where sparkle flakes sit, and how many
 *   height  raised relief (gel bubbles, sculpted chrome, 3D gel); turned into a normal map in the shader
 *   bare    polish removed, for negative space designs
 * Client only: it needs a canvas.
 */

export type Pt = [number, number];
export interface ArtFrame {
  /** free edge height in half-widths */
  L: number;
  /** end of the nail bed (the smile line of a natural nail) */
  bed: number;
  /** the free edge, left to right */
  tip: Pt[];
  /** the cuticle edge, left to right */
  cut: Pt[];
  /** half width of the nail at height y, in half-widths (1 at the widest point) */
  hw: (y: number) => number;
}
export type Place = "center" | "tip" | "base" | "side";
/** c3, line (thickness), depth (French tip depth) and fade (gradient intensity) are optional so older callers keep working */
export interface ArtParams { c1: string; c2: string; base: string; size: number; rotate: number; place: Place; density: number; seed: number; c3?: string; line?: number; depth?: number; fade?: number }
/**
 * c: paint (a colour or a gradient), a: opacity, m: metalness, g: glitter amount, h: relief height,
 * w: stroke width (strokes instead of filling), bare: removes the polish instead of painting
 */
export interface Style { c?: string | CanvasGradient; a?: number; m?: number; g?: number; h?: number; w?: number; cap?: CanvasLineCap; bare?: boolean; join?: CanvasLineJoin }
export type Draw = (p: Pen) => void;

// ---------- colour helpers
export const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hx = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
/** a + (b - a) * t, in sRGB */
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hx(x.map((v, i) => v + (y[i] - v) * t)); };
export const lighten = (c: string, t: number) => mix(c, "#FFFFFF", t);
export const darken = (c: string, t: number) => mix(c, "#000000", t);
export const alpha = (c: string, a: number) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
export const luma = (c: string) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** a hue-rotated colour for rainbow work (h 0..1), at the given saturation and lightness */
export const hsl = (h: number, s: number, l: number) => `hsl(${(((h % 1) + 1) % 1) * 360},${s * 100}%,${l * 100}%)`;

// ---------- seeded randomness and value noise (the same design always paints the same way)
export function rng(seed: number) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x: number, y: number, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, s = 0, oct = 4) { let a = 0.5, r = 0; for (let k = 0; k < oct; k++) { r += a * noise(x, y, s + k * 17); const nx = 1.6 * x + 1.2 * y, ny = -1.2 * x + 1.6 * y; x = nx; y = ny; a *= 0.5; } return r / (1 - Math.pow(0.5, oct)); }

// ---------- shapes, all as Path2D in the current pen space
const TAU = Math.PI * 2;
export const P = {
  circle(x: number, y: number, r: number) { const p = new Path2D(); p.arc(x, y, Math.max(1e-4, r), 0, TAU); return p; },
  ellipse(x: number, y: number, rx: number, ry: number, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), rot, 0, TAU); return p; },
  rect(x: number, y: number, w: number, h: number) { const p = new Path2D(); p.rect(x, y, w, h); return p; },
  poly(pts: Pt[], close = true) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; },
  /** a smooth curve through the points (Catmull-Rom) */
  curve(pts: Pt[], close = false) {
    const p = new Path2D(), n = pts.length, at = (i: number) => pts[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    p.moveTo(...pts[0]);
    for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    if (close) p.closePath(); return p;
  },
  /** heart with its point at the bottom (pen space is y up) */
  heart(x: number, y: number, s: number, rot = 0) {
    const p = new Path2D(), c = Math.cos(rot), sn = Math.sin(rot), T = (u: number, v: number): Pt => [x + (u * c - v * sn) * s, y + (u * sn + v * c) * s];
    p.moveTo(...T(0, -0.9)); p.bezierCurveTo(...T(-0.25, -0.62), ...T(-1, -0.25), ...T(-1, 0.25)); p.bezierCurveTo(...T(-1, 0.75), ...T(-0.3, 0.95), ...T(0, 0.48));
    p.bezierCurveTo(...T(0.3, 0.95), ...T(1, 0.75), ...T(1, 0.25)); p.bezierCurveTo(...T(1, -0.25), ...T(0.25, -0.62), ...T(0, -0.9)); p.closePath(); return p;
  },
  star(x: number, y: number, r: number, n = 5, inner = 0.45, rot = 0) { const pts: Pt[] = []; for (let i = 0; i < n * 2; i++) { const a = rot + Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return P.poly(pts); },
  /** a flower of n rounded petals */
  flower(x: number, y: number, r: number, n = 5, rot = 0, fat = 0.55) { const p = new Path2D(); for (let i = 0; i < n; i++) { const a = rot + (i * TAU) / n; p.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.52, r * 0.52 * fat * (5 / n) ** 0.4 + r * 0.12, a, 0, TAU); } return p; },
  /** a single pointed petal or leaf from (x,y) pointing at angle a */
  leaf(x: number, y: number, len: number, w: number, a: number) {
    const p = new Path2D(), c = Math.cos(a), s = Math.sin(a), T = (u: number, v: number): Pt => [x + u * c - v * s, y + u * s + v * c];
    p.moveTo(...T(0, 0)); p.bezierCurveTo(...T(len * 0.3, w), ...T(len * 0.75, w * 0.8), ...T(len, 0)); p.bezierCurveTo(...T(len * 0.75, -w * 0.8), ...T(len * 0.3, -w), ...T(0, 0)); p.closePath(); return p;
  },
  /** a water drop, round at the bottom */
  drop(x: number, y: number, r: number, rot = 0) { const p = new Path2D(), c = Math.cos(rot), s = Math.sin(rot), T = (u: number, v: number): Pt => [x + (u * c - v * s) * r, y + (u * s + v * c) * r]; p.moveTo(...T(0, 1.6)); p.bezierCurveTo(...T(0.5, 0.8), ...T(1, 0.35), ...T(1, -0.1)); p.bezierCurveTo(...T(1, -0.7), ...T(0.5, -1), ...T(0, -1)); p.bezierCurveTo(...T(-0.5, -1), ...T(-1, -0.7), ...T(-1, -0.1)); p.bezierCurveTo(...T(-1, 0.35), ...T(-0.5, 0.8), ...T(0, 1.6)); p.closePath(); return p; },
  moon(x: number, y: number, r: number, rot = 0) { const p = new Path2D(); p.arc(x, y, r, rot + 0.5, rot + TAU - 0.5); p.arc(x + Math.cos(rot) * r * 0.55, y + Math.sin(rot) * r * 0.55, r * 0.78, rot + TAU - 0.95, rot + 0.95, true); p.closePath(); return p; },
  cloud(x: number, y: number, s: number) { const p = new Path2D(); for (const [u, v, r] of [[-0.55, 0, 0.36], [-0.1, 0.22, 0.46], [0.42, 0.1, 0.38], [0.75, -0.08, 0.26], [0, -0.12, 0.38]]) p.ellipse(x + u * s, y + v * s, r * s, r * s, 0, 0, TAU); return p; },
  /** a spiral from the centre outward */
  spiral(x: number, y: number, r: number, turns = 2.2, rot = 0) { const pts: Pt[] = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = rot + t * turns * TAU, rr = r * t; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return P.curve(pts); },
  /** sine line across the nail */
  wave(y: number, amp: number, freq: number, phase = 0, x0 = -1.4, x1 = 1.4) { const pts: Pt[] = []; for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40; pts.push([x, y + amp * Math.sin(x * freq + phase)]); } return P.curve(pts); },
  line(a: Pt, b: Pt) { const p = new Path2D(); p.moveTo(...a); p.lineTo(...b); return p; },
  arc(x: number, y: number, r: number, a0: number, a1: number) { const p = new Path2D(); p.arc(x, y, r, a0, a1); return p; },
  join(...ps: Path2D[]) { const p = new Path2D(); for (const q of ps) p.addPath(q); return p; },
};

/** px per half-width; textures are this wide times two */
export const ART_RES = 96;

export class Pen {
  readonly W: number; readonly H: number; readonly L: number; readonly bed: number;
  readonly c1: string; readonly c2: string; readonly base: string; readonly size: number; readonly rot: number; readonly place: Place; readonly density: number; readonly seed: number;
  /** third paint, line thickness multiplier, tip depth multiplier, gradient intensity 0..1 */
  readonly c3: string; readonly lw: number; readonly depth: number; readonly fade: number;
  readonly rand: () => number;
  readonly col: CanvasRenderingContext2D; private mg: CanvasRenderingContext2D; private ht: CanvasRenderingContext2D; private br: CanvasRenderingContext2D;
  private base0: DOMMatrix; private m: DOMMatrix; private stack: DOMMatrix[] = [];
  constructor(readonly frame: ArtFrame, prm: ArtParams, cv: HTMLCanvasElement[]) {
    this.W = ART_RES * 2; this.H = cv[0].height; this.L = frame.L; this.bed = frame.bed;
    ({ c1: this.c1, c2: this.c2, base: this.base, size: this.size, place: this.place, density: this.density, seed: this.seed } = prm); this.rot = (prm.rotate * Math.PI) / 180;
    this.c3 = prm.c3 ?? "#FFFFFF"; this.lw = prm.line ?? 1; this.depth = prm.depth ?? 1; this.fade = prm.fade ?? 0.7;
    this.rand = rng(prm.seed * 7919 + 13);
    const ctx = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;
    [this.col, this.mg, this.ht, this.br] = cv.map(ctx);
    this.base0 = new DOMMatrix([ART_RES, 0, 0, -ART_RES, ART_RES, this.H]); this.m = this.base0;
    for (const c of [this.mg, this.ht, this.br]) { c.fillStyle = "#000"; c.fillRect(0, 0, this.W, this.H); }
  }
  private get all() { return [this.col, this.mg, this.ht, this.br]; }

  // ---- transforms
  push(x = 0, y = 0, rot = 0, sc = 1) { this.stack.push(this.m); this.m = this.m.translate(x, y).rotate((rot * 180) / Math.PI).scale(sc, sc); }
  pop() { this.m = this.stack.pop() ?? this.base0; }
  /** draw fn at (x,y), rotated and scaled; fn draws around the origin */
  at(x: number, y: number, rot: number, sc: number, fn: () => void) { this.push(x, y, rot, sc); fn(); this.pop(); }
  /** where a single motif goes for the placement control */
  anchor(): Pt { const L = this.L, b = this.bed; switch (this.place) { case "tip": return [0, Math.max(b * 0.7, L - 0.78)]; case "base": return [0, Math.min(0.62, L * 0.32)]; case "side": return [0.36, L * 0.5]; default: return [0, L * 0.5]; } }
  /** the customer's placement, size and rotation applied to a motif drawn around the origin */
  motif(fn: () => void, scale = 1) { const [x, y] = this.anchor(); this.at(x, y, this.rot, this.size * scale * 1.25, fn); }

  // ---- nail geometry
  tipY(x: number) { const t = this.frame.tip; if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i], f = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * f; } return t[t.length - 1][1]; }
  cutY(x: number) { const t = this.frame.cut; if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i], f = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * f; } return t[t.length - 1][1]; }
  hw(y: number) { return this.frame.hw(y); }
  /** the visible plate's middle, between cuticle and free edge */
  get mid() { return this.L * 0.5; }
  /** the whole canvas (the nail itself trims everything outside its outline) */
  full() { return P.rect(-1.5, -0.5, 3, this.L + 1.5); }
  /** the nail outline */
  outline() { const f = this.frame, pts: Pt[] = [...f.cut]; for (let k = 0; k <= 12; k++) { const y = f.cut[f.cut.length - 1][1] + ((f.tip[f.tip.length - 1][1] - f.cut[f.cut.length - 1][1]) * k) / 12; pts.push([f.hw(y), y]); } pts.push(...[...f.tip].reverse()); for (let k = 12; k >= 0; k--) { const y = f.cut[0][1] + ((f.tip[0][1] - f.cut[0][1]) * k) / 12; pts.push([-f.hw(y), y]); } return P.poly(pts); }
  /**
   * The tip region: everything beyond a line `depth` in from the free edge, measured along the edge's own normal,
   * so it is a true smile on round nails, a V on stilettos and a straight band on squares.
   * `smile` deepens the middle (a classic smile line); `lean` tilts it for side tips.
   */
  tipLine(depth: number, smile = 0, lean = 0): Pt[] {
    const t = this.frame.tip, out: Pt[] = [];
    for (let i = 0; i < t.length; i++) {
      const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const x = t[i][0], d = Math.max(0.02, depth * (1 + smile * (1 - x * x)) * (1 + lean * x));
      out.push([x + (dy / l) * d, t[i][1] - (dx / l) * d]);
    }
    // carry the line out past the side walls so nothing is left unpainted at the corners
    const [l0, r0] = [out[0], out[out.length - 1]];
    return [[-1.6, l0[1] - 0.05], ...out, [1.6, r0[1] - 0.05]];
  }
  /** the band between the free edge and its tip line, as a fillable region */
  tipBand(depth: number, smile = 0, lean = 0) { return P.poly([...this.tipLine(depth, smile, lean), [1.6, this.L + 1], [-1.6, this.L + 1]]); }
  /** a thin strip that follows the free edge at `depth`, `w` wide */
  tipStripe(depth: number, w: number, smile = 0, lean = 0) { const a = this.tipLine(depth, smile, lean), b = this.tipLine(depth + w, smile, lean); return P.poly([...a, ...b.reverse()]); }
  /** a crescent that follows the cuticle, for half-moon designs */
  cuticleBand(depth: number) { const top: Pt[] = this.frame.cut.map(([x, y]) => [x * 1.02, y + depth * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - x * x)))]); return P.poly([[-1.6, -0.5], [1.6, -0.5], [1.6, top[top.length - 1][1]], ...top.reverse(), [-1.6, top[top.length - 1][1]]]); }

  // ---- scatter: `n` points spread over the plate with a little jitter, never piled up
  scatter(n: number, opt: { y0?: number; y1?: number; edge?: number; min?: number } = {}): Pt[] {
    const y0 = opt.y0 ?? 0.3, y1 = opt.y1 ?? this.L - 0.25, edge = opt.edge ?? 0.82, min = opt.min ?? 0.16, out: Pt[] = [];
    for (let tries = 0; out.length < n && tries < n * 30; tries++) {
      const y = y0 + (y1 - y0) * this.rand(), w = Math.min(this.hw(y), Math.max(0.05, (this.tipY(0) - y) * 1.2)) * edge, x = (this.rand() * 2 - 1) * w;
      if (y > this.tipY(x) - 0.08) continue;
      if (out.every(([a, b]) => Math.hypot(a - x, b - y) > min * (tries > n * 20 ? 0.5 : 1))) out.push([x, y]);
    }
    return out;
  }
  /** how many of something to draw for the density slider, between lo and hi */
  count(lo: number, hi: number) { return Math.round(lo + (hi - lo) * this.density); }

  // ---- painting
  fill(path: Path2D, s: Style) {
    const stroke = s.w !== undefined, go = (c: CanvasRenderingContext2D, style: string | CanvasGradient, a = 1) => {
      c.setTransform(this.m); c.globalAlpha = a;
      if (stroke) { c.lineWidth = s.w!; c.lineCap = s.cap ?? "round"; c.lineJoin = s.join ?? "round"; c.strokeStyle = style; c.stroke(path); } else { c.fillStyle = style; c.fill(path); }
    };
    if (s.bare) { go(this.br, "#fff", s.a ?? 1); return; }
    if (s.c !== undefined) go(this.col, s.c, s.a ?? 1);
    // paint covers whatever metal or glitter was under it unless it brings its own
    if (s.c !== undefined || s.m !== undefined || s.g !== undefined) go(this.mg, `rgb(${Math.round((s.m ?? 0) * 255)},${Math.round((s.g ?? 0) * 255)},0)`, s.m !== undefined || s.g !== undefined ? 1 : s.a ?? 1);
    if (s.h) { this.ht.globalCompositeOperation = "lighten"; const v = Math.round(s.h * 255); go(this.ht, `rgb(${v},${v},${v})`); this.ht.globalCompositeOperation = "source-over"; }
  }
  /** a soft raised dome, brightest in the middle (gel beads, droplets, sculpted blobs) */
  dome(path: Path2D, x: number, y: number, r: number, h: number) { const c = this.ht; c.setTransform(this.m); c.globalCompositeOperation = "lighten"; const g = c.createRadialGradient(x, y, 0, x, y, r); const v = Math.round(h * 255); g.addColorStop(0, `rgb(${v},${v},${v})`); g.addColorStop(0.7, `rgb(${Math.round(v * 0.75)},${Math.round(v * 0.75)},${Math.round(v * 0.75)})`); g.addColorStop(1, "rgb(0,0,0)"); c.fillStyle = g; c.fill(path); c.globalCompositeOperation = "source-over"; }
  /** gradient in pen space */
  lg(x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) { const g = this.col.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) g.addColorStop(Math.max(0, Math.min(1, t)), c); return g; }
  rg(x: number, y: number, r0: number, r1: number, stops: [number, string][]) { const g = this.col.createRadialGradient(x, y, r0, x, y, r1); for (const [t, c] of stops) g.addColorStop(Math.max(0, Math.min(1, t)), c); return g; }
  /** glitter that fades with a gradient (a glitter fade or sparkle ombre): g01 is glitter at y0, g11 at y1 */
  glitterFade(y0: number, y1: number, ga: number, gb: number, path?: Path2D) { const c = this.mg; c.setTransform(this.m); c.globalCompositeOperation = "lighten"; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgb(0,${Math.round(ga * 255)},0)`); g.addColorStop(1, `rgb(0,${Math.round(gb * 255)},0)`); c.fillStyle = g; c.fill(path ?? this.full()); c.globalCompositeOperation = "source-over"; }
  /**
   * Per-pixel painting for marble, galaxy, aura and other effects that are fields rather than strokes.
   * fn gets pen-space x,y and writes colour (0..255) and alpha (0..1), plus optional metal, glitter and height (0..1).
   */
  pixels(fn: (x: number, y: number, o: Px) => void) {
    const { W, H } = this, C = this.col.getImageData(0, 0, W, H), M = this.mg.getImageData(0, 0, W, H), T = this.ht.getImageData(0, 0, W, H), o: Px = { r: 0, g: 0, b: 0, a: 0, m: 0, gl: 0, h: 0 }, cd = C.data, md = M.data, td = T.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      o.a = o.m = o.gl = o.h = 0; fn((i + 0.5) / ART_RES - 1, (H - j - 0.5) / ART_RES, o); const k = (j * W + i) * 4;
      if (o.a > 0) { const a = Math.min(1, o.a), ia = 1 - a, A = cd[k + 3] / 255, oa = a + A * ia; cd[k] = (o.r * a + cd[k] * A * ia) / oa; cd[k + 1] = (o.g * a + cd[k + 1] * A * ia) / oa; cd[k + 2] = (o.b * a + cd[k + 2] * A * ia) / oa; cd[k + 3] = oa * 255; md[k] = md[k] * ia + o.m * 255 * a; md[k + 1] = Math.max(md[k + 1] * ia, o.gl * 255); }
      else if (o.gl > 0) md[k + 1] = Math.max(md[k + 1], o.gl * 255);
      if (o.h > 0) td[k] = td[k + 1] = td[k + 2] = Math.max(td[k], o.h * 255);
    }
    this.col.putImageData(C, 0, 0); this.mg.putImageData(M, 0, 0); this.ht.putImageData(T, 0, 0);
  }
}
export interface Px { r: number; g: number; b: number; a: number; m: number; gl: number; h: number }

export interface Painted { col: HTMLCanvasElement; mat: Uint8Array; w: number; h: number }
const blur = (src: Uint8ClampedArray, W: number, H: number) => {
  // two passes of a 3x3 box on the height channel: soft enough for a smooth normal, cheap enough to run per texture
  let a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = src[i * 4];
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -1; d <= 1; d++) s += a[j * W + Math.min(W - 1, Math.max(0, i + d))]; b[j * W + i] = s / 3; }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -1; d <= 1; d++) s += b[Math.min(H - 1, Math.max(0, j + d)) * W + i]; a[j * W + i] = s / 3; }
  }
  return a;
};
/** Paint one design for one nail. The colour layer is a canvas; metal, glitter, height and bare are packed into one RGBA array, bottom row first. */
export function paint(draw: Draw, frame: ArtFrame, prm: ArtParams): Painted {
  const W = ART_RES * 2, H = Math.min(720, Math.max(96, Math.ceil((frame.L + 0.06) * ART_RES)));
  const cv = [0, 1, 2, 3].map(() => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; });
  const pen = new Pen(frame, prm, cv); draw(pen);
  const g = (c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(0, 0, W, H).data, mg = g(cv[1]), ht = blur(g(cv[2]), W, H), br = g(cv[3]);
  const mat = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = (j * W + i) * 4, d = ((H - 1 - j) * W + i) * 4; mat[d] = mg[s]; mat[d + 1] = mg[s + 1]; mat[d + 2] = ht[j * W + i]; mat[d + 3] = 255 - br[s]; }
  return { col: cv[0], mat, w: W, h: H };
}
