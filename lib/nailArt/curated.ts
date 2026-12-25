/**
 * The curated salon collections (A-J): 100 designs, ten per collection. 93 are drawn here; seven names the library
 * already had (Cherry Blossom, Ivory Lace, Chrome Hearts, Crystal Hearts, Diamond Bride, Emerald Marble, Water Droplets)
 * join their collection instead of being duplicated (see CURATED_REUSE).
 * Every design is a drawing program for the painter (lib/nailArt/painter.ts), so it follows each nail's real outline,
 * repaints for a new shape or length, and the library thumbnail is the same painting on the reference nail.
 */
import type { Shape } from "@/data/nailOptions";
import type { ArtCategory, ArtDesign, ArtTier } from "./catalog";
import { P, alpha, darken, fbm, lighten, mix, noise, rgb, type Pen, type Pt } from "./painter";
import { M, flakes } from "./motifs";
import { bez, dotTrail, field, gem, lerp3, microGlitter, ribbon, sparkleLine, ss, stone, tipDepth } from "./kit";

export const CURATED_CATEGORIES = [
  { id: "glitter-ombre", label: "Glitter Ombre", code: "GO" }, { id: "butterfly", label: "Butterfly", code: "BF" }, { id: "luxury-french", label: "Luxury French", code: "LF" },
  { id: "hearts", label: "Hearts & Romance", code: "HR" }, { id: "matte", label: "Matte Luxury", code: "ML" }, { id: "swirls", label: "Swirls & Ribbons", code: "SR" },
  { id: "bridal-collection", label: "Bridal Collection", code: "BC" }, { id: "korean", label: "Korean Nail Art", code: "KR" }, { id: "premium-floral", label: "Premium Floral", code: "PF" },
  { id: "luxury-stone", label: "Luxury Stone", code: "LS" },
] as const;
/** existing designs that are also part of a curated collection */
export const CURATED_REUSE: Record<string, (typeof CURATED_CATEGORIES)[number]["id"]> = {
  "chrome-hearts": "hearts", "p3d-crystal-hearts": "hearts", "bridal-ivory-lace": "bridal-collection", "bridal-diamond-bride": "bridal-collection",
  "trend-water-droplets": "korean", "floral-cherry-blossom": "premium-floral", "marble-emerald": "luxury-stone",
};

type Spec = Omit<ArtDesign, "code" | "cat" | "tier" | "shapes" | "tags" | "collection"> & { tier?: ArtTier; shapes?: Shape[]; tags?: string[] };
const ALL: Shape[] = ["almond", "oval", "squoval", "square", "coffin", "stiletto", "round"];
const col = (c: (typeof CURATED_CATEGORIES)[number]["id"], tier: ArtTier, list: Spec[]): ArtDesign[] => {
  const code = CURATED_CATEGORIES.find((x) => x.id === c)!.code;
  return list.map((s, i) => ({ shapes: ALL, ...s, tags: [...(s.tags ?? [])], tier: s.tier ?? tier, cat: c as ArtCategory, collection: c, code: `${code}-${String(i + 1).padStart(2, "0")}` }));
};

// ---------- shared construction
/** alternate fingers mirror asymmetric designs, the way a nail artist paints a set (the thumbnail nail is seed 2) */
const side = (p: Pen) => (p.seed % 2 ? -1 : 1);
/** distance below the free edge at x, in half-widths */
const fromTip = (p: Pen, x: number, y: number) => p.tipY(x) - y;
/** a fillable region above a boundary line (everything from the line to past the free edge) */
const above = (line: Pt[], p: Pen) => P.poly([...line, [line[line.length - 1][0], p.L + 1], [line[0][0], p.L + 1]]);
/** y of a polyline at x */
const yAt = (line: Pt[], x: number) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if ((x - a[0]) * (x - b[0]) <= 0) { const t = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; } } return x < line[0][0] ? line[0][1] : line[line.length - 1][1]; };
/** move a line along its normal by d (positive = towards the cuticle when the line runs left to right) */
const offset = (pts: Pt[], d: number): Pt[] => pts.map((pt, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [pt[0] + (dy / l) * d, pt[1] - (dx / l) * d]; });
/** smooth points through a polyline (Catmull-Rom sampled), for ribbons through a few control points */
const P_curve = (pts: Pt[], n = 8): Pt[] => { const out: Pt[] = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * b[0] + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3)]); } } out.push(pts[pts.length - 1]); return out; };
const mirror = (pts: Pt[], s: number): Pt[] => (s > 0 ? pts : pts.map(([x, y]) => [-x, y] as Pt).reverse());
/** a tip line `d` straight down from the free edge. Unlike the painter's normal offset it never loops over itself at a pointed almond apex */
const vLine = (p: Pen, d: number, smile = 0): Pt[] => Array.from({ length: 49 }, (_, i): Pt => { const x = -1.35 + (2.7 * i) / 48, c = Math.max(-1, Math.min(1, x)); return [x, p.tipY(x) - d * (1 + smile * (1 - c * c))]; });
const vBand = (p: Pen, d: number, smile = 0) => above(vLine(p, d, smile), p);
const vStripe = (p: Pen, d: number, w: number, smile = 0) => P.poly([...vLine(p, d, smile), ...vLine(p, d + w, smile).reverse()]);

/** micro glitter fading down from the free edge: `reach` is how far it climbs, fade (gradient intensity) how softly it thins */
function tipOmbre(p: Pen, o: { cols: string[]; haze?: number; hazeCol?: string; reach?: number; cell?: number; chunky?: number; m?: number; hex?: boolean }) {
  const reach = (o.reach ?? 0.5) * (p.L - 0.15) * p.depth, k = 0.8 + 2.4 * (1 - p.fade), amt = 0.55 + 0.45 * p.density;
  microGlitter(p, (x, y) => { const t = 1 - fromTip(p, x, y) / reach; return t <= 0 ? 0 : (t > 0.82 ? 1 : Math.pow(t / 0.82, k)) * amt + (t > 0.82 ? 1 - amt : 0); }, { cols: o.cols, haze: o.haze ?? 0.5, hazeCol: o.hazeCol, cell: o.cell, chunky: o.chunky, m: o.m, hex: o.hex });
}

