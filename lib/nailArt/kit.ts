/** Shared helpers for the drawing programs in catalog.ts and curated.ts. */
import { P, darken, fbm, lighten, noise, rgb, type Pen, type Pt, type Style } from "./painter";

// ---------- helpers for the drawing programs
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
/** a field painted pixel by pixel; `f` returns [hex-ish rgb array, alpha, metal?, glitter?, height?] */
export function field(p: Pen, f: (x: number, y: number) => [number[], number, number?, number?, number?] | null) {
  p.pixels((x, y, o) => { const r = f(x, y); if (!r) return; const [c, a, m, g, h] = r; o.r = c[0]; o.g = c[1]; o.b = c[2]; o.a = a; o.m = m ?? 0; o.gl = g ?? 0; o.h = h ?? 0; });
}
export const lerp3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** veined stone: soft clouds, fine veins and optional gold veins */
export function stone(p: Pen, o: { vein: string; cloud?: string; gold?: string; scale?: number; warp?: number; cloudA?: number; veinA?: number; metal?: number }) {
  const V = rgb(o.vein), C = rgb(o.cloud ?? o.vein), G = o.gold ? rgb(o.gold) : null, sc = (o.scale ?? 1.15) / p.size, wp = o.warp ?? 2.6, s = p.seed * 3.7;
  field(p, (x, y) => {
    const qx = x * sc + s, qy = y * sc * 0.8, wx = fbm(qx + 1.7, qy, 1, 3), wy = fbm(qx + 9.2, qy + 3, 2, 3), v = fbm(qx * 1.1 + wx * wp, qy * 1.1 + wy * wp, 3, 4), e = Math.abs(v - 0.5);
    const soft = ss(0.14, 0, e) * (o.cloudA ?? 0.45), vein = ss(0.02, 0.004, e) * ss(0.25, 0.6, noise(qx * 2 + 4, qy * 2, 5)) * (o.veinA ?? 1);
    let col = lerp3(C, V, vein / Math.max(1e-3, vein + soft * (1 - vein))), a = soft + vein - soft * vein, m = 0;
    if (G) { const e2 = Math.abs(fbm(qx * 0.9 + wy * 2.2 + 20, qy * 0.9 + wx * 2.2, 7, 3) - 0.47), gv = ss(0.011, 0.004, e2) * ss(0.35, 0.55, noise(qx * 2 + 8, qy * 2, 9)); if (gv > 0.01) { col = lerp3(col, G, gv); a = Math.max(a, gv); m = gv * (o.metal ?? 1); } }
    return a > 0.004 ? [col, a, m, 0, m * 0.25] : null;
  });
}
/** full-cover metal in the art colour, with a soft travelling sheen baked in */
export function chrome(p: Pen, c: string, opt: { ripple?: number } = {}) {
  p.fill(p.full(), { c: p.lg(-1, p.L, 1, 0, [[0, lighten(c, 0.35)], [0.35, c], [0.55, darken(c, 0.18)], [0.75, lighten(c, 0.2)], [1, c]]), m: 1 });
  if (opt.ripple) for (const [x, y] of p.scatter(p.count(3, 9), { min: 0.35 })) { const r = 0.16 + p.rand() * 0.2, b = P.circle(x, y, r); p.dome(b, x, y, r, opt.ripple); }
}
export const tipDepth = (p: Pen, k = 0.36) => Math.max(0.12, Math.min(p.L * 0.45, (0.24 + (p.L - p.bed) * 0.28) * p.size * (k / 0.36)));

// ---------- salon-detail primitives (curated collections)
const h3 = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/**
 * Micro glitter: individual reflective particles on a jittered grid. `dens(x, y)` (0..1) says how many of the cells
 * hold a particle there, so ombres and fades come from the particles themselves, not from a blur. Each particle gets
 * its own colour from `cols` and its own brightness (a facet catching light or not); all of them go into the glitter
 * layer, which the shader turns into live sparkle. `haze` tints the gel between particles. Deterministic per seed.
 */