// =====================================================================================================
// A. GLITTER OMBRE
// =====================================================================================================
const GLITTER_OMBRE = col("glitter-ombre", "frenchLuxe", [
  { id: "go-silver-snow", name: "Silver Snow", note: "Fine silver glitter melting down sheer nude pink.", tags: ["trending", "bridal"], tones: ["silver", "pink", "nude"], occasions: ["everyday", "bridal", "party", "office"], shapes: ["almond", "oval", "stiletto", "coffin", "squoval"],
    look: { base: "#EFC7C1", c1: "#E6E9EE", c2: "#FFFFFF", density: 0.75, glitter: 0.9, fade: 0.7 }, grain: 2.6, controls: ["c1", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", depth: "Glitter height" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha("#F4D3CD", 0)], [1, alpha("#F7E4E0", 0.35)]]) }); tipOmbre(p, { cols: [p.c1, "#FFFFFF", lighten(p.c1, 0.55), mix(p.c1, "#F6EEE8", 0.5), darken(p.c1, 0.06)], haze: 0.9, hazeCol: lighten(p.c1, 0.7), reach: 0.58, chunky: 0.03, hex: true }); } },
  { id: "go-champagne-dust", name: "Champagne Dust", note: "Warm champagne glitter, flecked with gold, settling at the tips.", tags: ["bridal"], tones: ["gold", "nude"], occasions: ["bridal", "party", "festive"],
    look: { base: "#F2DCCF", c1: "#E6CC94", c2: "#FFFFFF", density: 0.7, glitter: 0.85, fade: 0.65 }, grain: 2.2, controls: ["c1", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", depth: "Glitter height" },
    draw: (p) => tipOmbre(p, { cols: [p.c1, "#FFF3D8", darken(p.c1, 0.14), mix(p.c1, "#F7E7C4", 0.5)], haze: 0.75, hazeCol: lighten(p.c1, 0.45), reach: 0.52, chunky: 0.07, m: 0.9, hex: true }) },
  { id: "go-rose-gold-fade", name: "Rose Gold Fade", note: "A reverse ombre: rose gold glitter packed at the cuticle, fading out to a bare tip.", tones: ["gold", "pink"], occasions: ["party", "date", "everyday"],
    look: { base: "#F2D6CE", c1: "#C47563", c2: "#FFFFFF", density: 0.8, glitter: 0.9, fade: 0.6 }, grain: 2.3, controls: ["c1", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", depth: "Glitter height" },
    draw: (p) => { const reach = 0.72 * p.L * p.depth, k = 0.8 + 2.4 * (1 - p.fade); microGlitter(p, (x, y) => { const t = 1 - (y - p.cutY(x)) / reach; return t <= 0 ? 0 : Math.pow(Math.min(1, t / 0.8), k) * (0.6 + 0.4 * p.density); }, { cols: [p.c1, lighten(p.c1, 0.35), darken(p.c1, 0.15), "#F6D2C6"], haze: 0.75, hazeCol: lighten(p.c1, 0.3), m: 0.95, chunky: 0.04, hex: true }); } },
  { id: "go-diamond-frost", name: "Diamond Frost", note: "Clear chunky hexagons with a rainbow fire, frosting the tips.", tags: ["bridal"], tones: ["white", "silver", "multi"], occasions: ["bridal", "party", "festive"],
    look: { base: "#F5ECEA", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.65, glitter: 1, fade: 0.55 }, grain: 1.5, fx: 1, controls: ["density", "depth", "fade", "glitter"], labels: { depth: "Frost height" },
    draw: (p) => tipOmbre(p, { cols: ["#FFFFFF", "#EEF6FF", "#FFF0FA", "#F2FFF6"], haze: 0.45, hazeCol: "#FFFFFF", reach: 0.66, cell: 0.03, chunky: 0.16, m: 0.6, hex: true }) },
  { id: "go-pink-stardust", name: "Pink Stardust", note: "Pink and silver glitter drifting in from one corner, scattered with tiny stars.", tags: ["trending"], tones: ["pink", "silver"], occasions: ["party", "date", "vacation"],
    look: { base: "#F6CDD6", c1: "#F28DB2", c2: "#E8EAEE", density: 0.65, glitter: 0.9, fade: 0.7 }, grain: 2.2, controls: ["c1", "c2", "density", "fade", "glitter"], labels: { c1: "Glitter colour", c2: "Star colour" },
    draw: (p) => { const s = side(p), k = 0.8 + 2.4 * (1 - p.fade); microGlitter(p, (x, y) => { const u = (x * s + 1) * 0.35 + (y / p.L) * 0.95 - 0.55; return u <= 0 ? 0 : Math.pow(Math.min(1, u / 0.7), k) * (0.6 + 0.4 * p.density); }, { cols: [p.c1, lighten(p.c1, 0.4), p.c2, "#FFFFFF", darken(p.c1, 0.1)], haze: 0.6, hazeCol: lighten(p.c1, 0.35), m: 0.8 });
      for (const [x, y] of p.scatter(p.count(3, 8), { y0: p.L * 0.35, min: 0.25 })) p.fill(P.star(x, y, 0.06 + p.rand() * 0.04, 4, 0.35, p.rand()), { c: p.c2, m: 1, g: 1, h: 0.2 }); } },
  { id: "go-crystal-white", name: "Crystal White", note: "Milky white with pearly micro glitter over the whole nail, brightest at the tip.", tags: ["bridal", "minimal"], tones: ["white"], occasions: ["bridal", "office", "everyday"],
    look: { base: "#F5EFEB", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.6, glitter: 0.8, fade: 0.5 }, grain: 2.8, fx: 2, controls: ["density", "fade", "glitter"],
    draw: (p) => { const k = 0.4 + 1.6 * (1 - p.fade); microGlitter(p, (x, y) => (0.18 + 0.82 * Math.pow(Math.max(0, y / p.L), k)) * (0.5 + 0.5 * p.density), { cols: ["#FFFFFF", "#F4F7FF", "#FFF4FA", "#F1EDE8"], haze: 0.55, hazeCol: "#FFFFFF", m: 0.5, cell: 0.02 }); } },
  { id: "go-midnight-glitter", name: "Midnight Glitter", note: "Silver and sapphire glitter rising out of a deep navy night.", tones: ["blue", "silver", "black"], occasions: ["party", "festive"],
    look: { base: "#151A33", c1: "#DADDE3", c2: "#6E86F0", density: 0.7, glitter: 0.95, fade: 0.6 }, grain: 2.2, controls: ["c1", "c2", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", c2: "Second glitter" },
    draw: (p) => tipOmbre(p, { cols: [p.c1, "#FFFFFF", p.c2, lighten(p.c2, 0.4), darken(p.c1, 0.2)], haze: 0.55, hazeCol: mix(p.c2, "#2A3470", 0.5), reach: 0.62, chunky: 0.05, m: 0.9, hex: true }) },
  { id: "go-golden-sunrise", name: "Golden Sunrise", note: "Peach melting into coral, with gold glitter catching the light at the tips.", tones: ["orange", "gold", "pink"], occasions: ["vacation", "party", "festive"],
    look: { base: "#F8D2B2", c1: "#E5B65A", c2: "#EE7E62", density: 0.65, glitter: 0.9, fade: 0.65 }, grain: 2.2, controls: ["c1", "c2", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", c2: "Sunrise colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, p.L * 0.15, 0, p.L, [[0, alpha(p.c2, 0)], [0.6, alpha(p.c2, 0.55 * (0.5 + p.fade * 0.6))], [1, alpha(p.c2, 0.9)]]) }); tipOmbre(p, { cols: [p.c1, "#FFE7A8", darken(p.c1, 0.15), "#FFF6DC"], haze: 0.55, hazeCol: lighten(p.c1, 0.3), reach: 0.42, chunky: 0.05, m: 1, hex: true }); } },
  { id: "go-lavender-sparkle", name: "Lavender Sparkle", note: "Lilac and silver glitter hugging both the cuticle and the tip, sheer lavender between.", tones: ["purple", "silver"], occasions: ["everyday", "party", "vacation"],
    look: { base: "#E5DAF2", c1: "#B49BE6", c2: "#E8EAEE", density: 0.6, glitter: 0.85, fade: 0.65 }, grain: 2.3, controls: ["c1", "density", "depth", "fade", "glitter"], labels: { c1: "Glitter colour", depth: "Glitter height" },
    draw: (p) => { const r = 0.34 * p.L * p.depth, k = 0.8 + 2.2 * (1 - p.fade), f = (t: number) => (t <= 0 ? 0 : Math.pow(Math.min(1, t / 0.75), k)); microGlitter(p, (x, y) => Math.max(f(1 - fromTip(p, x, y) / r), 0.85 * f(1 - (y - p.cutY(x)) / (r * 0.8))) * (0.6 + 0.4 * p.density), { cols: [p.c1, lighten(p.c1, 0.4), "#E8EAEE", "#FFFFFF"], haze: 0.6, hazeCol: lighten(p.c1, 0.4), m: 0.75 }); } },
  { id: "go-pearl-mist", name: "Pearl Mist", note: "A soft mist of pearl glitter sweeping in from one side wall.", tones: ["white", "pink"], occasions: ["bridal", "office", "everyday"],
    look: { base: "#F6E5E5", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.6, glitter: 0.75, fade: 0.7 }, grain: 2.6, fx: 2, controls: ["density", "fade", "glitter"],
    draw: (p) => { const s = side(p), k = 0.6 + 2 * (1 - p.fade); microGlitter(p, (x, y) => { const t = (x * s + 0.95) / 1.5 - 0.1 + 0.08 * Math.sin(y * 2.2); return t <= 0 ? 0 : Math.pow(Math.min(1, t), k) * (0.55 + 0.45 * p.density); }, { cols: ["#FFFFFF", "#FBEAF1", "#EAF1FF", "#FFF5E6"], haze: 0.6, hazeCol: "#FFF8F8", m: 0.55 }); } },
]);

// =====================================================================================================
// B. BUTTERFLY
// =====================================================================================================
/**
 * Butterfly wing: a coloured wing field, veins fanning from the cuticle side to a scalloped dark tip, a dotted margin.
 * `fill` paints the wing cells (null keeps the base showing); `veinCol`/`tipCol`/`dotCol` default to the customer's colours.
 */
function wing(p: Pen, o: { field?: (pen: Pen) => void; cells?: string[]; cellM?: number; tip?: boolean; margin?: boolean; dots?: boolean; veins?: number; fairy?: boolean; tipCol?: string; lineM?: number; glitterLines?: boolean }) {
  const s = side(p), d = tipDepth(p, 0.26) * p.depth, line = p.c2, w = 0.036, lm = o.lineM;
  // the scalloped inner edge of the tip band
  const sc: Pt[] = []; for (let i = 0; i <= 40; i++) { const x = -1.25 + (2.5 * i) / 40; sc.push([x, p.tipY(x) - d * (0.72 + 0.42 * Math.abs(Math.sin((x * s + 1.25) * Math.PI * 0.95)))]); }
  o.field?.(p);
  // veins sweep out from the cuticle corner: across first, then up to the tip, so the cells fan over the whole nail
  const A: Pt = [-0.98 * s, 0.18];
  const nV = o.veins ?? (p.L > 3.2 ? 4 : 3), ends: Pt[] = Array.from({ length: nV }, (_, k) => { const x = (-0.92 + (1.95 * (k + 0.55)) / nV) * s; return [x, yAt(sc, x)]; });
  // the outermost vein runs up the far side wall, the innermost hugs the near side
  const veins = ends.map((e, k) => { const f = (k + 1) / nV; return bez(A, [A[0] + (e[0] - A[0]) * (0.25 + 0.5 * f), A[1] + (e[1] - A[1]) * (0.12 + 0.18 * (1 - f))], [A[0] + (e[0] - A[0]) * (0.85 + 0.1 * f), A[1] + (e[1] - A[1]) * 0.5], e, 30); });
  if (o.cells) veins.forEach((v, k) => { const next = k + 1 < veins.length ? veins[k + 1] : null; const poly: Pt[] = next ? [...v, ...next.slice().reverse()] : [...v, [s * 1.4, yAt(sc, s * 1.3)], [s * 1.4, A[1]]]; const c = o.cells![k % o.cells!.length]; if (c) p.fill(P.poly(poly), { c: p.lg(A[0], A[1], v[v.length - 1][0], v[v.length - 1][1], [[0, darken(c, 0.12)], [0.7, c], [1, lighten(c, 0.25)]]), m: o.cellM ?? 0, a: o.fairy ? 0.55 : 1 }); });
  // a cross vein through the middle of the wing makes the cells
  const stroke = (pts: Pt[], a: number, b: number, c: number) => (o.glitterLines ? sparkleLine(p, pts, b * 1.3, [line, "#FFFFFF", lighten(line, 0.4)]) : ribbon(p, pts, a, b, c, { c: line, m: lm }));
  for (const v of veins) stroke(v, w * 1.5, w, w * 0.8);
  // a cross vein through the wing makes the cells
  for (const t of [0.6]) { const cross = veins.map((v) => v[Math.round((v.length - 1) * t)]); stroke(P_curve([[A[0] + 0.05 * s, cross[0][1] - 0.15], ...cross, [1.3 * s, cross[cross.length - 1][1] + 0.05]]), w * 0.6, w * 0.8, w * 0.6); }
  if (o.margin !== false) stroke(bez([-0.98 * s, 0.25], [-1.02 * s, p.L * 0.45], [-0.98 * s, p.L * 0.75], [-0.9 * s, yAt(sc, -0.9 * s)], 24), w * 0.6, w * 1.4, w);
  if (o.tip !== false) { const tc = o.tipCol ?? line; p.fill(above(sc, p), { c: p.lg(0, yAt(sc, 0), 0, p.L, [[0, tc], [1, lighten(tc, 0.06)]]) }); }
  if (o.dots !== false) {
    const mid = (x: number) => (p.tipY(x) + yAt(sc, x)) / 2;
    for (let x = -0.9; x <= 0.95; x += 0.27) p.fill(P.circle(x, mid(x) + 0.03 * Math.sin(x * 9), 0.038 * p.lw + 0.012 * Math.sin(x * 5) ** 2), { c: p.c3, h: 0.3 });
    for (let x = -0.78; x <= 0.85; x += 0.27) p.fill(P.circle(x, yAt(sc, x) + 0.075, 0.022 * p.lw), { c: p.c3, h: 0.25 });
  }
}
const BUTTERFLY = col("butterfly", "detailed", [
  { id: "bf-monarch", name: "Monarch Butterfly", note: "Glowing orange monarch wings with black veins and a white-dotted black edge.", tags: ["trending"], tones: ["orange", "black"], occasions: ["everyday", "vacation", "party"],
    look: { base: "#F3A54A", c1: "#F29226", c2: "#121012", c3: "#FFFFFF", line: 1 }, controls: ["c1", "c2", "c3", "line", "depth"], labels: { c1: "Wing colour", c2: "Line colour", c3: "Dot colour", depth: "Tip depth" },
    draw: (p) => wing(p, { field: (q) => q.fill(q.full(), { c: q.rg(0, q.L * 0.45, 0.1, q.L * 0.8, [[0, lighten(q.c1, 0.25)], [0.6, q.c1], [1, darken(q.c1, 0.2)]]) }) }) },
  { id: "bf-rose-gold-wings", name: "Rose Gold Wings", note: "Iridescent rose gold wings, black veins and a dotted black tip.", tags: ["trending"], tones: ["gold", "pink", "black"], occasions: ["party", "date", "everyday"],
    look: { base: "#E8AE96", c1: "#F2955F", c2: "#141113", c3: "#FFFFFF", metal: 0.8, line: 1 }, fx: 2, controls: ["c1", "c2", "c3", "line", "depth", "metal"], labels: { c1: "Wing colour", c2: "Line colour", c3: "Dot colour", depth: "Tip depth" },
    draw: (p) => wing(p, { field: (q) => q.fill(q.full(), { c: q.lg(-1 * side(q), 0, 1 * side(q), q.L, [[0, lighten(q.c1, 0.18)], [0.35, q.c1], [0.7, mix(q.c1, "#C2797F", 0.6)], [1, mix(q.c1, "#B9758A", 0.75)]]), m: 0.85 }) }) },
  { id: "bf-blue-butterfly", name: "Blue Butterfly", note: "Morpho blue chrome wings, from deep cobalt to sky, with black veins.", tones: ["blue", "black"], occasions: ["party", "vacation"],
    look: { base: "#2A5BC9", c1: "#2E6FE6", c2: "#0E0F16", c3: "#FFFFFF", metal: 0.9, line: 1 }, fx: 1, controls: ["c1", "c2", "c3", "line", "depth", "metal"], labels: { c1: "Wing colour", c2: "Line colour", c3: "Dot colour", depth: "Tip depth" },
    draw: (p) => wing(p, { field: (q) => q.fill(q.full(), { c: q.lg(-side(q), 0, side(q), q.L, [[0, darken(q.c1, 0.35)], [0.45, q.c1], [1, lighten(q.c1, 0.45)]]), m: 0.9 }) }) },
  { id: "bf-lavender-wings", name: "Lavender Wings", note: "White wing lines and pale cells on sheer lavender jelly, with a sparkle at the tip.", tones: ["purple", "white"], occasions: ["everyday", "date"],
    look: { base: "#D9C7EF", c1: "#A486D8", c2: "#FFFFFF", c3: "#FFFFFF", line: 1, glitter: 0.7 }, controls: ["c1", "c2", "line", "glitter"], labels: { c1: "Cell colour", c2: "Line colour" },
    draw: (p) => { wing(p, { cells: [lighten(p.c1, 0.3), "", p.c1, ""], fairy: true, tip: false, dots: false }); p.glitterFade(p.L * 0.6, p.L, 0, 0.6); } },
  { id: "bf-golden-monarch", name: "Golden Monarch", note: "Gold leaf filling alternate wing cells on nude, outlined in black.", tones: ["gold", "black", "nude"], occasions: ["party", "festive", "date"],
    look: { base: "#F1DACC", c1: "#D9B26A", c2: "#151214", c3: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "c2", "line", "depth", "metal"], labels: { c1: "Gold colour", c2: "Line colour", depth: "Tip depth" },
    draw: (p) => wing(p, { cells: [p.c1, "", p.c1, "", p.c1], cellM: 1, dots: false }) },
  { id: "bf-midnight-butterfly", name: "Midnight Butterfly", note: "Holographic violet wing cells on black, traced in silver.", tones: ["black", "purple", "silver"], occasions: ["party", "festive"],
    look: { base: "#121016", c1: "#7C5CE0", c2: "#DADDE3", c3: "#DADDE3", metal: 0.9, line: 1 }, fx: 1, controls: ["c1", "c2", "line", "metal"], labels: { c1: "Wing colour", c2: "Line colour" },
    draw: (p) => wing(p, { cells: [p.c1, mix(p.c1, "#3C7BE0", 0.5), lighten(p.c1, 0.2), mix(p.c1, "#C05CE0", 0.4)], cellM: 0.9, tipCol: "#121016", lineM: 1 }) },
  { id: "bf-pink-fairy-wings", name: "Pink Fairy Wings", note: "Translucent fairy wings in white, edged with glitter, on sheer pink.", tags: ["trending"], tones: ["pink", "white", "silver"], occasions: ["everyday", "date", "party"],
    look: { base: "#F2C0CE", c1: "#FFFFFF", c2: "#C99AAD", c3: "#FFFFFF", glitter: 0.85, line: 1.2 }, grain: 2.2, controls: ["c1", "c2", "line", "glitter"], labels: { c1: "Wing colour", c2: "Glitter line colour" },
    draw: (p) => wing(p, { cells: [p.c1, lighten(p.c1, 0.1)], fairy: true, tip: false, dots: false, glitterLines: true }) },
  { id: "bf-emerald-wings", name: "Emerald Wings", note: "Emerald wing cells on bottle green, veined in gold.", tones: ["green", "gold"], occasions: ["festive", "party", "bridal"],
    look: { base: "#0E3F28", c1: "#2E9A66", c2: "#D9B26A", c3: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "c2", "line", "metal"], labels: { c1: "Wing colour", c2: "Gold line colour" },
    draw: (p) => wing(p, { cells: [p.c1, darken(p.c1, 0.2), lighten(p.c1, 0.15)], cellM: 0.35, tipCol: "#0A2E1D", lineM: 1 }) },
  { id: "bf-rainbow-butterfly", name: "Rainbow Butterfly", note: "Every wing cell a different pastel, framed in black.", tones: ["multi", "black"], occasions: ["vacation", "everyday", "party"],
    look: { base: "#FFFFFF", c1: "#F6A6C1", c2: "#121012", c3: "#FFFFFF", line: 1 }, controls: ["c2", "line", "depth"], labels: { c2: "Line colour", depth: "Tip depth" },
    draw: (p) => wing(p, { cells: ["#F8A9C0", "#FFD38A", "#A8E3B5", "#9CC9F5", "#C8B0F2"].map((c, i) => (i + p.seed) % 2 ? c : lighten(c, 0.15)) }) },
  { id: "bf-crystal-butterfly", name: "Crystal Butterfly", note: "A real 3D crystal butterfly over glitter-traced wings on sheer nude.", tier: "premium", tones: ["white", "silver", "nude"], occasions: ["bridal", "party", "date"],
    look: { base: "#F3E2DF", c1: "#E8F4FF", c2: "#E3E6EA", c3: "#FFFFFF", glitter: 0.8, decoSize: 1, place: "center" }, decor: "butterfly3d", grain: 2.2, controls: ["c1", "c2", "decoSize", "place", "glitter"], labels: { c1: "Crystal colour", c2: "Glitter line colour" },
    draw: (p) => { wing(p, { cells: ["#FFFFFF"], fairy: true, tip: false, dots: false, margin: false, glitterLines: true }); p.glitterFade(p.L * 0.7, p.L, 0, 0.5); } },
]);

// =====================================================================================================
// C. LUXURY FRENCH
// =====================================================================================================
/** an asymmetric swooping tip boundary: deep on one side, shallow on the other */
const swoop = (p: Pen, deep: number, shallow: number, s = side(p)): Pt[] => mirror(bez([-1.35, p.tipY(-1) - deep], [-0.2, p.tipY(-0.2) - deep * 0.9], [0.55, p.tipY(0.55) - shallow * 2.4], [1.35, p.tipY(1) - shallow], 40), s);
const LUXURY_FRENCH = col("luxury-french", "frenchLuxe", [
  { id: "lf-burgundy-ribbon", name: "Burgundy Ribbon", note: "Asymmetric burgundy tips wrapped in a white ribbon and a crossing line of silver glitter.", tags: ["trending"], tones: ["red", "white", "silver", "nude"], occasions: ["party", "date", "office", "festive"], shapes: ["almond", "oval", "stiletto", "coffin"],
    look: { base: "#F1CFC9", c1: "#6A0E22", c2: "#FFFFFF", c3: "#DADDE3", line: 1, glitter: 0.85 }, grain: 2.4, controls: ["c1", "c2", "c3", "depth", "line", "glitter"], labels: { c1: "Tip colour", c2: "Ribbon colour", c3: "Glitter line colour" },
    draw: (p) => {
      const s = side(p), dd = tipDepth(p, 0.38) * p.depth, B = swoop(p, dd * 1.45, dd * 0.16);
      p.fill(above(B, p), { c: p.lg(0, yAt(B, 0), 0, p.L, [[0, lighten(p.c1, 0.1)], [0.5, p.c1], [1, darken(p.c1, 0.2)]]) });
      // the white ribbon floats a little above the burgundy edge, swelling in the middle, and lifts away on the shallow side
      const W = offset(B, 0.13).map(([x, y]): Pt => [x, y + Math.max(0, x * s - 0.2) * 0.5]);
      ribbon(p, W, 0.025, 0.085, 0.035, { c: p.c2 });
      // the silver glitter line crosses the ribbon: well above it on the deep side, then inside the burgundy on the shallow side
      const g0 = yAt(W, -0.95 * s) + 0.62, g1 = (yAt(B, 0.95 * s) + p.tipY(0.95 * s)) / 2;
      sparkleLine(p, mirror(bez([-1.2, g0], [-0.35, g0 - 0.25], [0.25, yAt(W, 0.25 * s) - 0.05], [1.2, g1], 40), s), 0.06, [p.c3, "#FFFFFF", lighten(p.c3, 0.4)]);
    } },
  { id: "lf-white-double-french", name: "White Double French", note: "A white tip split by a hairline of nude, with a second white line floating below.", tones: ["white", "nude"], occasions: ["office", "bridal", "everyday"],
    look: { base: "#EDC6BD", c1: "#FFFFFF", c2: "#FFFFFF", line: 1 }, controls: ["c1", "depth", "line"], labels: { c1: "Tip colour" },
    draw: (p) => { const d = tipDepth(p, 0.32) * p.depth; p.fill(vBand(p, d, 0.18), { c: p.c1 }); p.fill(vStripe(p, d * 0.42, 0.035 * p.lw, 0.18), { c: p.base }); p.fill(vStripe(p, d + 0.12, 0.05 * p.lw, 0.18), { c: p.c1 }); } },
  { id: "lf-golden-edge", name: "Golden Edge", note: "A mirror gold micro edge, a fine gold smile line and a single gold bead.", tones: ["gold", "nude"], occasions: ["office", "date", "bridal"],
    look: { base: "#EFCFC4", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "depth", "line", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { const d = tipDepth(p, 0.34) * p.depth; p.fill(p.tipBand(0.07 * p.lw + 0.03), { c: p.lg(-1, 0, 1, 0, [[0, lighten(p.c1, 0.35)], [0.5, p.c1], [1, darken(p.c1, 0.15)]]), m: 1, h: 0.15 }); p.fill(P.curve(vLine(p, d, 0.35)), { c: p.c1, w: 0.022 * p.lw, m: 1 }); const [x, y] = [0, p.cutY(0) + 0.32]; p.fill(P.circle(x, y, 0.06), { c: p.c1, m: 1, h: 0.6 }); p.dome(P.circle(x, y, 0.06), x, y, 0.06, 0.6); } },
  { id: "lf-black-curved-french", name: "Black Curved French", note: "A glossy black crescent sweeping deep from one side, chased by a fine black line.", tags: ["trending"], tones: ["black", "nude"], occasions: ["party", "office", "date"],
    look: { base: "#F1D2CB", c1: "#121012", c2: "#121012", line: 1 }, controls: ["c1", "depth", "line"], labels: { c1: "Tip colour" },
    draw: (p) => { const s = side(p), dd = tipDepth(p, 0.42) * p.depth, B = swoop(p, dd * 1.7, dd * 0.08); p.fill(above(B, p), { c: p.c1 }); ribbon(p, offset(B, 0.11).filter(([x]) => x * s < 0.45), 0.05, 0.035, 0.004, { c: p.c1 }); } },
  { id: "lf-silver-cross-french", name: "Silver Cross French", note: "Two silver glitter lines crossing into a V, sheer sparkle above.", tones: ["silver", "nude"], occasions: ["party", "festive", "date"],
    look: { base: "#F3D8D2", c1: "#DADDE3", c2: "#DADDE3", line: 1, glitter: 0.85 }, grain: 2.4, controls: ["c1", "depth", "line", "glitter"], labels: { c1: "Glitter colour" },
    draw: (p) => { const dd = tipDepth(p, 0.5) * p.depth, a: Pt[] = bez([-1.15, p.tipY(-1) - dd * 1.35], [-0.4, p.tipY(-0.3) - dd * 0.8], [0.35, p.tipY(0.5) - dd * 0.25], [1.1, p.tipY(1) + 0.05], 30), b: Pt[] = a.map(([x, y]) => [-x, y] as Pt);
      const top = (x: number) => Math.max(yAt(a, x), yAt(b.slice().reverse(), x)); microGlitter(p, (x, y) => (y > top(x) ? 0.35 : 0), { cols: [p.c1, "#FFFFFF"], haze: 0.25, hazeCol: p.c1, m: 0.8 });
      sparkleLine(p, a, 0.06, [p.c1, "#FFFFFF", lighten(p.c1, 0.3)]); sparkleLine(p, b, 0.06, [p.c1, "#FFFFFF", lighten(p.c1, 0.3)]); } },
  { id: "lf-chocolate-french", name: "Chocolate French", note: "A deep chocolate smile with a caramel line underneath.", tones: ["nude", "orange"], occasions: ["office", "everyday", "date"],
    look: { base: "#EBCDBD", c1: "#4A2A20", c2: "#C08A55", line: 1 }, controls: ["c1", "c2", "depth", "line"], labels: { c1: "Tip colour", c2: "Line colour" },
    draw: (p) => { const d = tipDepth(p, 0.34) * p.depth; p.fill(vBand(p, d, 0.45), { c: p.lg(0, p.L - d, 0, p.L, [[0, lighten(p.c1, 0.08)], [1, darken(p.c1, 0.15)]]) }); p.fill(vStripe(p, d + 0.07, 0.04 * p.lw, 0.45), { c: p.c2 }); } },
  { id: "lf-cherry-red-french", name: "Cherry Red French", note: "Cherry jelly tips that deepen from a soft glassy edge to full red.", tags: ["trending"], tones: ["red", "nude"], occasions: ["party", "date", "festive"],
    look: { base: "#F2D3CB", c1: "#B5122A", c2: "#B5122A", fade: 0.6 }, controls: ["c1", "depth", "fade"], labels: { c1: "Tip colour", fade: "Jelly softness" },
    draw: (p) => { const d = tipDepth(p, 0.4) * p.depth, soft = 0.06 + 0.28 * p.fade; p.fill(vBand(p, d, 0.3), { c: p.lg(0, p.L - d - 0.05, 0, p.L - d + soft + 0.25, [[0, alpha(p.c1, 0.45)], [0.5, alpha(p.c1, 0.85)], [1, p.c1]]) }); p.fill(vBand(p, d - soft, 0.3), { c: alpha(darken(p.c1, 0.12), 0.6) }); } },
  { id: "lf-royal-blue-french", name: "Royal Blue French", note: "A royal blue chevron tip edged in fine gold.", tones: ["blue", "gold"], occasions: ["party", "festive", "office"], shapes: ["coffin", "square", "almond", "stiletto"],
    look: { base: "#F0D4CC", c1: "#1C3A9E", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "c2", "depth", "line", "metal"], labels: { c1: "Tip colour", c2: "Gold line colour" },
    draw: (p) => { const d = tipDepth(p, 0.55) * p.depth, cy = p.tipY(0) - d, sl = Math.min(p.tipY(-0.95), p.tipY(0.95)) - 0.08, V: Pt[] = [[-1.4, sl + 0.04], [0, cy], [1.4, sl + 0.04]]; p.fill(P.poly([...V, [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c1 }); p.fill(P.poly(V, false), { c: p.c2, w: 0.06 * p.lw, m: 1, join: "miter" }); } },
  { id: "lf-micro-glitter-french", name: "Micro Glitter French", note: "A whisper-fine micro glitter tip and a silver hairline.", tags: ["minimal", "bridal"], tones: ["silver", "nude"], occasions: ["office", "bridal", "everyday"],
    look: { base: "#F1D6D0", c1: "#E3E6EA", c2: "#E3E6EA", glitter: 0.85 }, grain: 2.8, controls: ["c1", "depth", "glitter"], labels: { c1: "Glitter colour" },
    draw: (p) => { const d = 0.2 * p.depth + 0.05; microGlitter(p, (x, y) => ss(-0.02, 0.02, d - fromTip(p, x, y)), { cols: [p.c1, "#FFFFFF", lighten(p.c1, 0.4)], haze: 0.85, hazeCol: lighten(p.c1, 0.4), cell: 0.02 }); p.fill(P.curve(vLine(p, d + 0.09, 0.2)), { c: p.c1, w: 0.022, m: 1, g: 0.6 }); } },
  { id: "lf-asymmetric-french", name: "Asymmetric French", note: "A tip split on the diagonal into white and rose.", tones: ["white", "pink", "nude"], occasions: ["office", "everyday", "date"],
    look: { base: "#EFD1CA", c1: "#FFFFFF", c2: "#C98586", line: 1 }, controls: ["c1", "c2", "depth"], labels: { c1: "First tip colour", c2: "Second tip colour" },
    draw: (p) => { const s = side(p), d = tipDepth(p, 0.36) * p.depth, line = vLine(p, d, 0.15); p.fill(P.poly([...line, [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c1 }); const x0 = -0.15 * s, y0 = yAt(line, x0); p.fill(P.poly(s > 0 ? [...line.filter(([x]) => x > x0), [1.6, p.L + 1], [x0 + 0.7, p.L + 1], [x0, y0]] : [[x0, y0], [x0 - 0.7, p.L + 1], [-1.6, p.L + 1], ...line.filter(([x]) => x < x0)]), { c: p.c2 }); p.fill(P.line([x0, y0], [x0 + 0.7 * s, p.L + 1]), { c: lighten(p.c2, 0.5), w: 0.018 }); } },
]);

// =====================================================================================================
// D. HEARTS & ROMANCE
// =====================================================================================================
/** a straight-ish diagonal tip boundary, deep on one side */
const diag = (p: Pen, deep: number, shallow: number, bow = 0.08, s = side(p)): Pt[] => mirror(bez([-1.35, p.tipY(-1) - deep], [-0.4, p.tipY(-0.3) - deep * 0.62 - bow], [0.4, p.tipY(0.3) - shallow * 1.7 - bow], [1.35, p.tipY(1) - shallow], 40), s);
const HEARTS = col("hearts", "detailed", [
  { id: "hr-black-heart-tips", name: "Black Heart Tips", note: "Black French tips whose edge is a row of little hearts.", tones: ["black", "nude"], occasions: ["date", "party"],
    look: { base: "#F3D6D1", c1: "#141113", c2: "#141113", size: 1 }, controls: ["c1", "depth", "size"], labels: { c1: "Tip colour", size: "Heart size" },
    draw: (p) => { const d = tipDepth(p, 0.28) * p.depth, line = vLine(p, d, 0.1), r = 0.15 * p.size; p.fill(P.poly([...line, [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c1 }); for (let x = -0.78; x <= 0.8; x += r * 2.1) p.fill(P.heart(x, yAt(line, x) - r * 0.3, r, 0), { c: p.c1 }); } },
  { id: "hr-silver-heart-french", name: "Silver Heart French", note: "Diagonal silver glitter tips under a double black curve, with tiny hearts and dotted trails.", tags: ["trending"], tones: ["silver", "black", "pink"], occasions: ["party", "date", "everyday"], shapes: ["coffin", "square", "squoval", "almond"],
    look: { base: "#F4D4D0", c1: "#D5D9DF", c2: "#141113", c3: "#141113", density: 0.6, glitter: 0.9, line: 1 }, grain: 2.4, controls: ["c1", "c2", "c3", "depth", "line", "density", "glitter"], labels: { c1: "Glitter tip colour", c2: "Line colour", c3: "Heart colour", density: "Hearts" },
    draw: (p) => {
      const s = side(p), dd = tipDepth(p, 0.44) * p.depth, B = diag(p, dd * 1.65, dd * 0.42);
      microGlitter(p, (x, y) => ss(-0.02, 0.025, y - yAt(B, x)), { cols: [p.c1, "#FFFFFF", lighten(p.c1, 0.4), darken(p.c1, 0.15)], haze: 0.85, hazeCol: lighten(p.c1, 0.35), cell: 0.026, chunky: 0.05, hex: true });
      // two black curves follow the glitter edge, the upper one shorter, both tapering to a point
      // two bold black stripes start wide on the deep side and taper to points: the lower one runs out along the glitter edge, the upper one stops short
      const yb = (x: number) => yAt(B, x * s), l1 = mirror(bez([-1.3, yb(-1.3) + 0.2], [-0.4, yb(-0.4) + 0.3], [0.45, yb(0.45) + 0.17], [1.05, yb(1.05) + 0.03], 36), s);
      const l2 = mirror(bez([-1.3, yb(-1.3) + 0.55], [-0.6, yb(-0.6) + 0.62], [-0.05, yb(-0.05) + 0.45], [0.42, yb(0.42) + 0.3], 30), s);
      ribbon(p, l1, 0.14, 0.1, 0.008, { c: p.c2 }); ribbon(p, l2, 0.12, 0.085, 0.006, { c: p.c2 });
      if (p.density > 0.25) {
        // short nails get one smaller heart and a short trail, so the motif never crowds the tip
        const k = Math.max(0.6, Math.min(1, (p.L - 1.4) / 1.8)), roomy = p.L > 2.7, hx = 0.3 * s, hy = Math.min(p.L * 0.6, yb(0.3) - 0.35 * k);
        p.fill(P.heart(hx, hy, 0.2 * p.size * k, -0.3 * s), { c: p.c3 }); if (roomy) p.fill(P.heart(hx - 0.45 * s, hy - 0.05, 0.12 * p.size, 0.35 * s), { c: p.c3 });
        dotTrail(p, bez([hx + 0.02 * s, hy - 0.3 * k], [hx + 0.25 * s, hy - 0.55 * k], [hx + 0.05 * s, hy - 0.85 * k], [hx - 0.25 * s, hy - 1.05 * k], 14), roomy ? 7 : 4, 0.045 * k, 0.018, { c: p.c3 });
        if (roomy && p.density > 0.65) dotTrail(p, [[hx - 0.62 * s, hy - 0.2], [hx - 0.75 * s, hy - 0.55]], 3, 0.03, 0.016, { c: p.c3 });
      }
    } },
  { id: "hr-red-heart-trail", name: "Red Heart Trail", note: "A trail of red hearts shrinking from the tip to the cuticle, joined by dots.", tones: ["red", "nude"], occasions: ["date", "party"],
    look: { base: "#F5DCD8", c1: "#C3122A", c2: "#C3122A", size: 1, density: 0.6 }, controls: ["c1", "size", "density"], labels: { c1: "Heart colour" },
    draw: (p) => { const s = side(p), path = mirror(bez([0.55, p.L - 0.45], [-0.45, p.L * 0.68], [0.5, p.L * 0.35], [-0.25, 0.4], 40), s), n = p.count(3, 6); for (let k = 0; k < n; k++) { const pt = path[Math.round((k / (n - 1)) * 32)], r = (0.22 - 0.13 * (k / (n - 1))) * p.size; p.fill(P.heart(pt[0], pt[1], r, (k % 2 ? 0.3 : -0.3) * s), { c: p.c1 }); } dotTrail(p, path.slice(33), 4, 0.03, 0.014, { c: p.c1 }); } },
  { id: "hr-mini-pink-hearts", name: "Mini Pink Hearts", note: "Tiny pink hearts, a few outlined, scattered over milky pink.", tags: ["minimal"], tones: ["pink", "white"], occasions: ["everyday", "date"],
    look: { base: "#F7E6E8", c1: "#E2557E", c2: "#F28DAA", size: 1, density: 0.55 }, controls: ["c1", "c2", "size", "density"], labels: { c1: "Heart colour", c2: "Second heart colour" },
    draw: (p) => p.scatter(p.count(4, 12), { min: 0.26 * p.size }).forEach(([x, y], i) => { const h = P.heart(x, y, (0.1 + p.rand() * 0.05) * p.size, (p.rand() - 0.5) * 0.8); p.fill(h, i % 4 === 3 ? { c: p.c1, w: 0.016 } : { c: i % 2 ? p.c2 : p.c1 }); }) },
  { id: "hr-golden-love", name: "Golden Love", note: "An outlined gold heart with a halo of gold beads and a gold micro tip.", tones: ["gold", "nude", "white"], occasions: ["date", "bridal", "festive"],
    look: { base: "#F4E2DC", c1: "#D9B26A", c2: "#D9B26A", metal: 1, size: 1, line: 1, place: "center" }, controls: ["c1", "size", "line", "place", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { p.fill(p.tipBand(0.06), { c: p.c1, m: 1 }); p.motif(() => { p.fill(P.heart(0, 0, 0.42, 0), { c: p.c1, w: 0.045 * p.lw, m: 1, h: 0.3 }); for (let i = 0; i < 7; i++) { const a = Math.PI * 0.15 + (i * Math.PI * 0.7) / 6; p.fill(P.circle(Math.cos(a) * 0.62, Math.sin(a) * 0.55 + 0.02, 0.035), { c: p.c1, m: 1, h: 0.5 }); } }); } },
  { id: "hr-valentine-ribbon", name: "Valentine Ribbon", note: "A red ribbon that ties itself into a heart on blush pink.", tones: ["red", "pink"], occasions: ["date", "festive"],
    look: { base: "#F6D9DC", c1: "#B8142E", c2: "#B8142E", size: 1, line: 1 }, controls: ["c1", "size", "line"], labels: { c1: "Ribbon colour" },
    draw: (p) => { const s = side(p), sz = p.size, cx = 0, cy = p.L * 0.55, h = (pts: Pt[]) => pts.map(([x, y]): Pt => [cx + x * sz * s, cy + y * sz]);
      ribbon(p, h(P_curve([[-0.95, -1.4], [-0.3, -0.85], [0.2, -0.45], [0.45, 0.05], [0.25, 0.42], [-0.05, 0.3], [0, 0], [-0.1, 0.3], [-0.45, 0.4], [-0.55, 0.0], [-0.2, -0.45], [0.6, -0.9], [0.95, -1.3]])), 0.03, 0.07, 0.02, { c: p.lg(-1, 0, 1, p.L, [[0, lighten(p.c1, 0.15)], [1, darken(p.c1, 0.15)]]) }); } },
  { id: "hr-heart-confetti", name: "Heart Confetti", note: "Confetti hearts in five sweet colours with a pinch of glitter.", tags: ["trending"], tones: ["multi", "pink"], occasions: ["party", "vacation", "date"],
    look: { base: "#FFF4F4", c1: "#F06A8A", c2: "#FFC94A", density: 0.6, glitter: 0.6 }, controls: ["density", "glitter"],
    draw: (p) => { const cs = ["#F06A8A", "#FFC94A", "#7FC8F8", "#B79CF2", "#E8473F"]; for (const [x, y] of p.scatter(p.count(6, 14), { min: 0.24, edge: 1 })) p.fill(P.heart(x, y, 0.08 + p.rand() * 0.06, (p.rand() - 0.5) * 2), { c: cs[Math.floor(p.rand() * cs.length)], g: 0.3 }); p.glitterFade(0, p.L, 0.2, 0.5); } },
  { id: "hr-negative-space-hearts", name: "Negative Space Hearts", note: "Hearts cut out of rich red polish, showing the natural nail.", tones: ["red", "nude"], occasions: ["date", "party", "office"],
    look: { base: "#8E1027", c1: "#8E1027", c2: "#8E1027", size: 1, density: 0.5 }, controls: ["size", "density"],
    draw: (p) => { const pts = p.scatter(p.count(1, 4), { min: 0.55 * p.size, y0: p.L * 0.25 }); pts.forEach(([x, y], i) => { const r = (i ? 0.16 : 0.24) * p.size; p.fill(P.heart(x, y, r, (p.rand() - 0.5) * 0.5), { bare: true }); }); } },
]);

// =====================================================================================================
// E. MATTE LUXURY
// =====================================================================================================
/** two colour blocks split by a thin gold line; `a`/`b` are the line's heights (fractions of the nail) on each side */
function divide(p: Pen, a: number, b: number, bend = 0.12) {
  const s = side(p), y0 = p.L * a, y1 = p.L * b, line = mirror(bez([-1.3, y0], [-0.4, y0 + (y1 - y0) * 0.3 + bend], [0.4, y0 + (y1 - y0) * 0.7 + bend], [1.3, y1], 40), s);
  p.fill(P.poly([...line, [1.6, -0.6], [-1.6, -0.6]]), { c: p.c2 });
  p.fill(above(line, p), { c: p.c1 });
  // the gold strip: a metal stroke with a lit edge, raised a touch like real foil tape
  ribbon(p, line, 0.05, 0.085, 0.05, { c: p.lg(-1, 0, 1, p.L, [[0, lighten(p.c3, 0.3)], [0.5, p.c3], [1, darken(p.c3, 0.15)]]), m: 1, h: 0.3 });
  ribbon(p, offset(line, 0.012), 0.012, 0.022, 0.012, { c: lighten(p.c3, 0.55), m: 1 });
  return line;
}
const MATTE = col("matte", "standard", [
  { id: "ml-matte-mocha-gold", name: "Matte Mocha Gold", note: "Dusty rose and mocha blocks parted by a fine gold line, velvet matte.", tags: ["trending", "minimal"], tones: ["nude", "pink", "gold"], occasions: ["office", "everyday", "date"], shapes: ["square", "squoval", "coffin", "oval", "almond"],
    look: { base: "#C9A08E", finish: "matte", c1: "#A06A67", c2: "#C29C88", c3: "#D9B26A", metal: 1 }, controls: ["c1", "c2", "c3", "line", "finish", "metal"], labels: { c1: "Top colour", c2: "Lower colour", c3: "Gold line colour" },
    draw: (p) => { const t = [0.8, 0.62, 0.86, 0.7, 0.76][p.seed % 5]; divide(p, t, t - 0.5); } },
  { id: "ml-nude-gold-divide", name: "Nude Gold Divide", note: "Two nudes side by side, parted lengthwise by a gold line.", tags: ["minimal"], tones: ["nude", "gold"], occasions: ["office", "everyday"],
    look: { base: "#D9B8A6", finish: "matte", c1: "#E6CDBE", c2: "#BE957F", c3: "#D9B26A", metal: 1 }, controls: ["c1", "c2", "c3", "line", "finish"], labels: { c1: "First colour", c2: "Second colour", c3: "Gold line colour" },
    draw: (p) => { const s = side(p), l: Pt[] = bez([-0.35, -0.3], [-0.1, p.L * 0.35], [0.15, p.L * 0.7], [0.4, p.L + 0.4], 40).map(([x, y]): Pt => [x * s, y]);
      p.fill(P.poly([...l, [1.6 * s, p.L + 1], [1.6 * s, -0.6]]), { c: p.c2 }); p.fill(P.poly([...l, [-1.6 * s, p.L + 1], [-1.6 * s, -0.6]]), { c: p.c1 }); ribbon(p, l, 0.04, 0.07, 0.04, { c: p.c3, m: 1, h: 0.25 }); } },
  { id: "ml-dusty-rose-gold", name: "Dusty Rose Gold", note: "Velvet dusty rose with a gold micro tip and three gold beads at the cuticle.", tones: ["pink", "gold"], occasions: ["office", "date", "bridal"],
    look: { base: "#B57C7E", finish: "matte", c1: "#D9B26A", c2: "#D9B26A", metal: 1 }, controls: ["c1", "depth", "finish", "metal"], labels: { c1: "Gold colour", depth: "Gold tip depth" },
    draw: (p) => { p.fill(p.tipBand(0.07 * p.depth + 0.02), { c: p.c1, m: 1, h: 0.2 }); for (const x of [-0.16, 0, 0.16]) { const y = p.cutY(x) + 0.3 + (x ? 0 : 0.03), r = x ? 0.035 : 0.048; p.fill(P.circle(x, y, r), { c: p.c1, m: 1, h: 0.6 }); p.dome(P.circle(x, y, r), x, y, r, 0.6); } } },
  { id: "ml-espresso-matte", name: "Espresso Matte", note: "Espresso velvet with two nested gold chevrons at the tip.", tones: ["black", "gold"], occasions: ["office", "party"],
    look: { base: "#3A2620", finish: "matte", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "depth", "line", "finish"], labels: { c1: "Gold colour" },
    draw: (p) => { for (const k of [0, 1]) { const d = (tipDepth(p, 0.4) + k * 0.22) * p.depth, cy = p.tipY(0) - d, sl = Math.min(p.tipY(-0.95), p.tipY(0.95)) - 0.12 - k * 0.22; p.fill(P.poly([[-1.3, sl], [0, cy], [1.3, sl]], false), { c: p.c1, w: (0.03 - k * 0.008) * p.lw, m: 1, join: "miter" }); } } },
  { id: "ml-sage-green-gold", name: "Sage Green Gold", note: "Soft sage velvet with a gold half moon traced at the cuticle.", tags: ["minimal"], tones: ["green", "gold"], occasions: ["office", "everyday"],
    look: { base: "#A3B096", finish: "matte", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "line", "finish"], labels: { c1: "Gold colour" },
    draw: (p) => { const r = 0.62, top: Pt[] = p.frame.cut.map(([x, y]) => [x * 0.86, y + r * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - x * x)))] as Pt).filter(([x]) => Math.abs(x) < 0.84); ribbon(p, top, 0.015, 0.075, 0.015, { c: p.c1, m: 1, h: 0.2 }); p.fill(P.circle(0, top[Math.floor(top.length / 2)][1] + 0.16, 0.04), { c: p.c1, m: 1, h: 0.5 }); } },
  { id: "ml-burgundy-matte", name: "Burgundy Matte", note: "Burgundy velvet crossed by a bare diagonal stripe edged in gold.", tones: ["red", "gold", "nude"], occasions: ["party", "office", "festive"],
    look: { base: "#5E1225", finish: "matte", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "line", "finish"], labels: { c1: "Gold colour" },
    draw: (p) => { const s = side(p), y = p.L * 0.55, a = mirror(bez([-1.3, y - 0.5], [-0.4, y - 0.25], [0.4, y + 0.05], [1.3, y + 0.35], 30), s), b = offset(a, -0.22); p.fill(P.poly([...a, ...b.slice().reverse()]), { bare: true }); for (const l of [a, b]) ribbon(p, l, 0.03, 0.04, 0.03, { c: p.c1, m: 1 }); } },
  { id: "ml-black-gold-diagonal", name: "Black Gold Diagonal", note: "Black velvet with a broad diagonal band of brushed gold foil.", tones: ["black", "gold"], occasions: ["party", "festive"],
    look: { base: "#141214", finish: "matte", c1: "#D7AE5E", c2: "#D7AE5E", metal: 1, size: 1 }, controls: ["c1", "size", "finish", "metal"], labels: { c1: "Gold colour", size: "Band width" },
    draw: (p) => { const s = side(p), y = p.L * 0.5, w = 0.45 * p.size, a = mirror(bez([-1.3, y - 0.7], [-0.4, y - 0.4], [0.4, y - 0.05], [1.3, y + 0.25], 30), s), b = offset(a, -w); p.fill(P.poly([...a, ...b.slice().reverse()]), { c: p.lg(-1, y - 1, 1, y + 1, [[0, darken(p.c1, 0.2)], [0.3, lighten(p.c1, 0.3)], [0.55, p.c1], [0.8, lighten(p.c1, 0.2)], [1, darken(p.c1, 0.1)]]), m: 1, h: 0.15 });
      for (let i = 0; i < 24; i++) { const t = p.rand(), u = a[Math.floor(t * (a.length - 1))], v = b[Math.floor(t * (b.length - 1))]; p.fill(P.line(u, v), { c: alpha(lighten(p.c1, 0.4), 0.25), w: 0.006, m: 1 }); } } },
  { id: "ml-cream-caramel", name: "Cream Caramel", note: "Cream, caramel and toffee blocks stepping down the nail, lined in gold.", tags: ["trending"], tones: ["nude", "orange", "gold"], occasions: ["office", "everyday", "date"],
    look: { base: "#F1E1CF", finish: "matte", c1: "#C98F5A", c2: "#8A5532", c3: "#D9B26A", metal: 1 }, controls: ["c1", "c2", "c3", "finish"], labels: { c1: "Caramel", c2: "Toffee", c3: "Gold line colour" },
    draw: (p) => { const s = side(p), mk = (f: number): Pt[] => mirror(bez([-1.3, p.L * f + 0.35], [-0.4, p.L * f + 0.25], [0.4, p.L * f - 0.05], [1.3, p.L * f - 0.3], 30), s), l1 = mk(0.42), l2 = mk(0.72);
      p.fill(above(l1, p), { c: p.c1 }); p.fill(above(l2, p), { c: p.c2 }); for (const l of [l1, l2]) ribbon(p, l, 0.03, 0.05, 0.03, { c: p.c3, m: 1, h: 0.2 }); } },
  { id: "ml-taupe-luxury", name: "Taupe Luxury", note: "Taupe velvet with a gold V outlining the tip.", tones: ["nude", "gold"], occasions: ["office", "everyday"], shapes: ["coffin", "square", "almond", "stiletto"],
    look: { base: "#A99083", finish: "matte", c1: "#D9B26A", c2: "#C7B2A6", metal: 1, line: 1 }, controls: ["c1", "c2", "depth", "line", "finish"], labels: { c1: "Gold colour", c2: "Tip colour" },
    draw: (p) => { const d = tipDepth(p, 0.5) * p.depth, cy = p.tipY(0) - d, sl = Math.min(p.tipY(-0.95), p.tipY(0.95)) - 0.06, V: Pt[] = [[-1.4, sl], [0, cy], [1.4, sl]]; p.fill(P.poly([...V, [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c2 }); p.fill(P.poly(V, false), { c: p.c1, w: 0.07 * p.lw, m: 1, join: "miter" }); } },
  { id: "ml-soft-mauve", name: "Soft Mauve", note: "Mauve on mauve: a deeper wave at the tip with gold riding its crest.", tones: ["purple", "pink", "gold"], occasions: ["office", "date", "everyday"],
    look: { base: "#B99AA6", finish: "matte", c1: "#8E6A7A", c2: "#8E6A7A", c3: "#D9B26A", metal: 1 }, controls: ["c1", "c3", "depth", "finish"], labels: { c1: "Wave colour", c3: "Gold line colour" },
    draw: (p) => { const s = side(p), y = p.L - (0.9 + 0.4 * p.L * 0.15) * p.depth, w: Pt[] = mirror(Array.from({ length: 41 }, (_, i) => { const x = -1.3 + (2.6 * i) / 40; return [x, y + 0.22 * Math.sin(x * 2.6 + 0.6)] as Pt; }), s); p.fill(above(w, p), { c: p.c1 }); ribbon(p, w, 0.02, 0.05, 0.02, { c: p.c3, m: 1, h: 0.2 }); } },
]);

// =====================================================================================================
// F. SWIRLS & RIBBONS
// =====================================================================================================
/** a flowing ribbon through a few control points, mirrored on alternate fingers and scaled about the nail's middle */
const flow = (p: Pen, ctl: Pt[], s = side(p)): Pt[] => mirror(P_curve(ctl.map(([x, y]): Pt => [x, p.L * y])), s);
/** banded swirl field: colour stops cycled along warped stripes */
function swirlField(p: Pen, cols: string[], o: { freq?: number; warp?: number; angle?: number; sharp?: number; alpha?: number; m?: number } = {}) {
  const C = cols.map(rgb), f = (o.freq ?? 2.2) / p.size, wp = o.warp ?? 1.6, a = (o.angle ?? 0.6) + p.rot, ca = Math.cos(a), sa = Math.sin(a), sd = p.seed * 2.3, sh = o.sharp ?? 0.22;
  field(p, (x, y) => {
    const u = x * ca + y * sa, w = fbm(x * 0.9 + sd, y * 0.6, 4, 3), t = ((u + w * wp) * f) % 1, k = ((t + 1) % 1) * C.length, i = Math.floor(k), fr = k - i, e = ss(1 - sh, 1, fr);
    return [lerp3(C[i % C.length], C[(i + 1) % C.length], e), o.alpha ?? 1, o.m ?? 0];
  });
}
const SWIRLS = col("swirls", "detailed", [
  { id: "sr-burgundy-waves", name: "Burgundy Waves", note: "Two burgundy waves rolling across bare nude, swelling and tapering like brush strokes.", tags: ["trending"], tones: ["red", "nude"], occasions: ["office", "date", "party"],
    look: { base: "#F0D2CA", c1: "#6E1026", c2: "#9C2C44", line: 1 }, controls: ["c1", "c2", "line"], labels: { c1: "Wave colour", c2: "Second wave colour" },
    draw: (p) => { ribbon(p, flow(p, [[-1.3, 0.35], [-0.5, 0.48], [0.2, 0.75], [0.9, 0.82], [1.3, 1.05]]), 0.02, 0.13, 0.01, { c: p.lg(-1, 0, 1, p.L, [[0, p.c1], [1, darken(p.c1, 0.15)]]) }); ribbon(p, flow(p, [[-1.3, 0.58], [-0.6, 0.66], [0.1, 0.92], [0.8, 1.02]]), 0.01, 0.07, 0.006, { c: p.c2 }); } },
  { id: "sr-white-silk", name: "White Silk", note: "Folds of white silk drifting over sheer pink, each with a soft shaded edge.", tags: ["bridal", "minimal"], tones: ["white", "pink"], occasions: ["bridal", "office", "everyday"],
    look: { base: "#F3D9D6", c1: "#FFFFFF", c2: "#E9DCDC", line: 1 }, controls: ["c1", "c2", "line"], labels: { c1: "Silk colour", c2: "Shadow colour" },
    draw: (p) => { for (const [k, c] of [[0, 0.3], [0.22, 0.55], [0.46, 0.8]] as Pt[]) { const l = flow(p, [[-1.3, c - 0.05], [-0.5, c + 0.1 - k * 0.2], [0.3, c + 0.02], [1.3, c + 0.2]]); ribbon(p, offset(l, -0.03), 0.01, 0.08, 0.01, { c: p.c2 }); ribbon(p, l, 0.01, 0.075, 0.008, { c: p.c1, h: 0.15 }); } } },
  { id: "sr-golden-ribbon", name: "Golden Ribbon", note: "One gold ribbon looping down a milky nail, polished like real foil.", tones: ["gold", "white"], occasions: ["festive", "bridal", "party"],
    look: { base: "#F5EDE6", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "line", "metal"], labels: { c1: "Ribbon colour" },
    draw: (p) => { const l = flow(p, [[-0.7, 0.12], [0.2, 0.3], [0.45, 0.5], [0.05, 0.62], [-0.3, 0.52], [-0.05, 0.42], [0.5, 0.7], [0.2, 0.92], [-0.4, 1.06]]); ribbon(p, l, 0.015, 0.1, 0.015, { c: p.lg(-1, 0, 1, p.L, [[0, lighten(p.c1, 0.3)], [0.4, p.c1], [0.7, darken(p.c1, 0.15)], [1, lighten(p.c1, 0.15)]]), m: 1, h: 0.25 }); ribbon(p, offset(l, 0.01), 0.004, 0.014, 0.004, { c: lighten(p.c1, 0.6), m: 1 }); } },
  { id: "sr-abstract-pink", name: "Abstract Pink", note: "Soft pink shapes drift and overlap, outlined here and there in gold.", tags: ["trending"], tones: ["pink", "gold", "nude"], occasions: ["everyday", "date", "office"],
    look: { base: "#F4DED8", c1: "#E79AAE", c2: "#C8607C", c3: "#D9B26A", metal: 1, size: 1 }, controls: ["c1", "c2", "c3", "size"], labels: { c1: "First shape", c2: "Second shape", c3: "Line colour" },
    draw: (p) => { const s = side(p), blob = (cx: number, cy: number, r: number, k: number) => P.curve(Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * Math.PI * 2, rr = r * p.size * (0.8 + 0.35 * noise(Math.cos(a) * 1.3 + k, Math.sin(a) * 1.3, k)); return [cx * s + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.2]; }), true);
      const a = blob(0.5, p.L * 0.72, 0.55, 3), b = blob(-0.45, p.L * 0.35, 0.45, 7); p.fill(a, { c: p.c1 }); p.fill(b, { c: alpha(p.c2, 0.92) }); p.fill(blob(0.1, p.L * 0.52, 0.35, 11), { c: p.c3, w: 0.022, m: 1 }); p.fill(P.circle(-0.35 * s, p.L * 0.8, 0.05), { c: p.c3, m: 1, h: 0.5 }); } },
  { id: "sr-black-minimal-waves", name: "Black Minimal Waves", note: "Two hairline black waves running side by side on bare nude.", tags: ["minimal"], tones: ["black", "nude"], occasions: ["office", "everyday"],
    look: { base: "#EFD3C9", c1: "#141113", c2: "#141113", line: 1 }, controls: ["c1", "line"], labels: { c1: "Line colour" },
    draw: (p) => { for (const k of [0, 0.15]) ribbon(p, flow(p, [[-0.6 + k, -0.05], [-0.2 + k, 0.3], [0.35 + k, 0.5], [-0.1 + k, 0.78], [0.3 + k, 1.1]]), 0.006, 0.026, 0.006, { c: p.c1 }); } },
  { id: "sr-silver-twist", name: "Silver Twist", note: "Two silver glitter strands twisting around each other from cuticle to tip.", tones: ["silver", "nude"], occasions: ["party", "festive", "date"],
    look: { base: "#EBD0CB", c1: "#D8DCE2", c2: "#B9BEC7", glitter: 0.9, line: 1 }, grain: 2.4, controls: ["c1", "c2", "line", "glitter"], labels: { c1: "First strand", c2: "Second strand" },
    draw: (p) => { const s = side(p), strand = (ph: number) => Array.from({ length: 41 }, (_, i): Pt => { const t = i / 40, y = -0.1 + t * (p.L + 0.2); return [(0.12 + 0.38 * Math.sin(t * Math.PI * 2.4 + ph)) * s, y]; }); sparkleLine(p, strand(0), 0.065, [p.c1, "#FFFFFF", lighten(p.c1, 0.4)]); sparkleLine(p, strand(Math.PI), 0.065, [p.c2, "#FFFFFF", darken(p.c2, 0.1)]); } },
  { id: "sr-double-ribbon", name: "Double Ribbon", note: "A pair of parallel ribbons, rose and cream, folding across the nail.", tones: ["pink", "white", "nude"], occasions: ["everyday", "date"],
    look: { base: "#E8C8BD", c1: "#B9566B", c2: "#FFF6EE", line: 1 }, controls: ["c1", "c2", "line"], labels: { c1: "First ribbon", c2: "Second ribbon" },
    draw: (p) => { const l = flow(p, [[-1.3, 0.25], [-0.5, 0.42], [0.1, 0.6], [0.6, 0.62], [1.3, 0.9]]); ribbon(p, l, 0.1, 0.17, 0.08, { c: p.c1 }); ribbon(p, offset(l, -0.26), 0.08, 0.14, 0.07, { c: p.c2 }); } },
  { id: "sr-caramel-swirls", name: "Caramel Swirls", note: "Caramel, cream and cocoa marbled into one swirl, like stirred coffee.", tones: ["orange", "nude", "white"], occasions: ["everyday", "office", "date"],
    look: { base: "#E9D2BC", c1: "#B97A45", c2: "#5C3520", c3: "#FFF4E6", size: 1, rotate: 0 }, controls: ["c1", "c2", "c3", "size", "rotate"], labels: { c1: "Caramel", c2: "Cocoa", c3: "Cream" },
    draw: (p) => swirlField(p, [p.c3, p.c1, p.base, p.c2, p.c1], { freq: 1.3, warp: 2.4, sharp: 0.5 }) },
  { id: "sr-ocean-waves", name: "Ocean Waves", note: "Three blue waves rolling in at the tip, each crested with white foam.", tags: ["trending"], tones: ["blue", "white"], occasions: ["vacation", "everyday"],
    look: { base: "#EAF1F4", c1: "#1F6FB2", c2: "#7EC3E6", depth: 1 }, controls: ["c1", "c2", "depth"], labels: { c1: "Deep water", c2: "Shallow water", depth: "Wave height" },
    draw: (p) => { const s = side(p); for (let k = 0; k < 3; k++) { const y = p.L - (0.95 - k * 0.27) * p.depth * Math.min(1.2, p.L / 3), w = mirror(Array.from({ length: 41 }, (_, i): Pt => { const x = -1.3 + (2.6 * i) / 40; return [x, y + 0.12 * Math.sin(x * 3.2 + k * 1.7) - 0.18 * x]; }), s); p.fill(above(w, p), { c: mix(p.c2, p.c1, k / 2) }); ribbon(p, offset(w, -0.025), 0.006, 0.035, 0.006, { c: "#FFFFFF", h: 0.2 }); } } },
  { id: "sr-pastel-curves", name: "Pastel Curves", note: "Rainbow arcs in five pastels sweeping in from one side.", tones: ["multi", "pink", "blue"], occasions: ["vacation", "everyday", "party"],
    look: { base: "#FBF5F0", c1: "#F5B5C8", c2: "#B8D9F2", line: 1 }, controls: ["c1", "c2", "line"], labels: { c1: "First colour", c2: "Second colour" },
    draw: (p) => { const s = side(p), cs = [p.c1, "#FFD9A8", "#FFF1A6", "#BFE8C8", p.c2]; cs.forEach((c, k) => { const r = 0.55 + k * 0.17; p.fill(s > 0 ? P.arc(-1.05, p.L * 0.45, r, -Math.PI * 0.5, Math.PI * 0.5) : P.arc(1.05, p.L * 0.45, r, Math.PI * 0.5, Math.PI * 1.5), { c, w: 0.12 * p.lw }); }); } },
]);

// =====================================================================================================
// G. BRIDAL COLLECTION
// =====================================================================================================
const BRIDAL = col("bridal-collection", "detailed", [
  { id: "bc-royal-kundan", name: "Royal Kundan", note: "Painted kundan: a ruby set in gold, emerald drops and gold filigree on maroon.", tier: "premium", tones: ["red", "gold", "green"], occasions: ["bridal", "festive"],
    look: { base: "#6A0C1C", c1: "#D9B26A", c2: "#C2132E", c3: "#1E8A52", metal: 1, size: 1, place: "center" }, controls: ["c1", "c2", "c3", "size", "place", "metal"], labels: { c1: "Gold colour", c2: "Centre stone", c3: "Drop stones" },
    draw: (p) => { p.motif(() => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.fill(P.arc(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.13, a + 1.2, a + 5.1), { c: p.c1, w: 0.03, m: 1 }); p.fill(P.circle(Math.cos(a + 0.39) * 0.6, Math.sin(a + 0.39) * 0.6, 0.035), { c: p.c1, m: 1, h: 0.5 }); }
      gem(p, 0, 0, 0.26, p.c2, p.c1); for (const a of [-Math.PI / 2, Math.PI / 2, 0, Math.PI]) gem(p, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.09, a === Math.PI / 2 || a === -Math.PI / 2 ? p.c3 : "#F5F2EA", p.c1); }); p.fill(p.tipBand(0.06), { c: p.c1, m: 1 }); } },
  { id: "bc-bridal-red-gold", name: "Bridal Red Gold", note: "Bridal red with a gold paisley and a gold glitter tip.", tags: ["trending"], tones: ["red", "gold"], occasions: ["bridal", "festive"],
    look: { base: "#A3101F", c1: "#D9B26A", c2: "#E8C987", metal: 1, size: 1, glitter: 0.8 }, grain: 2.2, controls: ["c1", "size", "depth", "glitter", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { tipOmbre(p, { cols: [p.c1, p.c2, "#FFF0C8", darken(p.c1, 0.2)], haze: 0.7, hazeCol: p.c1, reach: 0.3, m: 0.9 }); M.paisley(p, 0.05 * side(p), p.L * 0.42, 0.5 * p.size, p.c1, 1, 0.4 * side(p)); } },
  { id: "bc-pearl-princess", name: "Pearl Princess", note: "A crescent of painted pearls at the cuticle on a lustrous pearl base.", tones: ["white", "gold"], occasions: ["bridal", "date"],
    look: { base: "#EBD3CC", c1: "#FFFDF8", c2: "#D9B26A", metal: 0.4, size: 1 }, fx: 2, controls: ["c1", "c2", "size"], labels: { c1: "Pearl colour", c2: "Gold line colour" },
    draw: (p) => { const arc: Pt[] = p.frame.cut.filter(([x]) => Math.abs(x) < 0.8).map(([x, y]) => [x * 0.95, y + 0.48 + 0.12 * (1 - x * x)]); p.fill(P.curve(offset(arc, -0.14)), { c: p.c2, w: 0.018, m: 1 }); for (let x = -0.72; x <= 0.73; x += 0.18 * p.size) { const y = yAt(arc, x), r = (0.085 + 0.025 * (1 - Math.abs(x))) * p.size; p.fill(P.circle(x, y, r), { c: p.rg(x - r * 0.3, y + r * 0.3, 0, r * 1.1, [[0, "#FFFFFF"], [0.6, p.c1], [1, mix(p.c1, "#C9B8B0", 0.6)]]), m: 0.25, h: 0.6 }); p.dome(P.circle(x, y, r), x, y, r, 0.8); } } },
  { id: "bc-champagne-bride", name: "Champagne Bride", note: "Sheer champagne with a gold-glitter half moon, a gold arc and one crystal.", tones: ["gold", "nude", "white"], occasions: ["bridal", "party"],
    look: { base: "#EBD3C0", c1: "#CFA45A", c2: "#FFFFFF", metal: 1, glitter: 0.8 }, grain: 2.2, controls: ["c1", "glitter", "metal"], labels: { c1: "Glitter colour" },
    draw: (p) => { const top: Pt[] = p.frame.cut.map(([x, y]) => [x, y + 0.8 * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - x * x)))]); microGlitter(p, (x, y) => (y < yAt(top, x) ? 0.9 : 0), { cols: [p.c1, "#FFF6DE", darken(p.c1, 0.15)], haze: 0.8, hazeCol: p.c1 }); p.fill(P.curve(offset(top, -0.07)), { c: p.c1, w: 0.02, m: 1 }); gem(p, 0, yAt(top, 0) + 0.22, 0.07, p.c2, p.c1); } },
  { id: "bc-golden-mehndi", name: "Golden Mehndi", note: "Fine gold mehndi: a half mandala at the tip, a vine and a dotted border.", tags: ["trending"], tones: ["gold", "nude"], occasions: ["bridal", "festive"],
    look: { base: "#EBCDB9", c1: "#A8721F", c2: "#A8721F", metal: 1, size: 1, line: 1 }, controls: ["c1", "size", "line", "metal"], labels: { c1: "Mehndi colour" },
    draw: (p) => { M.mandala(p, 0, p.L * 0.66, 0.62 * p.size, p.c1, 1, 0, 3); for (let y = 0.45; y < p.L * 0.66 - 0.7; y += 0.22) { p.fill(P.circle(0, y, 0.035), { c: p.c1, m: 1 }); p.fill(P.leaf(0, y + 0.08, 0.16, 0.06, 0.6), { c: p.c1, w: 0.012 * p.lw, m: 1 }); p.fill(P.leaf(0, y + 0.08, 0.16, 0.06, Math.PI - 0.6), { c: p.c1, w: 0.012 * p.lw, m: 1 }); } for (const sx of [-1, 1]) dotTrail(p, Array.from({ length: 12 }, (_, i): Pt => { const y = 0.25 + ((p.L - 0.5) * i) / 11; return [sx * (p.hw(y) - 0.12), y]; }), 12, 0.025, 0.025, { c: p.c1, m: 1 }); } },
  { id: "bc-pink-bridal", name: "Pink Bridal", note: "Blush pink with a scalloped white lace tip and a row of seed pearls.", tones: ["pink", "white"], occasions: ["bridal", "date"],
    look: { base: "#EBAFBB", c1: "#FFFFFF", c2: "#FFF8F2", depth: 1 }, controls: ["c1", "depth"], labels: { c1: "Lace colour" },
    draw: (p) => { const d = tipDepth(p, 0.34) * p.depth; M.laceEdge(p, d, p.c1); for (let x = -0.75; x <= 0.76; x += 0.15) { const y = p.tipY(x) - d - 0.12, r = 0.035; p.fill(P.circle(x, y, r), { c: p.c2, m: 0.2, h: 0.5 }); p.dome(P.circle(x, y, r), x, y, r, 0.7); } } },
  { id: "bc-traditional-maroon", name: "Traditional Maroon", note: "Deep maroon with a gold tip band, a gold half mandala at the cuticle and gold dots.", tones: ["red", "gold"], occasions: ["bridal", "festive"],
    look: { base: "#5A0A18", c1: "#D4AA5A", c2: "#D4AA5A", metal: 1, depth: 1 }, controls: ["c1", "depth", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { const d = 0.14 * p.depth; p.fill(vBand(p, d), { c: p.c1, m: 1, h: 0.15 }); p.fill(P.curve(vLine(p, d + 0.08)), { c: p.c1, w: 0.016, m: 1 }); M.mandala(p, 0, p.cutY(0) + 0.42, 0.42, p.c1, 1, Math.PI, 3); for (const x of [-0.25, 0, 0.25]) p.fill(P.circle(x, p.L * 0.55 + (x ? 0 : 0.1), 0.04), { c: p.c1, m: 1, h: 0.5 }); } },
  { id: "bc-crystal-wedding", name: "Crystal Wedding", note: "A real 3D crystal cluster on sheer white with a veil of micro glitter.", tier: "premium", tones: ["white", "silver"], occasions: ["bridal", "party"],
    look: { base: "#F6F0EE", c1: "#E8ECF2", c2: "#FFFFFF", glitter: 0.75, decoSize: 1, place: "base" }, decor: "diamondCluster", grain: 2.6, controls: ["c1", "decoSize", "place", "glitter"], labels: { c1: "Glitter colour" },
    draw: (p) => microGlitter(p, (x, y) => 0.18 + 0.5 * ss(p.L * 0.4, p.L, y), { cols: [p.c1, "#FFFFFF"], haze: 0.5, hazeCol: "#FFFFFF", cell: 0.022 }) },
]);

// =====================================================================================================
// H. KOREAN NAIL ART
// =====================================================================================================
const KOREAN = col("korean", "standard", [
  { id: "kr-jelly-pink", name: "Jelly Pink", note: "Sheer jelly pink that deepens towards the tip, like candy glass.", tags: ["trending", "minimal"], tones: ["pink"], occasions: ["everyday", "date"],
    look: { base: "#F3B8C6", finish: "jelly", c1: "#E8668A", c2: "#E8668A", fade: 0.6 }, fx: 4, controls: ["c1", "fade"], labels: { c1: "Jelly colour", fade: "Gradient intensity" },
    draw: (p) => p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.05)], [1 - 0.6 * p.fade, alpha(p.c1, 0.35)], [1, alpha(p.c1, 0.85)]]) }) },
  { id: "kr-glass-strawberry", name: "Glass Strawberry", note: "Strawberry jelly glass with tiny painted strawberries floating inside.", tones: ["red", "pink"], occasions: ["vacation", "everyday", "date"],
    look: { base: "#F4A9B3", finish: "jelly", c1: "#E5343F", c2: "#E5343F", size: 1, density: 0.4 }, fx: 4, controls: ["c1", "size", "density"], labels: { c1: "Strawberry colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.1)], [1, alpha(p.c1, 0.55)]]) }); for (const [x, y] of p.scatter(p.count(1, 4), { min: 0.5 * p.size })) M.strawberry(p, x, y, 0.3 * p.size, p.c1, (p.rand() - 0.5) * 0.8); } },
  { id: "kr-aurora-chrome", name: "Aurora Chrome", note: "Milky white glazed in a pink-to-lilac-to-blue aurora that shifts with the light.", tags: ["trending"], tones: ["white", "pink", "purple", "blue"], occasions: ["everyday", "party", "bridal"],
    look: { base: "#F3EEF2", c1: "#F7C6DA", c2: "#BFD6F7", metal: 0.6 }, fx: 2, controls: ["c1", "c2", "metal"], labels: { c1: "First glow", c2: "Second glow" },
    draw: (p) => p.fill(p.full(), { c: p.lg(-1 * side(p), 0, 1 * side(p), p.L, [[0, alpha(p.c1, 0.75)], [0.5, alpha(mix(p.c1, p.c2, 0.5), 0.55)], [1, alpha(p.c2, 0.75)]]), m: 0.6 }) },
  { id: "kr-peach-aura", name: "Peach Aura", note: "A soft peach glow blooming from the middle of a milky nail.", tags: ["trending", "minimal"], tones: ["orange", "white"], occasions: ["everyday", "office", "date"],
    look: { base: "#FBEFE8", c1: "#F7A07A", c2: "#F7A07A", size: 1, fade: 0.7 }, controls: ["c1", "size", "fade"], labels: { c1: "Aura colour", size: "Aura size", fade: "Softness" },
    draw: (p) => { const [x, y] = [0, p.L * 0.5]; p.fill(p.full(), { c: p.rg(x, y, 0, 0.95 * p.size, [[0, alpha(p.c1, 0.95)], [0.25 + 0.35 * (1 - p.fade), alpha(p.c1, 0.6)], [1, alpha(p.c1, 0)]]) }); } },
  { id: "kr-lavender-jelly", name: "Lavender Jelly", note: "Lavender jelly glass with silver flakes suspended in it.", tones: ["purple", "silver"], occasions: ["everyday", "party"],
    look: { base: "#D9C6EE", finish: "jelly", c1: "#A47BD8", c2: "#E3E6EA", density: 0.5 }, fx: 4, controls: ["c1", "c2", "density"], labels: { c1: "Jelly colour", c2: "Flake colour" },
    draw: (p) => { p.fill(p.full(), { c: alpha(p.c1, 0.4) }); flakes(p, p.count(6, 22), [p.c2, lighten(p.c2, 0.4)], 0.06, { m: 1, shape: "leaf" }); } },
  { id: "kr-honey-glaze", name: "Honey Glaze", note: "Amber honey glass glowing gold at the tip.", tones: ["orange", "gold"], occasions: ["everyday", "office", "vacation"],
    look: { base: "#F2C98A", finish: "jelly", c1: "#D58A1E", c2: "#F7D27A", metal: 0.35 }, fx: 4, controls: ["c1", "c2", "metal"], labels: { c1: "Honey colour", c2: "Glow colour" },
    draw: (p) => p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c2, 0.15)], [0.55, alpha(p.c1, 0.5)], [1, alpha(darken(p.c1, 0.15), 0.85)]]), m: 0.35 }) },
  { id: "kr-milky-peach", name: "Milky Peach", note: "Milky peach that warms to a blush tip, with a whisper of pearl shimmer.", tags: ["minimal"], tones: ["orange", "white", "pink"], occasions: ["everyday", "office", "bridal"],
    look: { base: "#FBE7DD", c1: "#F4A99A", c2: "#FFFFFF", glitter: 0.25, fade: 0.6 }, grain: 3, controls: ["c1", "fade", "glitter"], labels: { c1: "Blush colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, p.L * (0.2 + 0.4 * (1 - p.fade)), 0, p.L, [[0, alpha(p.c1, 0)], [1, alpha(p.c1, 0.8)]]) }); microGlitter(p, () => 0.12, { cols: [p.c2, "#FFF1EA"], haze: 0.15, hazeCol: "#FFFFFF", cell: 0.03, m: 0.4 }); } },
  { id: "kr-pearl-aura", name: "Pearl Aura", note: "A rose aura glowing through white pearl.", tones: ["white", "pink"], occasions: ["bridal", "everyday", "date"],
    look: { base: "#F7F0EE", c1: "#EE8FAE", c2: "#EE8FAE", metal: 0.45, size: 1 }, fx: 2, controls: ["c1", "size", "metal"], labels: { c1: "Aura colour", size: "Aura size" },
    draw: (p) => p.fill(p.full(), { c: p.rg(0, p.L * 0.55, 0, 0.85 * p.size, [[0, alpha(p.c1, 0.85)], [0.5, alpha(p.c1, 0.35)], [1, alpha(p.c1, 0)]]), m: 0.45 }) },
  { id: "kr-soft-blue-glass", name: "Soft Blue Glass", note: "Clear blue glass with raised gel domes that catch the light like water.", tones: ["blue", "white"], occasions: ["vacation", "everyday"],
    look: { base: "#CFE3F4", finish: "jelly", c1: "#7DB2E6", c2: "#FFFFFF", density: 0.5, size: 1 }, fx: 4, controls: ["c1", "density", "size"], labels: { c1: "Glass colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.15)], [1, alpha(p.c1, 0.5)]]) }); for (const [x, y] of p.scatter(p.count(3, 9), { min: 0.32 * p.size })) { const r = (0.07 + p.rand() * 0.1) * p.size, c = P.circle(x, y, r); p.fill(c, { c: alpha(lighten(p.c1, 0.3), 0.5) }); p.dome(c, x, y, r, 0.9); p.fill(P.ellipse(x - r * 0.35, y + r * 0.35, r * 0.25, r * 0.13, -0.6), { c: p.c2, a: 0.9 }); } } },
]);

// =====================================================================================================
// I. PREMIUM FLORAL
// =====================================================================================================
const FLORAL = col("premium-floral", "detailed", [
  { id: "pf-white-daisy", name: "White Daisy", note: "One big white daisy with a sunny centre, opening across the nail.", tags: ["trending"], tones: ["white", "nude"], occasions: ["everyday", "vacation"],
    look: { base: "#EFD5CC", c1: "#FFFFFF", c2: "#F5C33B", size: 1, place: "center" }, controls: ["c1", "c2", "size", "place", "rotate"], labels: { c1: "Petal colour", c2: "Centre colour" },
    draw: (p) => p.motif(() => M.daisy(p, 0, 0, 1.7, p.c1, p.c2, 0.2)) },
  { id: "pf-golden-rose", name: "Golden Rose", note: "A rose drawn in fine gold line, with two leaves.", tones: ["gold", "nude", "black"], occasions: ["date", "office", "festive"],
    look: { base: "#F1DBD3", c1: "#D2A75A", c2: "#D2A75A", metal: 1, size: 1, line: 1, place: "center" }, controls: ["c1", "size", "line", "place", "rotate", "metal"], labels: { c1: "Line colour" },
    draw: (p) => p.motif(() => { const st = { c: p.c1, w: 0.036 * p.lw, m: 1 }; p.fill(P.spiral(0, 0.05, 0.3, 2.1, 0.3), st); p.fill(P.arc(0, 0.02, 0.38, Math.PI * 0.95, Math.PI * 2.05), st); p.fill(P.arc(0, 0.1, 0.42, -0.1, Math.PI * 1.1), st); p.fill(P.curve([[-0.1, -0.38], [0.02, -0.7], [0.1, -1.0]]), st); p.fill(P.leaf(-0.05, -0.62, 0.32, 0.12, -2.6), st); p.fill(P.leaf(0.08, -0.82, 0.3, 0.11, -0.4), st); }) },
  { id: "pf-lavender-garden", name: "Lavender Garden", note: "Sprigs of lavender rising from the cuticle on milky white.", tones: ["purple", "green", "white"], occasions: ["everyday", "vacation"],
    look: { base: "#F6F1F2", c1: "#9C7AD1", c2: "#6E8A5E", density: 0.5, size: 1 }, controls: ["c1", "c2", "density", "size"], labels: { c1: "Flower colour", c2: "Stem colour" },
    draw: (p) => { const n = p.count(2, 4); for (let k = 0; k < n; k++) { const x0 = -0.5 + (k / Math.max(1, n - 1)) * 1, h = p.L * (0.55 + 0.25 * p.rand()) * p.size, lean = (p.rand() - 0.5) * 0.35, tip: Pt = [x0 + lean, 0.1 + h]; p.fill(P.curve([[x0, 0.05], [x0 + lean * 0.5, 0.05 + h * 0.5], tip]), { c: p.c2, w: 0.022 }); for (let i = 0; i < 9; i++) { const t = 0.5 + (i / 8) * 0.5, y = 0.05 + h * t, x = x0 + lean * t; for (const sx of [-1, 1]) p.fill(P.ellipse(x + sx * 0.045, y, 0.045, 0.028, sx * 0.6), { c: i % 2 ? p.c1 : lighten(p.c1, 0.25) }); } } } },
  { id: "pf-blue-porcelain", name: "Blue Porcelain", note: "Cobalt chinoiserie on porcelain white: a peony, curling vines and dots.", tags: ["trending"], tones: ["blue", "white"], occasions: ["office", "everyday", "bridal"],
    look: { base: "#F8F8F6", c1: "#1F3F94", c2: "#5A7CC8", size: 1, place: "center" }, controls: ["c1", "c2", "size", "place"], labels: { c1: "Cobalt", c2: "Light blue" },
    draw: (p) => { const s = side(p); p.motif(() => { M.blossom(p, 0, 0, 0.7, p.c2, p.c1, 0.3); p.fill(P.flower(0, 0, 0.42, 5, 0.9, 0.6), { c: p.c1, w: 0.02 }); }); p.fill(P.spiral(0.45 * s, p.L * 0.82, 0.22, 1.6, 0), { c: p.c1, w: 0.02 }); p.fill(P.spiral(-0.45 * s, p.L * 0.2, 0.2, 1.6, Math.PI), { c: p.c1, w: 0.02 }); for (const [x, y] of [[-0.55, p.L * 0.75], [0.6, p.L * 0.35], [-0.2, p.L * 0.9]] as Pt[]) p.fill(P.circle(x * s, y, 0.04), { c: p.c1 }); } },
  { id: "pf-mini-tulips", name: "Mini Tulips", note: "A little row of tulips in spring colours along the cuticle.", tones: ["pink", "red", "green"], occasions: ["everyday", "vacation"],
    look: { base: "#FBF3EE", c1: "#EE6F8E", c2: "#F7B23B", size: 1, density: 0.5 }, controls: ["c1", "c2", "size", "density"], labels: { c1: "First tulip", c2: "Second tulip" },
    draw: (p) => { const n = p.count(2, 4); for (let k = 0; k < n; k++) { const x = (n === 1 ? 0 : -0.5 + k / (n - 1)) * 0.95, y = p.cutY(x) + 0.8 + (k % 2) * 0.25; M.tulip(p, x, y, 0.5 * p.size, k % 2 ? p.c2 : p.c1, "#5E8C4E", (p.rand() - 0.5) * 0.4); } } },
  { id: "pf-rose-petals", name: "Rose Petals", note: "Loose rose petals falling across sheer blush, each shaded to its curled edge.", tones: ["pink", "red"], occasions: ["date", "bridal"],
    look: { base: "#F6E1E0", c1: "#D94B6A", c2: "#F29AAE", density: 0.5, size: 1 }, controls: ["c1", "c2", "density", "size"], labels: { c1: "Deep petal", c2: "Light petal" },
    draw: (p) => { for (const [x, y] of p.scatter(p.count(3, 8), { min: 0.38 * p.size })) { const r = (0.16 + p.rand() * 0.1) * p.size, a = p.rand() * Math.PI * 2, c = p.rand() > 0.5 ? p.c1 : p.c2, path = P.drop(x, y, r, a); p.fill(path, { c: p.rg(x, y, 0, r * 1.5, [[0, lighten(c, 0.25)], [0.7, c], [1, darken(c, 0.25)]]) }); p.fill(P.curve([[x, y], [x + Math.cos(a + 1.57) * r * 0.8, y + Math.sin(a + 1.57) * r * 0.8]]), { c: darken(c, 0.2), w: 0.008 }); } } },
  { id: "pf-pressed-flowers", name: "Pressed Flowers", note: "Flat pressed blooms and fern leaves sealed in sheer gel, with gold leaf.", tags: ["trending"], tones: ["white", "pink", "green", "gold"], occasions: ["everyday", "bridal", "vacation"],
    look: { base: "#F2E6E2", c1: "#F6E9D7", c2: "#E8A0B4", density: 0.5, metal: 1 }, controls: ["c1", "c2", "density"], labels: { c1: "First flower", c2: "Second flower" },
    draw: (p) => { M.sprig(p, [[-0.8 * side(p), p.L * 0.15], [-0.3 * side(p), p.L * 0.45], [0.1 * side(p), p.L * 0.8]], "#8BA174", 0.18, 0.012); for (const [x, y] of p.scatter(p.count(2, 4), { min: 0.5 })) M.blossom(p, x, y, 0.32, alpha(p.rand() > 0.5 ? p.c1 : p.c2, 0.88), "#E5B85A", p.rand() * 6); flakes(p, p.count(3, 8), ["#D9B26A", "#E8C987"], 0.07, { m: 1, shape: "leaf" }); } },
  { id: "pf-tropical-bloom", name: "Tropical Bloom", note: "A coral hibiscus over a monstera leaf on warm sand.", tones: ["red", "green", "orange"], occasions: ["vacation", "party"],
    look: { base: "#F6E5D4", c1: "#EE5A52", c2: "#2E7D4F", size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Flower colour", c2: "Leaf colour" },
    draw: (p) => { const s = side(p); M.monstera(p, -0.3 * s, p.L * 0.4, 1.35 * p.size, p.c2, p.base, 0.5 * s); M.hibiscus(p, 0.25 * s, p.L * 0.7, 1.05 * p.size, p.c1, -0.3 * s); } },
  { id: "pf-sculpted-flowers", name: "Sculpted Flowers", note: "Raised gel petals sculpted in soft relief on clear nude, edged with pearl dots.", tier: "premium", tones: ["white", "nude", "pink"], occasions: ["bridal", "date", "party"],
    look: { base: "#E6C2BA", c1: "#FFFFFF", c2: "#EFB3C3", size: 1, density: 0.4 }, controls: ["c1", "c2", "size", "density"], labels: { c1: "Petal colour", c2: "Centre colour" },
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 3), { min: 0.7 * p.size })) { const r = 0.42 * p.size, a0 = p.rand(); for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2, px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5, petal = P.ellipse(px, py, r * 0.5, r * 0.3, a); p.fill(petal, { c: p.rg(px, py, 0, r * 0.55, [[0, p.c1], [1, mix(p.c1, p.c2, 0.5)]]), h: 0.35 }); p.dome(petal, px, py, r * 0.5, 0.75); } const c = P.circle(x, y, r * 0.16); p.fill(c, { c: p.c2, m: 0.3 }); p.dome(c, x, y, r * 0.16, 0.9); } } },
]);

// =====================================================================================================
// J. LUXURY STONE
// =====================================================================================================
/** banded agate: rings around an off-centre point, warped, cycling through `cols` */
function agate(p: Pen, cols: string[], o: { cx?: number; cy?: number; freq?: number; warp?: number; m?: number; edge?: string } = {}) {
  const C = cols.map(rgb), s = side(p), cx = (o.cx ?? 0.9) * s, cy = p.L * (o.cy ?? 0.85), f = (o.freq ?? 3.2) / p.size, wp = o.warp ?? 0.5, sd = p.seed * 1.9, E = o.edge ? rgb(o.edge) : null;
  field(p, (x, y) => { const r = Math.hypot(x - cx, (y - cy) * 0.8) + fbm(x * 1.3 + sd, y * 1.3, 2, 3) * wp, t = (r * f) % 1, k = Math.floor(r * f) % C.length, e = ss(0.82, 1, t); let c = lerp3(C[k], C[(k + 1) % C.length], e), m = 0; if (E && t > 0.9 && t < 0.97) { c = E; m = o.m ?? 1; } return [c, 1, m]; });
}
const STONE = col("luxury-stone", "detailed", [
  { id: "ls-pink-quartz", name: "Pink Quartz", note: "Faceted rose quartz: pale pink crystal planes, each catching light differently.", tags: ["trending"], tones: ["pink", "white"], occasions: ["everyday", "date", "bridal"],
    look: { base: "#F3C9D3", c1: "#F7D9E2", c2: "#D98DA6", size: 1, metal: 0.3 }, controls: ["c1", "c2", "size"], labels: { c1: "Light facets", c2: "Deep facets" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), pts: Pt[] = Array.from({ length: Math.round(16 / p.size) }, () => [(p.rand() * 2 - 1) * 1.1, p.rand() * (p.L + 0.4) - 0.2]), sh = pts.map(() => p.rand());
      field(p, (x, y) => { let d1 = 9, d2 = 9, k = 0; pts.forEach(([u, v], i) => { const d = Math.hypot(x - u, y - v); if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d; }); const e = ss(0.03, 0, d2 - d1); return [lerp3(lerp3(A, B, sh[k]), [255, 255, 255], e * 0.7), 1, 0.25 + 0.2 * sh[k], 0, 0.1 * sh[k]]; }); } },
  { id: "ls-black-onyx", name: "Black Onyx", note: "Polished black onyx with faint smoky bands.", tones: ["black", "white"], occasions: ["party", "office"],
    look: { base: "#0D0C0E", c1: "#2A282E", c2: "#9C98A4", size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Band colour", c2: "Light band" },
    draw: (p) => { const A = rgb(p.base), B = rgb(p.c1), Cc = rgb(p.c2), f = 2.4 / p.size, sd = p.seed * 2.1; field(p, (x, y) => { const v = (y * 0.6 + x * 0.35 + fbm(x * 1.1 + sd, y * 0.7, 3, 4) * 1.4) * f, t = v - Math.floor(v), band = ss(0.4, 0.5, t) * ss(0.95, 0.75, t), thin = ss(0.025, 0, Math.abs(t - 0.62)); return [lerp3(lerp3(A, B, band), Cc, thin * 0.7), 1]; }); } },
  { id: "ls-white-gold-marble", name: "White Gold Marble", note: "Carrara white with soft grey clouds and veins of real gold.", tags: ["trending", "bridal"], tones: ["white", "gold"], occasions: ["bridal", "office", "everyday"],
    look: { base: "#F6F4F1", c1: "#8F949C", c2: "#D9B26A", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Vein colour", c2: "Gold vein colour" },
    draw: (p) => stone(p, { vein: p.c1, cloud: "#C9CCD2", gold: p.c2, cloudA: 0.35, veinA: 0.8 }) },
  { id: "ls-amber-tortoise", name: "Amber Tortoiseshell", note: "Glassy amber tortoiseshell with a mirror-gold micro tip.", tones: ["orange", "gold", "black"], occasions: ["office", "everyday", "party"],
    look: { base: "#E39A3B", c1: "#3B1A08", c2: "#D9B26A", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Spot colour", c2: "Gold tip colour" },
    draw: (p) => { const D = rgb(p.c1), Md = rgb(mix(p.base, p.c1, 0.55)), sc = 1.6 / p.size, sd = p.seed * 4.1; field(p, (x, y) => { const n = fbm(x * sc + sd, y * sc * 0.75, 6, 4), t = ss(0.48, 0.66, n), t2 = ss(0.62, 0.74, n); return t > 0.01 ? [lerp3(Md, D, t2), t * 0.95] : null; }); p.fill(p.tipBand(0.07), { c: p.lg(-1, 0, 1, 0, [[0, lighten(p.c2, 0.3)], [0.5, p.c2], [1, darken(p.c2, 0.15)]]), m: 1 }); } },
  { id: "ls-ocean-stone", name: "Ocean Stone", note: "Sliced ocean agate in teal and sea glass, rings traced in gold.", tones: ["blue", "green", "gold"], occasions: ["vacation", "party"],
    look: { base: "#D9EEF0", c1: "#1C6E7E", c2: "#7FC6C8", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Deep band", c2: "Light band" },
    draw: (p) => agate(p, [p.c1, p.c2, "#E8F6F4", mix(p.c1, p.c2, 0.5)], { edge: "#D9B26A" }) },
  { id: "ls-jade-crystal", name: "Jade Crystal", note: "Translucent imperial jade, cloudy and deep, under glass.", tones: ["green"], occasions: ["festive", "office", "everyday"],
    look: { base: "#4E9C74", finish: "jelly", c1: "#1F6B47", c2: "#B8E3C9", size: 1 }, fx: 4, controls: ["c1", "c2", "size"], labels: { c1: "Deep jade", c2: "Cloud colour" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 1.4 / p.size, sd = p.seed * 3.3; field(p, (x, y) => { const n = fbm(x * sc + sd, y * sc * 0.7, 8, 5), w = ss(0.55, 0.8, n); return [lerp3(A, B, w), 0.35 + 0.5 * Math.abs(n - 0.5) * 2]; }); } },
  { id: "ls-amethyst-marble", name: "Amethyst Marble", note: "Lilac marble veined with deep amethyst and threads of silver.", tones: ["purple", "silver", "white"], occasions: ["party", "everyday"],
    look: { base: "#E6DAF0", c1: "#5D2E8C", c2: "#D5D9E0", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Vein colour", c2: "Silver vein colour" },
    draw: (p) => stone(p, { vein: p.c1, cloud: "#B79ED4", gold: p.c2, cloudA: 0.5, warp: 3 }) },
  { id: "ls-chocolate-marble", name: "Chocolate Marble", note: "Dark chocolate marble swirled with cream veins and a touch of gold.", tones: ["nude", "gold", "black"], occasions: ["office", "everyday", "party"],
    look: { base: "#3E2418", c1: "#F2DEC6", c2: "#D9B26A", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Vein colour", c2: "Gold vein colour" },
    draw: (p) => stone(p, { vein: p.c1, cloud: "#7A4C33", gold: p.c2, cloudA: 0.55, veinA: 0.9, warp: 2.2 }) },
  { id: "ls-pearl-granite", name: "Pearl Granite", note: "Pearly white granite flecked with charcoal and grey.", tones: ["white", "black"], occasions: ["office", "everyday"],
    look: { base: "#F1EFEC", c1: "#2B2A2E", c2: "#9E9BA2", density: 0.5, metal: 0.35 }, fx: 2, controls: ["c1", "c2", "density"], labels: { c1: "Dark fleck", c2: "Grey fleck" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), th = 0.78 - 0.12 * p.density, sd = p.seed * 5.7; field(p, (x, y) => { const n = noise(x * 22 + sd, y * 22, 3), m = noise(x * 9 + 40, y * 9, 4); if (n > th) return [A, ss(th, th + 0.04, n)]; if (m > th - 0.05) return [B, ss(th - 0.05, th, m) * 0.7]; return null; }); } },
]);

export const CURATED_DESIGNS: ArtDesign[] = [...GLITTER_OMBRE, ...BUTTERFLY, ...LUXURY_FRENCH, ...HEARTS, ...MATTE, ...SWIRLS, ...BRIDAL, ...KOREAN, ...FLORAL, ...STONE];
export { alpha };
// shared construction for the other collections (lib/nailArt/modern.ts)
export { side, fromTip, above, yAt, offset, P_curve, mirror, vLine, vBand, vStripe, tipOmbre, flow, swoop, diag };