export function microGlitter(p: Pen, dens: (x: number, y: number) => number, o: { cols: string[]; cell?: number; size?: number; haze?: number; hazeCol?: string; m?: number; chunky?: number; chunkyCols?: string[]; hex?: boolean; spread?: number }) {
  const C = o.cols.map(rgb), K = (o.chunkyCols ?? o.cols).map(rgb), H = rgb(o.hazeCol ?? o.cols[0]), cs = (o.cell ?? 0.024) / Math.sqrt(Math.max(0.5, p.size)), sz = o.size ?? 1, sd = p.seed * 13 + 7, haze = o.haze ?? 0.3, m = o.m ?? 0.7;
  const layer = (x: number, y: number, cell: number, rmin: number, rmax: number, prob: number, cols: number[][], salt: number): [number[], number] | null => {
    const gx = x / cell, gy = y / cell, i0 = Math.floor(gx), j0 = Math.floor(gy);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const cx = (i + 0.15 + 0.7 * h3(i, j, sd + salt)) * cell, cy = (j + 0.15 + 0.7 * h3(j, i, sd + salt + 1)) * cell, d0 = dens(cx, cy) * prob;
      if (d0 <= 0 || h3(i, j, sd + salt + 2) > d0) continue;
      const r = cell * (rmin + (rmax - rmin) * h3(i, j, sd + salt + 3)) * sz, dx = x - cx, dy = y - cy;
      // flakes are hexagons, turned at random; dust is round
      let d = Math.hypot(dx, dy);
      if (o.hex) { const a = Math.atan2(dy, dx) + h3(i, j, sd + salt + 4) * 6.283, k = Math.PI / 3; d *= Math.cos(((a % k) + k) % k - k / 2) / Math.cos(k / 2); }
      if (d < r) { const c = cols[Math.floor(h3(i, j, sd + salt + 5) * cols.length) % cols.length], b = (o.spread ?? 0.86) + 0.3 * h3(i, j, sd + salt + 6), edge = Math.min(1, (r - d) / (cell * 0.12)); return [[c[0] * b, c[1] * b, c[2] * b], edge]; }
    }
    return null;
  };
  field(p, (x, y) => {
    const dd = Math.max(0, Math.min(1, dens(x, y)));
    if (dd <= 0.002) return null;
    const big = o.chunky ? layer(x, y, cs * 3.2, 0.25, 0.42, o.chunky, K, 31) : null;
    const hit = big ?? layer(x, y, cs, 0.3, 0.55, 1, C, 0);
    if (hit) return [hit[0], hit[1], m, 1, 0.12];
    // the gel between particles is tinted more strongly where the glitter is packed (an opaque tip, a sheer fade)
    return haze > 0 ? [H, Math.pow(dd, 1.4) * haze, 0, dd * 0.55, 0] : [H, 0, 0, dd * 0.55, 0];
  });
}
/** points along a cubic Bezier */
export const bez = (a: Pt, b: Pt, c: Pt, d: Pt, n = 32): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]] as Pt; });
/** a hand-painted line: a filled stroke that swells and tapers along `pts` (w0 at the start, w1 in the middle, w2 at the end) */
export function ribbon(p: Pen, pts: Pt[], w0: number, w1: number, w2: number, st: Style) {
  const n = pts.length, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1);
    const w = (t < 0.5 ? w0 + (w1 - w0) * Math.sin(t * Math.PI) : w2 + (w1 - w2) * Math.sin(t * Math.PI)) * 0.5 * p.lw;
    L.push([pts[i][0] - (dy / l) * w, pts[i][1] + (dx / l) * w]); R.push([pts[i][0] + (dy / l) * w, pts[i][1] - (dx / l) * w]);
  }
  p.fill(P.poly([...L, ...R.reverse()]), st);
}
/** a line of fine glitter: a silver core in the glitter layer with individual particles spilling a hair past its edges */
export function sparkleLine(p: Pen, pts: Pt[], w: number, cols: string[], m = 0.8) {
  const ww = w * p.lw;
  p.fill(P.curve(pts), { c: darken(cols[0], 0.18), w: ww * 0.8, m: m * 0.6, g: 1 });
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / (ww * 0.22));
    for (let k = 0; k < n; k++) { const t = (k + p.rand()) / n, nx = (p.rand() - 0.5) * ww * 1.15, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, c = cols[Math.floor(p.rand() * cols.length)], r = ww * (0.12 + p.rand() * 0.2);
      p.fill(P.circle(x + nx * ((a[1] - b[1]) / (len || 1)), y + nx * ((b[0] - a[0]) / (len || 1)), r), { c: p.rand() > 0.3 ? c : lighten(c, 0.5), m, g: 1, h: 0.08 }); }
  }
}
/** dots that shrink along a path (dotted trails, dotting-tool work) */
export function dotTrail(p: Pen, pts: Pt[], n: number, r0: number, r1: number, st: Style) {
  for (let k = 0; k < n; k++) { const t = n === 1 ? 0 : k / (n - 1), f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, a = pts[i], b = pts[i + 1]; p.fill(P.circle(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, r0 + (r1 - r0) * t), st); }
}
/** a painted cabochon gemstone: deep colour, a bright facet and a raised dome */
export function gem(p: Pen, x: number, y: number, r: number, col: string, setting?: string) {
  const c = P.circle(x, y, r);
  if (setting) p.fill(P.circle(x, y, r * 1.28), { c: setting, m: 1, h: 0.45 });
  p.fill(c, { c: p.rg(x - r * 0.3, y + r * 0.3, 0, r * 1.1, [[0, lighten(col, 0.45)], [0.45, col], [1, darken(col, 0.45)]]), m: 0.35, h: 0.6 }); p.dome(c, x, y, r, 0.8);
  p.fill(P.ellipse(x - r * 0.32, y + r * 0.34, r * 0.28, r * 0.16, -0.6), { c: "#FFFFFF", a: 0.8 });
}
/** heart helper sized by its width */
export const heartAt = (x: number, y: number, s: number, rot = 0) => P.heart(x, y, s, rot);
