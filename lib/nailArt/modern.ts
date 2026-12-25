/**
 * The 2026/27 collection: ten trend-led collections researched from current salon and beauty-press coverage
 * (magnetic cat eye and velvet, Korean glass and jelly, glazed and liquid chrome, aura and nuance blends, lace and
 * coquette, modern French, stripes and prep, fine-jewellery nails, Japanese 3D gel and modern bridal).
 * Every design is a drawing program for the painter (lib/nailArt/painter.ts) plus, where the look needs it, a live shader
 * effect (cat eye, velvet, jelly glass, iridescent glaze, holographic) and raised gel relief in the height channel.
 * Artwork follows each nail's real outline, so it repaints correctly for every shape and length.
 */
import type { Shape } from "@/data/nailOptions";
import type { ArtCategory, ArtDesign, ArtTier } from "./catalog";
import { P, alpha, darken, fbm, lighten, mix, noise, rgb, type Pen, type Pt } from "./painter";
import { bez, field, gem, lerp3, microGlitter, ribbon, sparkleLine, ss, stone, tipDepth } from "./kit";
import { above, flow, mirror, offset, P_curve, side, vBand, vLine, vStripe, yAt } from "./curated";

export const MODERN_CATEGORIES = [
  { id: "magnetic", label: "Cat Eye & Velvet", code: "MG" }, { id: "glass-jelly", label: "Glass & Jelly", code: "GJ" }, { id: "liquid-chrome", label: "Liquid Chrome", code: "LC" },
  { id: "aura-nuance", label: "Aura & Nuance", code: "AN" }, { id: "lace-coquette", label: "Lace & Coquette", code: "CQ" }, { id: "modern-french", label: "Modern French", code: "MF" },
  { id: "stripes-prep", label: "Stripes & Prep", code: "SP" }, { id: "jewellery", label: "Gems & Jewellery", code: "GM" }, { id: "japanese-3d", label: "Japanese 3D Gel", code: "J3" },
  { id: "modern-bridal", label: "Modern Bridal", code: "NB" },
] as const;
type ModernId = (typeof MODERN_CATEGORIES)[number]["id"];
type Spec = Omit<ArtDesign, "code" | "cat" | "tier" | "shapes" | "tags" | "collection"> & { tier?: ArtTier; shapes?: Shape[]; tags?: string[] };
const ALL: Shape[] = ["almond", "oval", "squoval", "square", "coffin", "stiletto", "round"];
const col = (c: ModernId, tier: ArtTier, list: Spec[]): ArtDesign[] => {
  const code = MODERN_CATEGORIES.find((x) => x.id === c)!.code;
  return list.map((s, i) => ({ shapes: ALL, ...s, tags: ["new", ...(s.tags ?? [])], tier: s.tier ?? tier, cat: c as ArtCategory, collection: c, code: `${code}-${String(i + 1).padStart(2, "0")}` }));
};

// ---------- shared construction
const WHITE = "#FFFFFF";
/** a polished metal fill: bright, mid and dark bands like a mirror reflecting a room */
const chromeFill = (p: Pen, c: string, y0 = 0, y1 = p.L) => p.lg(-1, y0, 1, y1, [[0, lighten(c, 0.55)], [0.22, c], [0.42, darken(c, 0.32)], [0.58, lighten(c, 0.35)], [0.78, c], [1, darken(c, 0.2)]]);
/** a soft side vignette that makes a magnetic or glass base read as a curved, deep surface */
const depthEdge = (p: Pen, k = 0.45, c = "#0A0508") => p.fill(p.full(), { c: p.lg(-1.05, 0, 1.05, 0, [[0, alpha(c, k)], [0.28, alpha(c, 0)], [0.72, alpha(c, 0)], [1, alpha(c, k)]]) });
/** tulle: a fine triangular net (lace ground), painted only where `inside` > 0 */
function tulle(p: Pen, inside: (x: number, y: number) => number, c: string, k = 12, w = 0.15) {
  const C = rgb(c), dirs = [0, 1.047, 2.094].map((a) => [Math.cos(a + p.rot), Math.sin(a + p.rot)]);
  field(p, (x, y) => { const t = inside(x, y); if (t <= 0) return null; let d = 1; for (const [cx, sy] of dirs) { const u = (x * cx + y * sy) * k; d = Math.min(d, Math.abs(u - Math.round(u))); } const l = ss(w, w * 0.3, d); return l > 0.02 ? [C, l * 0.95 * Math.min(1, t), 0, 0, l * 0.12] : null; });
}
/** a lace flower: outlined petals, a corded centre and tiny eyelets, the way Chantilly lace is drawn */
function laceFlower(p: Pen, x: number, y: number, r: number, c: string, rot = 0) {
  const st = { c, w: 0.026 * p.lw };
  p.fill(P.flower(x, y, r, 5, rot, 0.62), st); p.fill(P.flower(x, y, r * 0.55, 5, rot + 0.6, 0.62), { c, w: 0.02 * p.lw }); p.fill(P.circle(x, y, r * 0.18), { c });
  for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * Math.PI * 2; p.fill(P.circle(x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.1, 0.02), { c }); }
}
/** a scalloped lace edge along a boundary line, with an eyelet in every scallop */
function scallops(p: Pen, line: Pt[], r: number, c: string, down = 1) {
  const x0 = line[0][0], x1 = line[line.length - 1][0];
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += r * 1.9) { const y = yAt(line, x); p.fill(P.arc(x, y, r, down > 0 ? Math.PI : 0, down > 0 ? Math.PI * 2 : Math.PI), { c, w: 0.03 * p.lw }); p.fill(P.circle(x, y - r * 0.45 * down, 0.022), { c }); }
}
/** a domed painted pearl */
function pearl(p: Pen, x: number, y: number, r: number, c = "#FFFBF5") {
  const path = P.circle(x, y, r); p.fill(path, { c: p.rg(x - r * 0.35, y + r * 0.35, 0, r * 1.15, [[0, WHITE], [0.55, c], [1, mix(c, "#B9A9A4", 0.55)]]), m: 0.2, h: 0.55 }); p.dome(path, x, y, r, 0.85);
  p.fill(P.ellipse(x - r * 0.3, y + r * 0.32, r * 0.25, r * 0.15, -0.6), { c: WHITE, a: 0.85 });
}
/** a small brilliant-cut crystal: a pointed facet star with a hot spot */
function crystal(p: Pen, x: number, y: number, r: number, c = "#F4F8FF") {
  const oct: Pt[] = Array.from({ length: 8 }, (_, i) => [x + Math.cos((i * Math.PI) / 4 + 0.39) * r, y + Math.sin((i * Math.PI) / 4 + 0.39) * r]);
  p.fill(P.poly(oct), { c: p.rg(x, y, 0, r, [[0, WHITE], [0.5, c], [1, darken(c, 0.35)]]), m: 0.6, h: 0.5 }); p.dome(P.poly(oct), x, y, r, 0.7);
  for (let i = 0; i < 8; i += 2) p.fill(P.line([x, y], oct[i]), { c: alpha(WHITE, 0.7), w: 0.006 });
  p.fill(P.star(x + r * 0.3, y + r * 0.3, r * 0.55, 4, 0.18, 0.2), { c: WHITE, a: 0.9 });
}
/** a raised gel shape: painted with a faint tint and lifted in the height channel, the way clear builder gel sculpts */
function gel(p: Pen, path: Path2D, x: number, y: number, r: number, tint: string, a = 0.22, h = 0.75) { p.fill(path, { c: alpha(tint, a), h: 0.2 }); p.dome(path, x, y, r, h); }
/** an organic blob outline */
const blob = (x: number, y: number, r: number, k: number, sq = 1, n = 14): Pt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = r * (0.78 + 0.4 * noise(Math.cos(a) * 1.4 + k, Math.sin(a) * 1.4, k)); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * sq]; });
/** voronoi cells over the plate: nearest and second-nearest distances and the cell index */
function cells(p: Pen, n: number) { const pts: Pt[] = Array.from({ length: n }, () => [(p.rand() * 2 - 1) * 1.15, p.rand() * (p.L + 0.5) - 0.25]); return (x: number, y: number) => { let d1 = 9, d2 = 9, k = 0; pts.forEach(([u, v], i) => { const d = Math.hypot(x - u, y - v); if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d; }); return { d1, d2, k }; }; }

// =====================================================================================================
// CAT EYE & VELVET: magnetic gel is still the most requested salon finish; velvet diffuses the same shimmer,
// and Korean "barcode" work pulls it into sharp horizontal lines. Magnetic gel is also used as a base under detail.
// =====================================================================================================
const MAGNETIC = col("magnetic", "detailed", [
  { id: "mg-burgundy-cat-eye", name: "Burgundy Cat Eye", note: "Deep burgundy magnetic gel with a rose-gold streak of light that moves as the hand turns.", tags: ["trending", "luxury"], tones: ["red", "gold"], occasions: ["party", "date", "festive", "everyday"],
    look: { base: "#3E0A17", c1: "#E9A2A6", c2: "#E9A2A6" }, fx: 3, controls: ["c1"], labels: { c1: "Shimmer colour" },
    draw: (p) => depthEdge(p, 0.55, "#14030A") },
  { id: "mg-barcode-magnetic", name: "Barcode Magnetic", note: "Korean linear magnetic: crisp silver lines of light pulled straight across a graphite base.", tags: ["trending", "korean"], tones: ["silver", "black"], occasions: ["party", "everyday", "office"],
    look: { base: "#1C1F26", c1: "#DCE4F2", c2: "#DCE4F2", density: 0.55, line: 1 }, fx: 3, controls: ["c1", "density", "line"], labels: { c1: "Line colour", density: "Lines" },
    draw: (p) => { depthEdge(p, 0.4); const n = p.count(4, 9), y0 = p.L * 0.22, y1 = p.L * 0.9; for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5 * p.rand())) / n, h = (0.012 + 0.03 * p.rand() * p.rand()) * p.lw; p.fill(P.rect(-1.5, y - h * 2.5, 3, h * 5), { c: alpha(p.c1, 0.12) }); p.fill(P.rect(-1.5, y - h / 2, 3, h), { c: p.lg(-1, 0, 1, 0, [[0, alpha(p.c1, 0.35)], [0.5, WHITE], [1, alpha(p.c1, 0.35)]]), m: 0.9, g: 0.6 }); } } },
  { id: "mg-midnight-velvet", name: "Midnight Velvet", note: "Navy velvet with a wide, hazy sheen and a whisper of silver dust.", tags: ["luxury"], tones: ["blue", "silver"], occasions: ["party", "date", "festive"],
    look: { base: "#0B1030", c1: "#4A5FC2", c2: "#4A5FC2", glitter: 0.6 }, fx: 5, grain: 2.6, controls: ["c1", "glitter"], labels: { c1: "Sheen colour" },
    draw: (p) => { depthEdge(p, 0.5, "#03050F"); microGlitter(p, () => 0.12, { cols: ["#E9EEFF", "#B8C6FF"], haze: 0, cell: 0.03, m: 0.9 }); } },
  { id: "mg-velvet-micro-french", name: "Velvet Micro French", note: "Blush velvet that glows from within, finished with a hairline mirror-silver French.", tags: ["trending", "everyday"], tones: ["pink", "silver"], occasions: ["everyday", "office", "date", "bridal"],
    look: { base: "#E3A9B1", c1: "#FFE6EA", c2: "#D9DEE6", metal: 1, depth: 1 }, fx: 5, controls: ["c1", "c2", "depth", "metal"], labels: { c1: "Sheen colour", c2: "Tip colour", depth: "Tip depth" },
    draw: (p) => { const d = 0.07 * p.depth + 0.03; p.fill(vBand(p, d, 0.2), { c: chromeFill(p, p.c2, p.L - 0.4, p.L), m: 1, h: 0.1 }); } },
  { id: "mg-magnetic-ombre", name: "Magnetic Ombre", note: "Plum cat eye melting into a sheer orchid tip, the magnetic light showing through.", tags: ["korean"], tones: ["purple", "pink"], occasions: ["party", "date"],
    look: { base: "#2A1840", c1: "#D9B9FF", c2: "#F2C0E6", fade: 0.6 }, fx: 3, controls: ["c1", "c2", "fade"], labels: { c1: "Shimmer colour", c2: "Tip colour" },
    draw: (p) => p.fill(p.full(), { c: p.lg(0, p.L * (0.15 + 0.35 * (1 - p.fade)), 0, p.L, [[0, alpha(p.c2, 0)], [0.6, alpha(p.c2, 0.45)], [1, alpha(p.c2, 0.88)]]) }) },
  { id: "mg-champagne-cat-eye", name: "Champagne Cat Eye", note: "Taupe magnetic gel lit with champagne, and a mirror-gold half moon traced at the cuticle.", tags: ["luxury", "everyday"], tones: ["nude", "gold"], occasions: ["office", "everyday", "date"],
    look: { base: "#6B5642", c1: "#F5DAA4", c2: "#D9B26A", metal: 1, line: 1 }, fx: 3, controls: ["c1", "c2", "line", "metal"], labels: { c1: "Shimmer colour", c2: "Gold line colour" },
    draw: (p) => { const top: Pt[] = p.frame.cut.filter(([x]) => Math.abs(x) < 0.9).map(([x, y]) => [x * 0.9, y + 0.34 + 0.32 * Math.sqrt(Math.max(0, 1 - x * x))]); ribbon(p, top, 0.012, 0.06, 0.012, { c: chromeFill(p, p.c2, 0, 1), m: 1, h: 0.2 }); } },
  { id: "mg-moonstone-velvet", name: "Moonstone Velvet", note: "Blue-grey velvet with milky clouds drifting through it, like a polished moonstone.", tags: ["everyday"], tones: ["blue", "white", "silver"], occasions: ["everyday", "office", "bridal"],
    look: { base: "#8FA4BC", c1: "#FFFFFF", c2: "#E8F0FF", size: 1 }, fx: 5, controls: ["c1", "c2", "size"], labels: { c1: "Sheen colour", c2: "Cloud colour" },
    draw: (p) => { const C = rgb(p.c2), sc = 1.3 / p.size, sd = p.seed * 2.7; field(p, (x, y) => { const n = fbm(x * sc + sd, y * sc * 0.7, 3, 4), a = ss(0.5, 0.78, n) * 0.4; return a > 0.01 ? [C, a] : null; }); } },
  { id: "mg-emerald-cat-eye", name: "Emerald Cat Eye", note: "Bottle-green magnetic gel framed by a fine mirror-gold outline.", tags: ["luxury", "chrome"], tones: ["green", "gold"], occasions: ["festive", "party", "date"],
    look: { base: "#05301E", c1: "#7FE3B2", c2: "#D9B26A", metal: 1, line: 1 }, fx: 3, controls: ["c1", "c2", "line", "metal"], labels: { c1: "Shimmer colour", c2: "Outline colour" },
    draw: (p) => { depthEdge(p, 0.45, "#010A06"); p.fill(p.outline(), { c: chromeFill(p, p.c2), w: 0.11 * p.lw, m: 1, h: 0.2 }); } },
  { id: "mg-pink-cat-eye-french", name: "Pink Cat Eye French", note: "A sheer pink magnetic base with a glossy fuchsia French and a silver hairline.", tags: ["trending", "korean"], tones: ["pink", "silver"], occasions: ["date", "party", "everyday"],
    look: { base: "#F0BFCA", c1: "#FFFFFF", c2: "#D8467E", c3: "#DADFE6", depth: 1 }, fx: 3, controls: ["c1", "c2", "depth"], labels: { c1: "Shimmer colour", c2: "Tip colour", depth: "Tip depth" },
    draw: (p) => { p.fill(p.full(), { c: alpha(p.base, 0.62) }); const d = tipDepth(p, 0.3) * p.depth; p.fill(vBand(p, d, 0.25), { c: p.lg(0, p.L - d, 0, p.L, [[0, alpha(p.c2, 0.95)], [1, darken(p.c2, 0.12)]]) }); p.fill(P.curve(vLine(p, d + 0.06, 0.25)), { c: p.c3, w: 0.016, m: 1, g: 0.5 }); } },
]);

// =====================================================================================================
// GLASS & JELLY: sheer "gossamer" colour, Korean glass, syrup and jelly finishes, pool-water and fruit-water nails,
// and 2027's watery blues (Luminous Blue, Aqua Splash). Encapsulated designs sit inside the clear gel.
// =====================================================================================================
const GLASS = col("glass-jelly", "standard", [
  { id: "gj-aqua-splash", name: "Aqua Splash Glass", note: "Clear aqua glass that deepens to the free edge, rimmed with a bright line where the light catches.", tags: ["trending", "korean"], tones: ["blue", "green"], occasions: ["vacation", "everyday", "party"],
    look: { base: "#5CC8CE", finish: "jelly", c1: "#1FAFBF", c2: "#1FAFBF", fade: 0.6 }, fx: 4, controls: ["c1", "fade"], labels: { c1: "Glass colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.2)], [1 - 0.5 * p.fade, alpha(p.c1, 0.62)], [1, alpha(darken(p.c1, 0.18), 0.95)]]) }); p.fill(P.curve(vLine(p, 0.05)), { c: alpha(WHITE, 0.75), w: 0.022, h: 0.3 }); } },
  { id: "gj-pool-water", name: "Pool Water", note: "Sunlight rippling over pool-blue glass: a net of bright caustics on clear aqua.", tags: ["trending", "korean"], tones: ["blue", "white"], occasions: ["vacation", "everyday"],
    look: { base: "#A3E2EF", finish: "jelly", c1: "#37AFD6", c2: "#FFFFFF", size: 1 }, fx: 4, controls: ["c1", "c2", "size"], labels: { c1: "Water colour", c2: "Light colour" },
    draw: (p) => { p.fill(p.full(), { c: alpha(p.c1, 0.55) }); const L = rgb(p.c2), sc = 2.4 / p.size, sd = p.seed * 3.1; field(p, (x, y) => { const wx = fbm(x * sc + sd, y * sc, 1, 3), v = fbm(x * sc * 1.3 + wx * 1.8 + 4, y * sc * 1.3 + wx, 2, 3), e = Math.abs(v - 0.5), a = ss(0.032, 0.004, e) * 0.9; return a > 0.02 ? [L, a, 0, 0, a * 0.2] : null; }); } },
  { id: "gj-cherry-syrup", name: "Cherry Syrup", note: "Cherry syrup pooled at the cuticle and dripping up into clear pink glass.", tags: ["korean"], tones: ["red", "pink"], occasions: ["date", "party", "everyday"],
    look: { base: "#F5C2C8", finish: "jelly", c1: "#8E0A1E", c2: "#8E0A1E", depth: 1 }, fx: 4, controls: ["c1", "depth"], labels: { c1: "Syrup colour", depth: "Syrup height" },
    draw: (p) => { const C = rgb(p.c1), s = side(p), h0 = p.L * 0.42 * p.depth; field(p, (x, y) => { const edge = p.cutY(x) + h0 + 0.18 * Math.sin(x * 4.2 * s + 1) + 0.35 * ss(0.25, 0, Math.abs(x - 0.35 * s)) + 0.25 * ss(0.18, 0, Math.abs(x + 0.45 * s)), t = (edge - y) / Math.max(0.3, h0); return t > -0.04 ? [C, Math.min(0.92, 0.25 + 0.75 * ss(-0.04, 0.6, t))] : null; }); } },
  { id: "gj-glass-french", name: "Glass French", note: "A crystal-clear glass tip with a polished rim and a soft shadow line, on sheer blush.", tags: ["trending", "everyday"], tones: ["white", "nude", "pink"], occasions: ["everyday", "office", "bridal", "date"],
    look: { base: "#F2D4CE", finish: "jelly", c1: "#FFFFFF", c2: "#FFFFFF", depth: 1 }, fx: 4, controls: ["depth"], labels: { depth: "Tip depth" },
    draw: (p) => { const d = tipDepth(p, 0.36) * p.depth; p.fill(vBand(p, d, 0.25), { c: p.lg(0, p.L - d, 0, p.L, [[0, alpha(WHITE, 0.55)], [0.6, alpha(WHITE, 0.3)], [1, alpha(WHITE, 0.6)]]) }); p.fill(P.curve(vLine(p, d, 0.25)), { c: alpha("#8E6F6A", 0.55), w: 0.04 }); p.fill(P.curve(vLine(p, d - 0.025, 0.25)), { c: alpha(WHITE, 0.9), w: 0.018, h: 0.3 }); p.fill(P.curve(vLine(p, 0.035)), { c: alpha(WHITE, 0.8), w: 0.016, h: 0.3 }); } },
  { id: "gj-mermaid-glass", name: "Mermaid Glass", note: "Sea-glass teal under overlapping iridescent scales that flash violet and mint.", tags: ["korean"], tones: ["green", "blue", "purple"], occasions: ["vacation", "party"],
    look: { base: "#3E9C9B", c1: "#A4EAD6", c2: "#CDA9F5", size: 1, metal: 0.7 }, fx: 2, controls: ["c1", "c2", "size", "metal"], labels: { c1: "First scale", c2: "Second scale" },
    draw: (p) => { const r = 0.2 * p.size; let row = 0; for (let y = p.L + 0.1; y > -0.2; y -= r * 0.9, row++) for (let x = -1.2 + (row % 2) * r; x < 1.3; x += r * 2) { const c = (Math.floor(x * 3 + row) & 1) ? p.c1 : p.c2; p.fill(P.circle(x, y, r), { c: p.rg(x, y - r * 0.3, 0, r * 1.1, [[0, alpha(c, 0.05)], [0.75, alpha(c, 0.35)], [1, alpha(lighten(c, 0.4), 0.75)]]), m: 0.6 }); } } },
  { id: "gj-diamond-encapsulation", name: "Diamond Encapsulation", note: "Tiny brilliant-cut crystals suspended in clear milky gel, gathered at the tip.", tags: ["luxury", "korean"], tones: ["white", "silver"], occasions: ["bridal", "party", "date"], tier: "detailed",
    look: { base: "#EBD3D6", finish: "jelly", c1: "#EEF3FF", c2: "#F2F6FF", density: 0.55, size: 1 }, fx: 4, controls: ["c1", "density", "size"], labels: { c1: "Crystal colour" },
    draw: (p) => { for (const [x, y] of p.scatter(p.count(4, 9), { min: 0.34 * p.size, y0: p.L * 0.38 })) { const k = (y - p.L * 0.35) / (p.L * 0.65); crystal(p, x, y, (0.09 + 0.07 * k + 0.03 * p.rand()) * p.size, p.c1); } } },
  { id: "gj-gold-leaf-glass", name: "Gold Leaf Glass", note: "Crinkled gold leaf sealed inside clear gel, drifting in from one side.", tags: ["luxury"], tones: ["gold", "nude"], occasions: ["festive", "office", "party"],
    look: { base: "#F1E2D4", finish: "jelly", c1: "#D7AE5E", c2: "#D7AE5E", metal: 1, density: 0.5 }, fx: 4, controls: ["c1", "density", "metal"], labels: { c1: "Leaf colour", density: "Leaf amount" },
    draw: (p) => { const G = rgb(p.c1), Gl = rgb(lighten(p.c1, 0.45)), Gd = rgb(darken(p.c1, 0.25)), s = side(p), sd = p.seed * 5.3, th = 0.62 - 0.14 * p.density; field(p, (x, y) => { const n = fbm(x * 2.2 + sd, y * 1.6, 7, 4) + 0.22 * (x * s) - 0.05 * y; if (n < th) return null; const cr = noise(x * 18 + sd, y * 18, 3), c = cr > 0.62 ? Gl : cr < 0.32 ? Gd : G; return [c, ss(th, th + 0.02, n), 1, 0, 0.15]; }); } },
  { id: "gj-luminous-blue", name: "Luminous Blue Jelly", note: "2027's luminous blue as a glowing jelly, with silver shimmer suspended in the glass.", tags: ["trending"], tones: ["blue", "silver"], occasions: ["party", "vacation", "everyday"],
    look: { base: "#7FA4FF", finish: "jelly", c1: "#2D58E6", c2: "#E4ECFF", glitter: 0.5, size: 1 }, fx: 4, grain: 2.8, controls: ["c1", "c2", "size", "glitter"], labels: { c1: "Jelly colour", c2: "Shimmer colour" },
    draw: (p) => { p.fill(p.full(), { c: p.rg(0, p.L * 0.55, 0, 1.25 * p.size, [[0, alpha(p.c1, 0.25)], [1, alpha(p.c1, 0.8)]]) }); microGlitter(p, () => 0.2, { cols: [p.c2, WHITE], haze: 0, cell: 0.026, m: 0.8 }); } },
  { id: "gj-lip-gloss", name: "Lip Gloss Nails", note: "Juicy sheer pink with a plump, glossy dome, like a swipe of lip gloss.", tags: ["trending", "korean", "everyday"], tones: ["pink"], occasions: ["everyday", "date", "vacation"],
    look: { base: "#F4A6B6", c1: "#E86A8C", c2: WHITE }, controls: ["c1"], labels: { c1: "Gloss colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.15)], [1, alpha(p.c1, 0.55)]]) }); p.dome(p.full(), 0, p.L * 0.5, p.L * 0.75, 0.55); const s = side(p); p.fill(P.ellipse(0.4 * s, p.L * 0.58, 0.08, p.L * 0.26, 0.1 * s), { c: p.lg(0, p.L * 0.3, 0, p.L * 0.85, [[0, alpha(WHITE, 0)], [0.5, alpha(WHITE, 0.45)], [1, alpha(WHITE, 0)]]) }); } },
]);

// =====================================================================================================
// LIQUID CHROME: chrome has moved from loud mirror to a wearable glow (champagne and pearl glazes, chrome French),
// while the runway side goes sculptural: raised liquid metal, drips and Mugler-like chrome relief.
// =====================================================================================================
/** a molten drip hanging from the free edge: a tapering neck ending in a round bead */
function drip(p: Pen, x: number, len: number, r: number, st: { c: string | CanvasGradient; m: number }) {
  const y0 = p.tipY(x) + 0.05, y1 = y0 - len, pts: Pt[] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, w = r * (0.55 + 0.45 * t) * (1 - 0.35 * Math.sin(t * Math.PI)); pts.push([x - w, y1 + (y0 - y1) * t]); }
  const right = pts.map(([px, py]) => [2 * x - px, py] as Pt).reverse(), path = P.join(P.poly([...pts, ...right]), P.circle(x, y1, r));
  p.fill(path, { ...st, h: 0.3 }); p.dome(P.circle(x, y1, r), x, y1, r, 0.95); p.dome(path, x, (y0 + y1) / 2, len * 0.6, 0.55);
}
const CHROME_NEW = col("liquid-chrome", "detailed", [
  { id: "lc-champagne-glaze", name: "Champagne Glaze", note: "A champagne glaze over milky nude that warms into gilded tips.", tags: ["trending", "chrome", "everyday"], tones: ["gold", "nude"], occasions: ["everyday", "office", "bridal", "party"],
    look: { base: "#E8D2BC", c1: "#F7E5C6", c2: "#C8975C", metal: 0.6 }, controls: ["c1", "c2", "metal"], labels: { c1: "Glaze colour", c2: "Tip glow" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(-1, 0, 1, p.L, [[0, p.c1], [0.5, lighten(p.c1, 0.35)], [1, p.c1]]), a: 0.6, m: 1 }); p.fill(p.full(), { c: p.lg(0, p.L * 0.55, 0, p.L, [[0, alpha(p.c2, 0)], [1, alpha(p.c2, 0.55)]]), m: 1 }); } },
  { id: "lc-mirror-chrome-french", name: "Mirror Chrome French", note: "A razor-fine mirror-silver French that reflects the room, on sheer nude.", tags: ["trending", "chrome", "everyday"], tones: ["silver", "nude"], occasions: ["everyday", "office", "party", "bridal"],
    look: { base: "#F1D3CC", c1: "#D7DCE4", c2: "#D7DCE4", metal: 1, depth: 1 }, controls: ["c1", "depth", "metal"], labels: { c1: "Chrome colour", depth: "Tip depth" },
    draw: (p) => { const d = tipDepth(p, 0.24) * p.depth; p.fill(vBand(p, d, 0.3), { c: chromeFill(p, p.c1, p.L - d, p.L), m: 1, h: 0.12 }); p.fill(P.curve(vLine(p, d, 0.3)), { c: lighten(p.c1, 0.6), w: 0.012, m: 1 }); } },
  { id: "lc-gold-chrome-v", name: "Gold Chrome V", note: "A sharp V tip in mirror gold, every facet catching light.", tags: ["chrome", "luxury"], tones: ["gold", "nude"], occasions: ["party", "festive", "date"], shapes: ["coffin", "square", "almond", "stiletto", "squoval"],
    look: { base: "#EFCFC6", c1: "#DDB565", c2: "#DDB565", metal: 1, depth: 1 }, controls: ["c1", "depth", "metal"], labels: { c1: "Gold colour", depth: "V depth" },
    draw: (p) => { const d = tipDepth(p, 0.62) * p.depth, cy = p.tipY(0) - d, sl = Math.min(p.tipY(-0.95), p.tipY(0.95)) - 0.04, V: Pt[] = [[-1.4, sl], [0, cy], [1.4, sl]]; p.fill(P.poly([...V, [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: chromeFill(p, p.c1, cy, p.L), m: 1, h: 0.12 }); p.fill(P.poly([[-1.4, sl], [0, cy], [0, p.L + 1], [-1.6, p.L + 1]]), { c: alpha(WHITE, 0.14), m: 1 }); } },
  { id: "lc-chrome-outline", name: "Chrome Outline", note: "Bare nude framed by a polished silver outline that traces the whole nail.", tags: ["trending", "chrome", "everyday"], tones: ["silver", "nude"], occasions: ["everyday", "office", "party"],
    look: { base: "#EBC9BE", c1: "#D3D9E2", c2: "#D3D9E2", metal: 1, line: 1 }, controls: ["c1", "line", "metal"], labels: { c1: "Outline colour" },
    draw: (p) => p.fill(p.outline(), { c: chromeFill(p, p.c1), w: 0.15 * p.lw, m: 1, h: 0.25 }) },
  { id: "lc-liquid-metal-drip", name: "Liquid Metal Drip", note: "Molten silver dripping from the free edge over glossy black, each bead raised and mirror bright.", tags: ["chrome", "luxury"], tones: ["silver", "black"], occasions: ["party", "festive"],
    look: { base: "#121114", c1: "#DADFE7", c2: "#DADFE7", metal: 1, density: 0.5 }, controls: ["c1", "density", "metal"], labels: { c1: "Metal colour", density: "Drips" },
    draw: (p) => { const st = { c: chromeFill(p, p.c1), m: 1 }; p.fill(vBand(p, 0.08), { ...st, h: 0.3 }); const n = p.count(2, 4); for (let i = 0; i < n; i++) { const x = (-0.6 + (1.2 * (i + 0.5)) / n + (p.rand() - 0.5) * 0.15) * side(p); drip(p, x, (0.35 + p.rand() * 0.55) * Math.min(1, p.L / 3), 0.07 + p.rand() * 0.035, st); } } },
  { id: "lc-molten-gold", name: "Molten Gold", note: "Puddles of raised liquid gold pooled across sheer nude, sculpted like jewellery.", tags: ["chrome", "luxury", "japanese"], tones: ["gold", "nude"], occasions: ["party", "festive", "date"],
    look: { base: "#EBCCC0", c1: "#DDB565", c2: "#DDB565", metal: 1, size: 1 }, controls: ["c1", "size", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { const s = side(p); for (const [x, y, r, k] of [[0.35, p.L * 0.66, 0.36, 2], [-0.28, p.L * 0.4, 0.22, 5], [0.05, p.L * 0.2, 0.12, 9]] as number[][]) { const pts = blob(x * s, y, r * p.size, k + p.seed, 1.15), path = P.curve(pts, true); p.fill(path, { c: chromeFill(p, p.c1, y - r, y + r), m: 1, h: 0.3 }); p.dome(path, x * s, y, r * p.size * 1.1, 0.95); } } },
  { id: "lc-sculpted-silver-swirl", name: "Sculpted Silver Swirl", note: "Raised chrome ribbons swirling over milky white, sculpted in 3D gel.", tags: ["trending", "chrome", "korean"], tones: ["silver", "white"], occasions: ["party", "everyday", "date"],
    look: { base: "#ECE8E8", c1: "#C9D0DB", c2: "#D6DCE5", metal: 1, line: 1 }, controls: ["c1", "line", "metal"], labels: { c1: "Chrome colour" },
    draw: (p) => { const st = { c: chromeFill(p, p.c1), m: 1, h: 0.6 }; for (const l of [flow(p, [[-0.9, 0.08], [-0.2, 0.3], [0.45, 0.42], [0.1, 0.6], [-0.35, 0.72], [0.4, 0.95]]), flow(p, [[0.8, 0.12], [0.55, 0.3], [0.85, 0.5]]), flow(p, [[-0.75, 0.86], [-0.5, 0.96], [-0.1, 1.04]])]) { ribbon(p, offset(l, -0.035), 0.03, 0.24, 0.03, { c: alpha("#6E6A70", 0.28) }); ribbon(p, l, 0.03, 0.26, 0.03, st); ribbon(p, offset(l, 0.03), 0.006, 0.05, 0.006, { c: alpha(WHITE, 0.85), m: 1 }); } } },
  { id: "lc-glazed-chocolate", name: "Glazed Chocolate", note: "Dark chocolate under a pearl glaze, with a fine gold line at the cuticle.", tags: ["trending", "chrome"], tones: ["nude", "gold"], occasions: ["office", "everyday", "date"],
    look: { base: "#4A2B1F", c1: "#C49A86", c2: "#D9B26A", metal: 0.55, line: 1 }, fx: 2, controls: ["c1", "c2", "metal", "line"], labels: { c1: "Glaze colour", c2: "Gold line colour" },
    draw: (p) => { p.fill(p.full(), { c: p.lg(-1, 0, 1, p.L, [[0, alpha(p.c1, 0.2)], [0.5, alpha(lighten(p.c1, 0.3), 0.45)], [1, alpha(p.c1, 0.2)]]), m: 1 }); const top: Pt[] = p.frame.cut.filter(([x]) => Math.abs(x) < 0.92).map(([x, y]) => [x * 0.94, y + 0.3 + 0.22 * Math.sqrt(Math.max(0, 1 - x * x))]); ribbon(p, top, 0.01, 0.035, 0.01, { c: p.c2, m: 1 }); } },
  { id: "lc-disco-mirror", name: "Disco Mirror", note: "A mosaic of tiny mirror tiles, each tilted to throw its own flash of light.", tags: ["chrome"], tones: ["silver", "multi"], occasions: ["party", "festive"],
    look: { base: "#2A2A30", c1: "#E3E7EE", c2: "#E3E7EE", metal: 1, size: 1 }, fx: 1, controls: ["c1", "size", "metal"], labels: { c1: "Tile colour" },
    draw: (p) => { const t = 0.17 * p.size, g = 0.018; for (let y = -0.1; y < p.L + 0.2; y += t) for (let x = -1.2; x < 1.2; x += t) { const b = p.rand(); p.fill(P.rect(x + g / 2, y + g / 2, t - g, t - g), { c: b > 0.8 ? WHITE : mix(darken(p.c1, 0.45), p.c1, b), m: 1, h: 0.25 + 0.2 * b }); } } },
  { id: "lc-aurora-chrome-tips", name: "Aurora Chrome Tips", note: "Milky nails dipped in holographic chrome that shifts through every colour.", tags: ["chrome", "korean"], tones: ["white", "multi"], occasions: ["party", "everyday", "vacation"],
    look: { base: "#F3EFEF", c1: "#EDEFF4", c2: "#EDEFF4", metal: 1, depth: 1 }, fx: 1, controls: ["depth", "metal"], labels: { depth: "Tip depth" },
    draw: (p) => { const d = tipDepth(p, 0.34) * p.depth; p.fill(vBand(p, d, 0.35), { c: chromeFill(p, p.c1, p.L - d, p.L), m: 1 }); p.fill(vStripe(p, d, 0.12, 0.35), { c: p.lg(0, p.L - d - 0.12, 0, p.L - d, [[0, alpha(p.c1, 0)], [1, alpha(p.c1, 0.8)]]), m: 1 }); } },
]);

// =====================================================================================================
// AURA & NUANCE: airbrushed auras, Japanese/Korean "nuance" nails (smoky, blended, stone-like), watercolour
// and the sheer layered "gossamer" colour named as 2026's underlying trend, plus Japanese blooming gel.
// =====================================================================================================
const AURA = col("aura-nuance", "detailed", [
  { id: "an-airbrush-aura", name: "Airbrush Aura", note: "Two airbrushed glows, coral and violet, misting into each other with a fine speckle.", tags: ["trending", "korean"], tones: ["orange", "purple", "pink"], occasions: ["everyday", "party", "vacation"],
    look: { base: "#F6E9E4", c1: "#F07E62", c2: "#9C6BE0", size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "First glow", c2: "Second glow" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), s = side(p), r = 0.95 * p.size, sd = p.seed * 7.7; field(p, (x, y) => { const da = Math.hypot(x - 0.3 * s, (y - p.L * 0.68) * 0.8) / r, db = Math.hypot(x + 0.35 * s, (y - p.L * 0.3) * 0.8) / r, wa = Math.max(0, 1 - da) ** 1.6, wb = Math.max(0, 1 - db) ** 1.6, sp = noise(x * 60 + sd, y * 60, 3) - 0.5, a = Math.min(0.95, (wa + wb) * (1 + sp * 0.5)); return a > 0.01 ? [lerp3(B, A, wa / (wa + wb + 1e-4)), a] : null; }); } },
  { id: "an-smoky-nuance", name: "Smoky Nuance", note: "Japanese nuance nails: smoky greige, ivory and taupe blended like ink in water, with flecks of gold leaf.", tags: ["trending", "japanese"], tones: ["nude", "white", "gold"], occasions: ["office", "everyday", "date"],
    look: { base: "#D8CEC6", c1: "#7D6E68", c2: "#F7F2EC", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Smoke colour", c2: "Mist colour" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), G = rgb("#D9B26A"), sc = 1.2 / p.size, sd = p.seed * 4.4; field(p, (x, y) => { const w = fbm(x * sc + sd, y * sc, 1, 3), n = fbm(x * sc * 1.2 + w * 1.6, y * sc + w, 2, 4), g = noise(x * 9 + sd, y * 9, 6); if (g > 0.8 && n > 0.45) return [G, ss(0.8, 0.84, g), 1, 0, 0.1]; return n < 0.42 ? [A, ss(0.5, 0.25, n) * 0.85] : [B, ss(0.5, 0.7, n) * 0.8]; }); } },
  { id: "an-nuance-stone", name: "Nuance Stone", note: "Sage, slate and cream blended into a soft stone, crossed by one hand-drawn silver line.", tags: ["japanese"], tones: ["green", "white", "silver"], occasions: ["office", "everyday"],
    look: { base: "#C9D1C3", c1: "#6F8273", c2: "#F1EEE4", c3: "#D8DDE4", size: 1 }, controls: ["c1", "c2", "c3", "size"], labels: { c1: "Stone colour", c2: "Cream colour", c3: "Line colour" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 1.5 / p.size, sd = p.seed * 6.1; field(p, (x, y) => { const n = fbm(x * sc + sd, y * sc * 0.8, 4, 4), t = ss(0.35, 0.68, n); return [lerp3(A, B, t), 0.6 + 0.3 * Math.abs(t - 0.5)]; }); sparkleLine(p, flow(p, [[-1.2, 0.3], [-0.3, 0.45], [0.4, 0.68], [1.2, 0.78]]), 0.03, [p.c3, WHITE]); } },
  { id: "an-watercolour-bloom", name: "Watercolour Bloom", note: "Gossamer washes of rose, lilac and peach that pool at their edges like real watercolour.", tags: ["trending"], tones: ["pink", "purple", "orange"], occasions: ["everyday", "date", "vacation"],
    look: { base: "#FBF5F2", c1: "#E98AA6", c2: "#A99BE6", density: 0.5, size: 1 }, controls: ["c1", "c2", "density", "size"], labels: { c1: "First wash", c2: "Second wash" },
    draw: (p) => { const cs = [p.c1, p.c2, "#F4B08A"]; p.scatter(p.count(3, 5), { min: 0.5 * p.size, edge: 1 }).forEach(([x, y], i) => { const C = rgb(cs[i % 3]), r = (0.48 + p.rand() * 0.2) * p.size, k = p.rand() * 9; field(p, (u, v) => { const a = Math.atan2(v - y, u - x), rr = r * (0.8 + 0.35 * noise(Math.cos(a) * 1.5 + k, Math.sin(a) * 1.5, k)), d = Math.hypot(u - x, v - y) / rr; if (d > 1) return null; return [C, 0.4 + 0.45 * ss(0.65, 0.98, d)]; }); }); } },
  { id: "an-gossamer-veil", name: "Gossamer Veil", note: "Sheer veils of blush, lilac and fog blue laid over each other, deepening where they cross.", tags: ["trending", "everyday"], tones: ["pink", "purple", "blue"], occasions: ["everyday", "office", "bridal"],
    look: { base: "#F6EEEC", c1: "#EBA9B8", c2: "#9DB3D9", rotate: 0 }, controls: ["c1", "c2", "rotate"], labels: { c1: "First veil", c2: "Second veil" },
    draw: (p) => { const s = side(p); [[p.c1, 0.2, 0.55], [p.c2, 0.55, -0.45], ["#C3A8E3", 0.85, 0.3]].forEach(([c, f, k]) => { const y = p.L * (f as number), l = mirror(bez([-1.4, y - 0.5 * (k as number)], [-0.4, y], [0.4, y + 0.2], [1.4, y + 0.5 * (k as number)], 24), s), u = offset(l, -0.8); p.fill(P.poly([...l, ...u.reverse()]), { c: p.lg(0, y - 0.8, 0, y + 0.6, [[0, alpha(c as string, 0)], [0.3, alpha(c as string, 0.62)], [0.7, alpha(c as string, 0.62)], [1, alpha(c as string, 0)]]) }); }); } },
  { id: "an-blooming-leopard", name: "Blooming Leopard", note: "Leopard rosettes in blooming gel, softly bled into milky caramel instead of hard-edged.", tags: ["trending", "japanese"], tones: ["nude", "orange", "black"], occasions: ["everyday", "party", "office"],
    look: { base: "#E7C7A6", c1: "#3A2418", c2: "#B57A44", size: 1, density: 0.55 }, controls: ["c1", "c2", "size", "density"], labels: { c1: "Rosette colour", c2: "Centre colour" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), pts = p.scatter(p.count(5, 11), { min: 0.36 * p.size, edge: 1.05 }).map(([x, y]) => [x, y, (0.12 + p.rand() * 0.06) * p.size, p.rand() * 9] as number[]); field(p, (x, y) => { let best: [number[], number] | null = null; for (const [cx, cy, r, k] of pts) { const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (r * (0.85 + 0.3 * noise(Math.cos(a) * 2 + k, Math.sin(a) * 2, k))); if (d > 1.6) continue; const ring = Math.exp(-((d - 1) ** 2) / 0.09) * ss(0.35, 0.7, noise(a * 1.6 + k, k, 2)), core = ss(0.95, 0.4, d) * 0.6; const v: [number[], number] = ring > core ? [A, ring * 0.85] : [B, core]; if (!best || v[1] > best[1]) best = v; } return best && best[1] > 0.01 ? best : null; }); } },
  { id: "an-blooming-petals", name: "Blooming Gel Petals", note: "Japanese blooming gel: petals that feather softly into a sheer base, with a gold dot at the heart.", tags: ["japanese"], tones: ["pink", "white", "gold"], occasions: ["everyday", "date", "bridal"],
    look: { base: "#F8E8EA", c1: "#E77F9E", c2: "#D9B26A", size: 1, place: "center" }, controls: ["c1", "c2", "size", "place"], labels: { c1: "Petal colour", c2: "Centre colour" },
    draw: (p) => { const C = rgb(p.c1), [ax, ay] = p.anchor(), r = 0.62 * p.size, a0 = p.seed * 0.7; field(p, (x, y) => { const dx = x - ax, dy = y - ay, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - a0, petal = r * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))), t = d / petal; if (t > 1.25) return null; return [C, ss(1.25, 0.55, t) * (0.35 + 0.55 * ss(0.15, 0.9, t))]; }); p.fill(P.circle(ax, ay, 0.06 * p.size), { c: p.c2, m: 1, h: 0.5 }); for (let i = 0; i < 6; i++) { const a = a0 + i; p.fill(P.circle(ax + Math.cos(a) * 0.13 * p.size, ay + Math.sin(a) * 0.13 * p.size, 0.018), { c: p.c2, m: 1 }); } } },
  { id: "an-aura-french", name: "Aura French", note: "A French tip airbrushed as a soft glow instead of a hard line.", tags: ["korean", "everyday"], tones: ["pink", "purple"], occasions: ["everyday", "date", "office"],
    look: { base: "#F6E3E4", c1: "#C77BD8", c2: "#F08AA8", depth: 1, fade: 0.7 }, controls: ["c1", "c2", "depth", "fade"], labels: { c1: "Glow colour", c2: "Edge colour" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), d = tipDepth(p, 0.42) * p.depth, soft = 0.1 + 0.35 * p.fade; field(p, (x, y) => { const t = (d - (p.tipY(x) - y)) / soft; if (t < -1) return null; const k = ss(-1, 1, t); return [lerp3(A, B, ss(0.3, 1, k)), k * 0.92]; }); } },
]);

// =====================================================================================================
// LACE & COQUETTE: lace nails are Pinterest's 2026 headline (searches up about 215%); coquette keeps bows, satin
// ribbon and pearls in play, and polka dots stay in rotation alongside stripes.
// =====================================================================================================
/** a satin bow: two shaded loops, two tails and a knot */
function satinBow(p: Pen, x: number, y: number, s: number, c: string, rot = 0) {
  p.at(x, y, rot, s, () => {
    const shade = (x0: number, y0: number, x1: number, y1: number) => p.lg(x0, y0, x1, y1, [[0, darken(c, 0.22)], [0.45, lighten(c, 0.35)], [0.7, c], [1, darken(c, 0.15)]]);
    for (const k of [-1, 1]) { p.fill(P.curve([[0, 0], [0.32 * k, 0.24], [0.6 * k, 0.2], [0.58 * k, -0.08], [0.3 * k, -0.12], [0, 0]], true), { c: shade(0, -0.15, 0.6 * k, 0.25), h: 0.35 }); p.fill(P.curve([[0.02 * k, -0.04], [0.14 * k, -0.34], [0.26 * k, -0.62], [0.36 * k, -0.6], [0.2 * k, -0.3], [0.06 * k, -0.02]], true), { c: shade(0, 0, 0.3 * k, -0.6), h: 0.25 }); p.fill(P.curve([[0.08 * k, 0.04], [0.3 * k, 0.12], [0.5 * k, 0.1]]), { c: alpha(darken(c, 0.3), 0.6), w: 0.02 }); }
    const knot = P.ellipse(0, 0, 0.11, 0.13); p.fill(knot, { c: p.rg(-0.03, 0.04, 0, 0.14, [[0, lighten(c, 0.4)], [1, darken(c, 0.2)]]), h: 0.45 }); p.dome(knot, 0, 0, 0.13, 0.6);
  });
}
const LACE = col("lace-coquette", "detailed", [
  { id: "cq-chantilly-lace", name: "Chantilly Lace", note: "Fine white tulle over the tip half, with corded lace flowers and a scalloped edge.", tags: ["trending", "bridal"], tones: ["white", "nude"], occasions: ["bridal", "date", "everyday"],
    look: { base: "#E2B5A9", c1: "#FFFFFF", c2: "#FFFFFF", size: 1, depth: 1 }, controls: ["c1", "size", "depth"], labels: { c1: "Lace colour", depth: "Lace depth" },
    draw: (p) => { const d = p.L * 0.48 * p.depth, edge = vLine(p, d, 0.15); tulle(p, (x, y) => y - yAt(edge, x), p.c1, 11, 0.2); scallops(p, edge, 0.11 * p.size, p.c1); const s = side(p); laceFlower(p, 0.28 * s, p.L - d * 0.45, 0.3 * p.size, p.c1, p.seed); laceFlower(p, -0.45 * s, p.L - d * 0.22, 0.2 * p.size, p.c1, p.seed + 1); } },
  { id: "cq-noir-lace", name: "Noir Lace", note: "Black lace sweeping diagonally across bare nude, its scalloped edge dotted with eyelets.", tags: ["trending", "luxury"], tones: ["black", "nude"], occasions: ["date", "party", "festive"],
    look: { base: "#EDCBC1", c1: "#141113", c2: "#141113", size: 1 }, controls: ["c1", "size"], labels: { c1: "Lace colour" },
    draw: (p) => { const s = side(p), edge = mirror(bez([-1.4, p.L * 0.95], [-0.4, p.L * 0.7], [0.3, p.L * 0.45], [1.4, p.L * 0.2], 30), s), inside = (x: number, y: number) => y - yAt(edge, x); tulle(p, inside, p.c1, 13, 0.16); scallops(p, edge, 0.085 * p.size, p.c1); laceFlower(p, 0.42 * s, p.L * 0.72, 0.26 * p.size, p.c1, 1); laceFlower(p, 0.8 * s, p.L * 0.42, 0.17 * p.size, p.c1, 2); } },
  { id: "cq-lace-french", name: "Lace French", note: "A French tip filled with white lace, edged in scallops and finished with one pearl.", tags: ["bridal", "everyday"], tones: ["white", "pink"], occasions: ["bridal", "everyday", "office"],
    look: { base: "#E7BDB3", c1: "#FFFFFF", c2: "#FFFBF5", depth: 1 }, controls: ["c1", "depth"], labels: { c1: "Lace colour" },
    draw: (p) => { const d = tipDepth(p, 0.42) * p.depth, edge = vLine(p, d, 0.25); p.fill(above(edge, p), { c: alpha(p.c1, 0.62) }); tulle(p, (x, y) => y - yAt(edge, x), p.c1, 11, 0.22); scallops(p, edge, 0.09, p.c1); laceFlower(p, 0, p.L - d * 0.5, Math.min(0.26, d * 0.42), p.c1, 0.3); pearl(p, 0, yAt(edge, 0) - 0.17, 0.085, p.c2); } },
  { id: "cq-satin-bow", name: "Satin Bow", note: "A hand-shaded satin bow with a raised knot on sheer ballet pink.", tags: ["trending", "korean"], tones: ["pink", "white"], occasions: ["date", "everyday", "party"],
    look: { base: "#F2D5D0", c1: "#E27F9A", c2: "#E27F9A", size: 1, place: "center" }, controls: ["c1", "size", "place", "rotate"], labels: { c1: "Ribbon colour" },
    draw: (p) => { const [x, y] = p.anchor(); satinBow(p, x, y, 1.25 * p.size, p.c1, p.rot); } },
  { id: "cq-ballet-ribbon", name: "Ballet Ribbon", note: "A thin satin ribbon wrapping diagonally across the nail and tied in a tiny bow at the side.", tags: ["korean", "everyday"], tones: ["pink"], occasions: ["everyday", "date"],
    look: { base: "#F4D6D6", c1: "#D96F8E", c2: "#D96F8E", line: 1 }, controls: ["c1", "line"], labels: { c1: "Ribbon colour" },
    draw: (p) => { const s = side(p), l = flow(p, [[-1.3, 0.22], [-0.4, 0.4], [0.3, 0.6], [1.3, 0.82]]); ribbon(p, l, 0.13, 0.16, 0.13, { c: p.lg(0, p.L * 0.2, 0, p.L * 0.85, [[0, darken(p.c1, 0.1)], [0.5, lighten(p.c1, 0.3)], [1, darken(p.c1, 0.1)]]), h: 0.25 }); ribbon(p, offset(l, 0.03), 0.02, 0.03, 0.02, { c: alpha(WHITE, 0.55) }); satinBow(p, 0.45 * s, yAt(l, 0.45 * s), 0.6, p.c1, -0.5 * s); } },
  { id: "cq-polka-dot-french", name: "Polka Dot French", note: "A French tip made of neat polka dots, outlined by a fine smile line.", tags: ["trending"], tones: ["black", "white", "nude"], occasions: ["everyday", "office", "date"],
    look: { base: "#F2D6CF", c1: "#141113", c2: "#141113", depth: 1, size: 1 }, controls: ["c1", "depth", "size"], labels: { c1: "Dot colour" },
    draw: (p) => { const d = tipDepth(p, 0.42) * p.depth, edge = vLine(p, d, 0.25), g = 0.13 * p.size; p.fill(P.curve(edge), { c: p.c1, w: 0.016 }); let row = 0; for (let y = p.L + 0.05; y > p.L - d - 0.2; y -= g * 0.87, row++) for (let x = -1.1 + (row % 2) * g * 0.5; x < 1.15; x += g) { const r = 0.032 * p.size; if (y - r > yAt(edge, x) + 0.02) p.fill(P.circle(x, y, r), { c: p.c1 }); } } },
  { id: "cq-pearl-polka", name: "Pearl Polka", note: "Raised pearl dots set in a neat grid on glazed milk.", tags: ["korean", "bridal"], tones: ["white", "pink"], occasions: ["bridal", "everyday", "date"],
    look: { base: "#F5EEEC", c1: "#FFFBF5", c2: "#FFFBF5", metal: 0.4, size: 1 }, fx: 2, controls: ["c1", "size"], labels: { c1: "Pearl colour" },
    draw: (p) => { const g = 0.3 * p.size; let row = 0; for (let y = p.L - 0.18; y > 0.3; y -= g * 0.87, row++) for (let x = -0.9 + (row % 2) * g * 0.5; x < 0.95; x += g) if (Math.abs(x) < p.hw(y) - 0.15) pearl(p, x, y, 0.068 * p.size, p.c1); } },
]);

// =====================================================================================================
// MODERN FRENCH: the French is being reworked rather than replaced: micro and coloured tips, bejewelled French,
// tortoiseshell tips (forecast for 2027) and glossy black '90s minimalism.
// =====================================================================================================
const FRENCH_NEW = col("modern-french", "frenchLuxe", [
  { id: "mf-noir-micro-french", name: "Noir Micro French", note: "A hairline of glossy black on sheer nude: quiet luxury with a '90s edge.", tags: ["trending", "everyday"], tones: ["black", "nude"], occasions: ["office", "everyday", "date"],
    look: { base: "#EFCDC4", c1: "#0E0C0E", c2: "#0E0C0E", depth: 1 }, controls: ["c1", "depth"], labels: { c1: "Tip colour", depth: "Tip depth" },
    draw: (p) => p.fill(vBand(p, (0.06 + 0.06 * p.depth) * Math.min(1.2, p.L / 2.6), 0.25), { c: p.c1, h: 0.08 }) },
  { id: "mf-jewelled-french", name: "Jewelled French", note: "A crisp white French with tiny crystals set along the smile line.", tags: ["trending", "luxury", "bridal"], tones: ["white", "silver"], occasions: ["bridal", "party", "date"], tier: "premium",
    look: { base: "#E8BEB3", c1: "#FFFFFF", c2: "#F4F8FF", depth: 1, size: 1 }, controls: ["c1", "c2", "depth", "size"], labels: { c1: "Tip colour", c2: "Crystal colour" },
    draw: (p) => { const d = tipDepth(p, 0.34) * p.depth, edge = vLine(p, d, 0.3); p.fill(above(edge, p), { c: p.c1 }); for (let x = -0.66; x <= 0.67; x += 0.22 * p.size) crystal(p, x, yAt(edge, x) - 0.01, (0.105 - 0.03 * Math.abs(x)) * p.size, p.c2); } },
  { id: "mf-tortoise-french", name: "Tortoise French", note: "Amber tortoiseshell French tips with a glassy depth, on bare nude.", tags: ["trending"], tones: ["orange", "nude", "black"], occasions: ["office", "everyday", "date"],
    look: { base: "#EECDBE", c1: "#3A1A0A", c2: "#C9852F", depth: 1, size: 1 }, controls: ["c1", "c2", "depth", "size"], labels: { c1: "Spot colour", c2: "Amber colour" },
    draw: (p) => { const d = tipDepth(p, 0.4) * p.depth, edge = vLine(p, d, 0.3), Am = rgb(p.c2), D = rgb(p.c1), Mm = rgb(mix(p.c2, p.c1, 0.5)), sc = 2 / p.size, sd = p.seed * 4.9; field(p, (x, y) => { if (y < yAt(edge, x)) return null; const n = fbm(x * sc + sd, y * sc * 0.8, 6, 4); return [n > 0.6 ? lerp3(Mm, D, ss(0.6, 0.72, n)) : lerp3(Am, Mm, ss(0.45, 0.6, n)), 0.92]; }); } },
  { id: "mf-colour-block-french", name: "Colour Block French", note: "A deep French split into cherry and blush blocks with a clean diagonal seam.", tags: ["everyday"], tones: ["red", "pink"], occasions: ["everyday", "date", "party"],
    look: { base: "#F1D3CC", c1: "#A8152E", c2: "#EE9CB0", depth: 1 }, controls: ["c1", "c2", "depth"], labels: { c1: "First block", c2: "Second block" },
    draw: (p) => { const s = side(p), d = tipDepth(p, 0.5) * p.depth, edge = vLine(p, d, 0.35); p.fill(above(edge, p), { c: p.c2 }); const seam = (x: number) => p.L - d * 0.2 + x * s * 0.6; p.fill(P.poly([...edge.map(([x, y]): Pt => [x, Math.max(y, seam(x))]), [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c1 }); } },
  { id: "mf-mocha-glazed-french", name: "Mocha Glazed French", note: "Glazed milky pink with a slim mocha tip: the brown French, refined.", tags: ["trending", "everyday"], tones: ["nude", "pink"], occasions: ["office", "everyday", "date"],
    look: { base: "#F1DCD6", c1: "#6B4232", c2: "#FFF5F2", metal: 0.45, depth: 1 }, fx: 2, controls: ["c1", "depth", "metal"], labels: { c1: "Tip colour" },
    draw: (p) => { p.fill(p.full(), { c: alpha(p.c2, 0.4), m: 1 }); p.fill(vBand(p, tipDepth(p, 0.26) * p.depth, 0.3), { c: p.lg(0, p.L - 0.4, 0, p.L, [[0, lighten(p.c1, 0.08)], [1, darken(p.c1, 0.12)]]) }); } },
]);

// =====================================================================================================
// STRIPES & PREP: stripes have taken over from polka dots as the graphic trend (pinstripes to athletic "sock"
// stripes), and plaid and argyle lead the preppy look forecast for 2027.
// =====================================================================================================
const STRIPES = col("stripes-prep", "detailed", [
  { id: "sp-pinstripe", name: "Tailored Pinstripe", note: "Fine navy pinstripes on milky nude with a single gold stripe, like a tailored suit.", tags: ["trending", "everyday"], tones: ["blue", "white", "gold"], occasions: ["office", "everyday"],
    look: { base: "#F1E6DE", c1: "#1E2A55", c2: "#D9B26A", metal: 1, line: 1, size: 1 }, controls: ["c1", "c2", "line", "size"], labels: { c1: "Stripe colour", c2: "Accent stripe" },
    draw: (p) => { const g = 0.2 * p.size, k = Math.floor(p.seed * 1.7) % 5; let i = 0; for (let x = -1.1; x < 1.15; x += g, i++) p.fill(P.rect(x, -0.5, 0.014 * p.lw * (i === k ? 2.2 : 1), p.L + 1.5), i === k ? { c: p.c2, m: 1 } : { c: p.c1 }); } },
  { id: "sp-sport-stripes", name: "Sport Stripes", note: "Athletic sock stripes: two bold bands near the cuticle on crisp white.", tags: ["trending"], tones: ["white", "red", "blue"], occasions: ["everyday", "vacation"],
    look: { base: "#FBF8F5", c1: "#C2182F", c2: "#1E3A8A", line: 1 }, controls: ["c1", "c2", "line"], labels: { c1: "First stripe", c2: "Second stripe" },
    draw: (p) => { const y = p.cutY(0) + 0.42, w = 0.075 * p.lw; for (const [k, c] of [[0, p.c1], [1, p.c2]] as [number, string][]) { const yy = y + k * w * 2.1; p.fill(P.poly(Array.from({ length: 25 }, (_, i): Pt => { const x = -1.3 + (2.6 * i) / 24; return [x, yy + 0.06 * (1 - x * x)]; }).concat(Array.from({ length: 25 }, (_, i): Pt => { const x = 1.3 - (2.6 * i) / 24; return [x, yy + w + 0.06 * (1 - x * x)]; }))), { c }); } } },
  { id: "sp-tartan", name: "Tartan Plaid", note: "Burgundy, forest and navy tartan woven in translucent bands with a gold overcheck.", tags: ["trending"], tones: ["red", "green", "gold"], occasions: ["festive", "office", "party"],
    look: { base: "#6E1426", c1: "#1F4A33", c2: "#1D2650", c3: "#D9B26A", size: 1 }, controls: ["c1", "c2", "c3", "size"], labels: { c1: "First band", c2: "Second band", c3: "Overcheck" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), G = rgb(p.c3), u = 0.62 * p.size; field(p, (x, y) => { const fx = ((x / u) % 1 + 1) % 1, fy = ((y / u) % 1 + 1) % 1, bx = fx < 0.38, by = fy < 0.38, tx = Math.abs(fx - 0.7) < 0.03, ty = Math.abs(fy - 0.7) < 0.03, tw = ((Math.floor(x * 96) + Math.floor(y * 96)) & 1) ? 1 : 0.85; if (tx || ty) return [G, 0.85, 0.6]; if (bx && by) return [lerp3(A, B, 0.5).map((v) => v * 0.8), 0.95 * tw]; if (bx) return [A, 0.7 * tw]; if (by) return [B, 0.7 * tw]; return null; }); } },
  { id: "sp-argyle", name: "Argyle Prep", note: "Camel and cream argyle diamonds crossed by fine dashed lines.", tags: ["everyday"], tones: ["nude", "white", "black"], occasions: ["office", "everyday"],
    look: { base: "#F2E8DA", c1: "#B68A5E", c2: "#2A2224", size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Diamond colour", c2: "Line colour" },
    draw: (p) => { const w = 0.46 * p.size, h = 0.62 * p.size; let r = 0; for (let y = -0.2; y < p.L + 0.5; y += h / 2, r++) for (let x = -1.2 + (r % 2) * (w / 2); x < 1.3; x += w) if ((r + Math.round(x / w)) % 2 === 0) p.fill(P.poly([[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]]), { c: alpha(p.c1, 0.85) }); for (let k = -6; k < 8; k++) for (const sg of [1, -1]) { const x0 = k * w * 0.5 - 1.2; for (let t = 0; t < 1; t += 0.06) { const ax = x0 + sg * t * w * 4, ay = -0.2 + t * h * 4; p.fill(P.line([ax, ay], [ax + sg * w * 0.08, ay + h * 0.08]), { c: p.c2, w: 0.012 }); } } } },
  { id: "sp-linear-gold", name: "Linear Gold", note: "Gold hairlines drawn across milky nude at off-beat spacings: linear nail art at its most refined.", tags: ["trending", "everyday", "luxury"], tones: ["gold", "white", "nude"], occasions: ["office", "everyday", "bridal"],
    look: { base: "#EFDDD3", c1: "#C99A45", c2: "#C99A45", metal: 1, line: 1, density: 0.5 }, controls: ["c1", "line", "density", "metal"], labels: { c1: "Line colour", density: "Lines" },
    draw: (p) => { const s = side(p), n = p.count(2, 5); for (let i = 0; i < n; i++) { const y = p.L * (0.25 + (0.6 * (i + p.rand() * 0.5)) / n), x0 = (p.rand() > 0.4 ? -1.3 : -0.2 + p.rand() * 0.3) * s, x1 = (p.rand() > 0.4 ? 1.3 : 0.3 + p.rand() * 0.4) * s; p.fill(P.line([x0, y], [x1, y + 0.03 * (x1 - x0)]), { c: chromeFill(p, p.c1, y - 0.3, y + 0.3), w: 0.03 * p.lw, m: 1, h: 0.2, cap: "round" }); } } },
  { id: "sp-cherry-gingham", name: "Cherry Gingham", note: "Translucent cherry gingham, picnic-check over sheer pink.", tags: ["korean"], tones: ["red", "white"], occasions: ["vacation", "everyday", "date"],
    look: { base: "#F8E2E3", c1: "#C8263E", c2: "#C8263E", size: 1 }, controls: ["c1", "size"], labels: { c1: "Check colour" },
    draw: (p) => { const C = rgb(p.c1), u = 0.24 * p.size; field(p, (x, y) => { const bx = ((x / u) % 1 + 1) % 1 < 0.5, by = ((y / u) % 1 + 1) % 1 < 0.5, a = (bx ? 0.38 : 0) + (by ? 0.38 : 0); return a > 0 ? [C, a] : null; }); } },
]);

// =====================================================================================================
// GEMS & JEWELLERY: "fine jewellery" nails with tiny gold charms and stones, nail piercings, gemstone and shell
// surfaces; mother of pearl and moss agate (fairycore) among the forecast looks.
// =====================================================================================================
/** a faceted step-cut gem (emerald cut) in a gold setting */
function stepCut(p: Pen, x: number, y: number, w: number, h: number, c: string, gold: string) {
  const cut = (k: number): Pt[] => { const ww = w * k, hh = h * k, e = Math.min(ww, hh) * 0.28; return [[x - ww + e, y - hh], [x + ww - e, y - hh], [x + ww, y - hh + e], [x + ww, y + hh - e], [x + ww - e, y + hh], [x - ww + e, y + hh], [x - ww, y + hh - e], [x - ww, y - hh + e]]; };
  p.fill(P.poly(cut(1.18)), { c: chromeFill(p, gold, y - h, y + h), m: 1, h: 0.5 }); p.fill(P.poly(cut(1)), { c: darken(c, 0.25), m: 0.3, h: 0.6 });
  [0.78, 0.56, 0.34].forEach((k, i) => p.fill(P.poly(cut(k)), { c: i % 2 ? lighten(c, 0.12) : c, m: 0.35, h: 0.6 + i * 0.1 }));
  p.dome(P.poly(cut(1)), x, y, Math.max(w, h), 0.5); p.fill(P.poly([[x - w * 0.6, y + h * 0.75], [x - w * 0.1, y + h * 0.75], [x - w * 0.55, y + h * 0.2]]), { c: WHITE, a: 0.55 });
}
const JEWEL = col("jewellery", "premium", [
  { id: "gm-ruby-cabochon", name: "Ruby Cabochon", note: "A single oval ruby in a granulated gold bezel, set like a ring on nude.", tags: ["luxury"], tones: ["red", "gold", "nude"], occasions: ["festive", "party", "bridal"],
    look: { base: "#EDCCC2", c1: "#B3102E", c2: "#D9B26A", metal: 1, size: 1, place: "center" }, controls: ["c1", "c2", "size", "place"], labels: { c1: "Stone colour", c2: "Setting colour" },
    draw: (p) => { const [x, y] = p.anchor(), s = p.size, rx = 0.3 * s, ry = 0.4 * s; p.fill(P.ellipse(x, y, rx * 1.25, ry * 1.18), { c: chromeFill(p, p.c2, y - ry, y + ry), m: 1, h: 0.5 }); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; p.fill(P.circle(x + Math.cos(a) * rx * 1.33, y + Math.sin(a) * ry * 1.25, 0.022 * s), { c: lighten(p.c2, 0.2), m: 1, h: 0.6 }); } const st = P.ellipse(x, y, rx, ry); p.fill(st, { c: p.rg(x - rx * 0.3, y + ry * 0.35, 0, ry * 1.1, [[0, lighten(p.c1, 0.5)], [0.4, p.c1], [1, darken(p.c1, 0.5)]]), m: 0.3, h: 0.7 }); p.dome(st, x, y, ry, 0.95); p.fill(P.ellipse(x - rx * 0.35, y + ry * 0.4, rx * 0.25, ry * 0.14, -0.5), { c: WHITE, a: 0.85 }); } },
  { id: "gm-gold-chain", name: "Gold Chain Drape", note: "A fine gold curb chain draped across the nail, with a tiny crystal charm hanging from it.", tags: ["trending", "luxury"], tones: ["gold", "nude"], occasions: ["party", "everyday", "date"],
    look: { base: "#EFD2C8", c1: "#D9B26A", c2: "#F4F8FF", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Chain colour", c2: "Charm colour" },
    draw: (p) => { const s = side(p), path = mirror(bez([-1.3, p.L * 0.78], [-0.4, p.L * 0.45], [0.35, p.L * 0.42], [1.3, p.L * 0.66], 60), s), l = 0.15 * p.size; let acc = 0, k = 0; for (let i = 1; i < path.length; i++) { acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (acc < l) continue; acc = 0; const [x, y] = path[i], [px, py] = path[i - 1], a = Math.atan2(y - py, x - px); p.fill(P.ellipse(x, y, l * 0.62, l * 0.36, a + (k++ % 2 ? 0.5 : -0.5)), { c: chromeFill(p, p.c1, y - 0.1, y + 0.1), w: 0.045 * p.size, m: 1, h: 0.5 }); } const mid = path[30]; p.fill(P.line(mid, [mid[0], mid[1] - 0.2]), { c: p.c1, w: 0.022, m: 1 }); crystal(p, mid[0], mid[1] - 0.32, 0.13 * p.size, p.c2); } },
  { id: "gm-nail-piercing", name: "Nail Piercing", note: "A tiny gold hoop through the free edge with a dangling crystal: the nail-piercing trend, painted.", tags: ["trending"], tones: ["gold", "nude", "white"], occasions: ["party", "date"], shapes: ["almond", "oval", "squoval", "square", "coffin", "stiletto"],
    look: { base: "#F1D4CC", c1: "#D9B26A", c2: "#F4F8FF", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Hoop colour", c2: "Crystal colour" },
    draw: (p) => { const s = side(p), x = 0.42 * s, y = p.tipY(x) - 0.22, r = 0.25 * p.size; p.fill(P.circle(x, y, 0.035), { c: "#6B4E3D", a: 0.6 }); p.fill(P.arc(x, y - r, r, -Math.PI * 0.5 + 0.35, Math.PI * 1.5 - 0.35), { c: chromeFill(p, p.c1, y - 2 * r, y), w: 0.07 * p.size, m: 1, h: 0.6 }); crystal(p, x, y - 2 * r - 0.12 * p.size, 0.13 * p.size, p.c2); } },
  { id: "gm-sapphire-pave", name: "Sapphire Pavé", note: "A curved pavé of sapphire and diamond stones in silver settings, hugging the cuticle.", tags: ["luxury", "bridal"], tones: ["blue", "silver", "white"], occasions: ["bridal", "party", "festive"],
    look: { base: "#EEDBD6", c1: "#2347B5", c2: "#F2F6FF", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Sapphire colour", c2: "Diamond colour" },
    draw: (p) => { const s = p.size * 1.8, arc: Pt[] = p.frame.cut.filter(([x]) => Math.abs(x) < 0.82).map(([x, y]) => [x * 0.92, y + 0.5 + 0.18 * (1 - x * x)]); let i = 0; for (let x = -0.66; x <= 0.67; x += 0.13 * s, i++) { const y = yAt(arc, x), big = i % 2 === 0; if (big) gem(p, x, y, 0.06 * s, p.c1, "#D6DBE3"); else crystal(p, x, y + 0.05, 0.038 * s, p.c2); } crystal(p, 0, yAt(arc, 0) + 0.2 * s, 0.05 * s, p.c2); } },
  { id: "gm-emerald-cut", name: "Emerald Cut", note: "A step-cut emerald held in gold, every facet painted to catch light.", tags: ["luxury"], tones: ["green", "gold"], occasions: ["festive", "party", "bridal"],
    look: { base: "#EFD4CA", c1: "#0E7A4E", c2: "#D9B26A", metal: 1, size: 1, place: "center" }, controls: ["c1", "c2", "size", "place"], labels: { c1: "Stone colour", c2: "Setting colour" },
    draw: (p) => { const [x, y] = p.anchor(); stepCut(p, x, y, 0.27 * p.size, 0.38 * p.size, p.c1, p.c2); } },
  { id: "gm-pearl-drop", name: "Pearl Drop", note: "A slim gold bar with a pearl hanging from it, like a single earring.", tags: ["bridal", "everyday"], tones: ["gold", "white", "nude"], occasions: ["bridal", "office", "date"],
    look: { base: "#F0D7CF", c1: "#D9B26A", c2: "#FFFBF5", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Gold colour", c2: "Pearl colour" },
    draw: (p) => { const y = p.L * 0.72, s = p.size * 1.4; p.fill(P.line([-0.42 * s, y], [0.42 * s, y]), { c: chromeFill(p, p.c1, y - 0.1, y + 0.1), w: 0.065 * s, m: 1, h: 0.5, cap: "round" }); p.fill(P.line([0, y], [0, y - 0.28 * s]), { c: p.c1, w: 0.026, m: 1 }); pearl(p, 0, y - 0.44 * s, 0.16 * s, p.c2); } },
  { id: "gm-moss-agate", name: "Moss Agate", note: "Clear agate with green moss growing through it, sealed in glassy gel.", tags: ["trending"], tones: ["green", "white"], occasions: ["everyday", "vacation"],
    look: { base: "#E9EEE6", finish: "jelly", c1: "#3F6B3A", c2: "#9CB57A", size: 1 }, fx: 4, controls: ["c1", "c2", "size"], labels: { c1: "Moss colour", c2: "Light moss" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 2.2 / p.size, sd = p.seed * 8.3; field(p, (x, y) => { const w = fbm(x * sc + sd, y * sc, 2, 3), n = fbm(x * sc * 2.4 + w * 2.2, y * sc * 2.4 + w * 2, 3, 5), den = ss(0.52, 0.7, n) * ss(0.25, 0.6, fbm(x * 1.1 + sd, y * 0.9, 4, 2)); return den > 0.02 ? [lerp3(B, A, ss(0.55, 0.75, n)), den * 0.9] : null; }); } },
  { id: "gm-gold-foil-marble", name: "Gold Foil Marble", note: "White Carrara marble with torn sheets of gold foil laid over the veins.", tags: ["luxury", "bridal"], tones: ["white", "gold"], occasions: ["bridal", "office", "party"],
    look: { base: "#F6F4F1", c1: "#9198A2", c2: "#D9B26A", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Vein colour", c2: "Foil colour" },
    draw: (p) => { stone(p, { vein: p.c1, cloud: "#D3D6DB", cloudA: 0.3, veinA: 0.75 }); const G = rgb(p.c2), Gl = rgb(lighten(p.c2, 0.4)), s = side(p), sd = p.seed * 2.9; field(p, (x, y) => { const n = fbm(x * 1.8 + sd, y * 1.4, 9, 4) + 0.18 * (x * s) - 0.1; if (n < 0.6) return null; return [noise(x * 22, y * 22, 4) > 0.6 ? Gl : G, ss(0.6, 0.615, n), 1, 0, 0.15]; }); } },
  { id: "gm-mother-of-pearl", name: "Mother of Pearl", note: "Layered shell plates that flash pink, mint and blue under a pearl glaze.", tags: ["trending", "luxury"], tones: ["white", "pink", "multi"], occasions: ["bridal", "everyday", "party"],
    look: { base: "#F3EEEA", c1: "#F4D6E4", c2: "#D2ECEA", metal: 0.6, size: 1 }, fx: 2, controls: ["c1", "c2", "size", "metal"], labels: { c1: "First flash", c2: "Second flash" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), C3 = rgb("#DCE2F7"), W = [255, 255, 255], v = cells(p, Math.round(9 / p.size)); field(p, (x, y) => { const { d1, d2, k } = v(x, y), band = Math.sin((d1 * 30 + k * 1.7) ) * 0.5 + 0.5, base = [A, B, C3][k % 3], e = ss(0.025, 0, d2 - d1); return [lerp3(lerp3(base, W, band * 0.55), W, e * 0.8), 0.7, 0.5, 0, 0.05 + e * 0.15]; }); } },
  { id: "gm-abalone", name: "Abalone Shell", note: "Paua abalone: swirling peacock blues, greens and violets with a deep oily shine.", tags: ["luxury"], tones: ["blue", "green", "purple"], occasions: ["party", "vacation"],
    look: { base: "#16324A", c1: "#2FB3A3", c2: "#7A5BD6", metal: 0.6, size: 1 }, fx: 2, controls: ["c1", "c2", "size", "metal"], labels: { c1: "First flash", c2: "Second flash" },
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), D = rgb("#0B2238"), sc = 1.4 / p.size, sd = p.seed * 3.5; field(p, (x, y) => { const w = fbm(x * sc + sd, y * sc, 1, 3), t = Math.sin((x * 1.1 + y * 1.7 + w * 3.2) * 7.5) * 0.5 + 0.5, u = fbm(x * 1.6 + w * 1.5, y * 1.6, 5, 3), c = lerp3(lerp3(D, A, t * t), B, ss(0.4, 0.75, u) * 0.85), hi = ss(0.9, 1, t) * 0.45; return [lerp3(c, [235, 250, 255], hi), 0.92, 0.55, 0, 0.05]; }); } },
]);

// =====================================================================================================
// JAPANESE 3D GEL: sculptural, hand-built gel replacing ready-made charms; dome tips, raised relief, tone-on-tone
// texture and kintsugi gold. Relief is painted into the height channel so it catches real light on the 3D nail.
// =====================================================================================================
const JAPANESE = col("japanese-3d", "premium", [
  { id: "j3-kintsugi", name: "Kintsugi", note: "Matte ceramic mended with raised gold seams, after the Japanese art of golden repair.", tags: ["japanese", "luxury"], tones: ["black", "gold"], occasions: ["party", "festive", "office"],
    look: { base: "#1B1A1C", finish: "matte", c1: "#D9B26A", c2: "#D9B26A", metal: 1, line: 1 }, controls: ["c1", "line", "finish", "metal"], labels: { c1: "Gold colour" },
    draw: (p) => { const s = side(p), crack = (pts: Pt[], w: number) => ribbon(p, pts, w * 0.4, w, w * 0.25, { c: chromeFill(p, p.c1), m: 1, h: 0.55 }); const main: Pt[] = mirror(Array.from({ length: 14 }, (_, i): Pt => { const t = i / 13; return [-1.2 + 2.4 * t + 0.08 * Math.sin(i * 2.3 + p.seed), p.L * (0.3 + 0.5 * t) + 0.09 * Math.sin(i * 1.7)]; }), s); crack(main, 0.05); const b1 = main[5], b2 = main[9]; crack([b1, [b1[0] + 0.15 * s, b1[1] + 0.35], [b1[0] + 0.05 * s, b1[1] + 0.7]], 0.035); crack([b2, [b2[0] - 0.1 * s, b2[1] - 0.4], [b2[0] + 0.1 * s, b2[1] - 0.8]], 0.03); } },
  { id: "j3-celadon-crackle", name: "Celadon Crackle", note: "Celadon glaze crazed with a fine crackle network, glossy like fired porcelain.", tags: ["japanese"], tones: ["green", "white"], occasions: ["office", "everyday"],
    look: { base: "#B9D3C2", c1: "#5E7F6C", c2: "#E8F2EC", size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Crackle colour", c2: "Glaze colour" },
    draw: (p) => { const L = rgb(p.c2), C = rgb(p.c1), v = cells(p, Math.round(26 / p.size)), sd = p.seed * 1.3; field(p, (x, y) => { const { d1, d2 } = v(x, y), e = ss(0.018, 0.004, d2 - d1), g = fbm(x * 2 + sd, y * 2, 2, 3); return e > 0.05 ? [C, e * 0.8] : [L, 0.25 * ss(0.4, 0.75, g)]; }); } },
  { id: "j3-clear-gel-waves", name: "Clear Gel Waves", note: "Raised ridges of clear builder gel rippling over sheer pink, texture you can see the light run along.", tags: ["japanese", "korean", "3d", "trending"], tones: ["pink", "white"], occasions: ["everyday", "date", "party"],
    look: { base: "#F3CBD3", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.5, line: 1 }, controls: ["density", "line"], labels: { density: "Ridges" },
    draw: (p) => { const s = side(p), n = p.count(3, 6); for (let k = 0; k < n; k++) { const y = p.L * (0.2 + (0.7 * k) / Math.max(1, n - 1)), l = mirror(Array.from({ length: 33 }, (_, i): Pt => { const x = -1.3 + (2.6 * i) / 32; return [x, y + 0.14 * Math.sin(x * 3 + k * 1.3) + 0.12 * x]; }), s); ribbon(p, l, 0.02, 0.1, 0.02, { c: alpha(WHITE, 0.22), h: 0.75 }); ribbon(p, offset(l, 0.02), 0.005, 0.02, 0.005, { c: alpha(WHITE, 0.6) }); } } },
  { id: "j3-pearl-cluster", name: "Pearl Cluster", note: "An asymmetric cluster of raised pearls and gold beads gathered at one corner.", tags: ["japanese", "3d", "bridal"], tones: ["white", "gold"], occasions: ["bridal", "date", "party"],
    look: { base: "#F1DCD5", c1: "#FFFBF5", c2: "#D9B26A", metal: 1, size: 1 }, controls: ["c1", "c2", "size"], labels: { c1: "Pearl colour", c2: "Bead colour" },
    draw: (p) => { const s = side(p), cx = 0.3 * s, cy = p.L * 0.32, z = p.size * 1.75; [[0, 0, 0.13], [0.2, 0.12, 0.09], [-0.17, 0.14, 0.08], [0.08, 0.27, 0.065], [-0.03, -0.18, 0.07], [0.24, -0.1, 0.055]].forEach(([dx, dy, r]) => pearl(p, cx + dx * s * z, cy + dy * z, r * z, p.c1)); for (const [dx, dy] of [[-0.22, -0.04], [0.32, 0.08], [-0.12, 0.3], [0.15, -0.25]]) { const x = cx + dx * s * z, y = cy + dy * z; p.fill(P.circle(x, y, 0.028 * z), { c: chromeFill(p, p.c2, y - 0.05, y + 0.05), m: 1, h: 0.6 }); p.dome(P.circle(x, y, 0.028 * z), x, y, 0.028 * z, 0.7); } } },
  { id: "j3-tone-on-tone-bloom", name: "Tone-on-Tone Bloom", note: "Flowers sculpted in gel the same colour as the nail, visible only as relief and shadow.", tags: ["japanese", "3d", "everyday"], tones: ["nude", "pink"], occasions: ["office", "everyday", "bridal"],
    look: { base: "#E7C3BA", c1: "#E7C3BA", c2: "#E7C3BA", size: 1, density: 0.4 }, controls: ["size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 3), { min: 0.75 * p.size })) { const r = 0.4 * p.size, a0 = p.rand() * 6; for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2, px = x + Math.cos(a) * r * 0.48, py = y + Math.sin(a) * r * 0.48, pe = P.ellipse(px, py, r * 0.46, r * 0.27, a); p.fill(pe, { c: p.rg(px - 0.05, py + 0.05, 0, r * 0.5, [[0, alpha(lighten(p.base, 0.35), 0.85)], [1, alpha(darken(p.base, 0.2), 0.85)]]), h: 0.3 }); p.dome(pe, px, py, r * 0.46, 0.8); } gel(p, P.circle(x, y, r * 0.14), x, y, r * 0.14, darken(p.base, 0.1), 0.5, 0.95); } } },
  { id: "j3-sakura-dome", name: "Sakura Dome", note: "A clear gel dome over the tip with tiny sakura petals floating inside it.", tags: ["japanese", "3d", "trending"], tones: ["pink", "white"], occasions: ["everyday", "date", "vacation"],
    look: { base: "#F4E1E3", c1: "#EC8FAD", c2: "#FFFFFF", density: 0.5, depth: 1 }, controls: ["c1", "density", "depth"], labels: { c1: "Petal colour", depth: "Dome depth" },
    draw: (p) => { const d = tipDepth(p, 0.55) * p.depth, edge = vLine(p, d, 0.3), dome = above(edge, p); for (const [x, y] of p.scatter(p.count(3, 7), { min: 0.22, y0: p.L - d + 0.08 })) { const r = 0.085 + p.rand() * 0.05, a = p.rand() * 6; p.fill(P.drop(x, y, r, a), { c: p.rg(x, y, 0, r * 1.6, [[0, lighten(p.c1, 0.4)], [1, p.c1]]) }); p.fill(P.circle(x, y, r * 0.2), { c: darken(p.c1, 0.2) }); } p.fill(dome, { c: alpha(p.c2, 0.12), h: 0.35 }); p.dome(dome, 0, p.L - d * 0.35, d * 1.1, 0.9); p.fill(P.curve(edge), { c: alpha(p.c2, 0.85), w: 0.016, h: 0.4 }); } },
  { id: "j3-ribbon-relief", name: "Ribbon Relief", note: "A white gel ribbon sculpted in relief, curling across a milky glass base.", tags: ["japanese", "3d", "korean"], tones: ["white", "pink"], occasions: ["bridal", "date", "everyday"],
    look: { base: "#F3E4E6", finish: "jelly", c1: "#FFFFFF", c2: "#FFFFFF", line: 1 }, fx: 4, controls: ["c1", "line"], labels: { c1: "Ribbon colour" },
    draw: (p) => { const l = flow(p, [[-0.95, 0.1], [-0.2, 0.25], [0.4, 0.4], [0.15, 0.58], [-0.25, 0.52], [-0.05, 0.4], [0.5, 0.65], [0.3, 0.88], [-0.3, 1.02]]); ribbon(p, l, 0.03, 0.13, 0.03, { c: p.lg(-1, 0, 1, p.L, [[0, p.c1], [0.5, darken(p.c1, 0.06)], [1, p.c1]]), h: 0.75 }); ribbon(p, offset(l, 0.025), 0.006, 0.025, 0.006, { c: alpha(WHITE, 0.9) }); } },
]);

// =====================================================================================================
// MODERN BRIDAL: sheer milky bases with a high-gloss finish, glazed pearl, jewelled detail and pared-back Indian bridal.
// =====================================================================================================
const BRIDE_NEW = col("modern-bridal", "detailed", [
  { id: "mb-milky-glaze", name: "Milky Bridal Glaze", note: "A sheer milky base under a pearl glaze, polished to a high shine: the modern no-mani bride.", tags: ["trending", "bridal", "everyday"], tones: ["white", "pink"], occasions: ["bridal", "everyday", "office"],
    look: { base: "#F4E7E6", c1: "#FFF8F6", c2: "#FFF8F6", metal: 0.4 }, fx: 2, controls: ["c1", "metal"], labels: { c1: "Glaze colour" },
    draw: (p) => p.fill(p.full(), { c: p.lg(-1, 0, 1, p.L, [[0, alpha(p.c1, 0.55)], [0.5, alpha(WHITE, 0.75)], [1, alpha(p.c1, 0.55)]]), m: 1 }) },
  { id: "mb-veil-lace", name: "Veil Lace Bride", note: "A sheer white veil fading up the nail, bordered with lace and a single crystal.", tags: ["bridal", "luxury"], tones: ["white", "silver"], occasions: ["bridal"],
    look: { base: "#E6BEB4", c1: "#FFFFFF", c2: "#F4F8FF", depth: 1 }, controls: ["c1", "c2", "depth"], labels: { c1: "Veil colour", c2: "Crystal colour" },
    draw: (p) => { const d = p.L * 0.55 * p.depth, edge = vLine(p, d, 0.1); p.fill(p.full(), { c: p.lg(0, p.L - d - 0.3, 0, p.L, [[0, alpha(p.c1, 0)], [0.6, alpha(p.c1, 0.55)], [1, alpha(p.c1, 0.88)]]) }); tulle(p, (x, y) => (y > yAt(edge, x) && y < yAt(edge, x) + 0.4 ? 1 : 0), p.c1, 12, 0.2); scallops(p, edge, 0.1, p.c1); crystal(p, 0, yAt(edge, 0) - 0.22, 0.1, p.c2); } },
  { id: "mb-minimal-kundan", name: "Minimal Kundan", note: "One polki-style kundan motif and a gold dot arch on bare nude, for the modern Indian bride.", tags: ["bridal", "luxury"], tones: ["gold", "red", "nude"], occasions: ["bridal", "festive"], tier: "premium",
    look: { base: "#EDCDC0", c1: "#D9B26A", c2: "#B3102E", c3: "#0E7A4E", metal: 1, size: 1 }, controls: ["c1", "c2", "c3", "size"], labels: { c1: "Gold colour", c2: "Centre stone", c3: "Drop stone" },
    draw: (p) => { const x = 0, y = p.cutY(0) + 0.8 * Math.min(1, p.L / 2.6), s = p.size * 2.1 * Math.min(1, p.L / 2.6); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; p.fill(P.ellipse(x + Math.cos(a) * 0.15 * s, y + Math.sin(a) * 0.15 * s, 0.075 * s, 0.05 * s, a), { c: p.rg(x, y, 0, 0.25 * s, [[0, "#FFF6E6"], [1, "#E9D9C0"]]), m: 0.4, h: 0.5 }); } gem(p, x, y, 0.08 * s, p.c2, p.c1); gem(p, x, y - 0.3 * s, 0.045 * s, p.c3, p.c1); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + (0.76 * i) / 8); p.fill(P.circle(x + Math.cos(a) * 0.42 * s, y + Math.sin(a) * 0.45 * s, 0.022 * s), { c: p.c1, m: 1, h: 0.5 }); } } },
  { id: "mb-blush-glaze-pearls", name: "Blush Glaze Pearls", note: "Soft pink glazed chrome with a line of seed pearls running down one side.", tags: ["bridal", "chrome"], tones: ["pink", "white"], occasions: ["bridal", "date"],
    look: { base: "#F1C9CF", c1: "#FBE4E8", c2: "#FFFBF5", metal: 0.55, size: 1 }, fx: 2, controls: ["c1", "c2", "size", "metal"], labels: { c1: "Glaze colour", c2: "Pearl colour" },
    draw: (p) => { p.fill(p.full(), { c: alpha(p.c1, 0.55), m: 1 }); const s = side(p); for (let y = 0.35; y < p.L - 0.2; y += 0.17 * p.size) { const x = (p.hw(y) - 0.24) * s; pearl(p, x, y, (0.06 + 0.015 * Math.sin(y * 3)) * p.size, p.c2); } } },
  { id: "mb-pearl-edge-french", name: "Pearl Edge French", note: "An ivory French tip finished with a row of raised micro pearls along its edge.", tags: ["bridal", "luxury"], tones: ["white", "nude"], occasions: ["bridal", "date"],
    look: { base: "#E8C1B7", c1: "#F8EFE2", c2: "#FFFBF5", depth: 1, size: 1 }, controls: ["c1", "c2", "depth", "size"], labels: { c1: "Tip colour", c2: "Pearl colour" },
    draw: (p) => { const d = tipDepth(p, 0.36) * p.depth, edge = vLine(p, d, 0.3); p.fill(above(edge, p), { c: p.c1 }); for (let x = -0.76; x <= 0.77; x += 0.12 * p.size) pearl(p, x, yAt(edge, x), 0.055 * p.size, p.c2); } },
  { id: "mb-babys-breath", name: "Baby's Breath", note: "Tiny white baby's-breath sprigs pressed inside milky jelly, like a bouquet under glass.", tags: ["bridal", "korean"], tones: ["white", "green"], occasions: ["bridal", "everyday"],
    look: { base: "#EBD2CC", c1: "#FFFFFF", c2: "#7E9668", density: 0.5 }, controls: ["c1", "c2", "density"], labels: { c1: "Flower colour", c2: "Stem colour" },
    draw: (p) => { p.fill(p.full(), { c: alpha("#FFF8F5", 0.42) }); const s = side(p), n = p.count(2, 3); for (let k = 0; k < n; k++) { const x0 = (-0.4 + (0.8 * k) / Math.max(1, n - 1)) * s, top: Pt = [x0 + (p.rand() - 0.3) * 0.5, p.L * (0.6 + 0.3 * p.rand())], stem = bez([x0, p.L * 0.22], [x0, p.L * 0.3], [top[0], top[1] - 0.5], top, 16); p.fill(P.curve(stem), { c: p.c2, w: 0.016 }); for (let i = 0; i < 7; i++) { const b = stem[8 + Math.floor(p.rand() * 8)], ex: Pt = [b[0] + (p.rand() - 0.5) * 0.5, b[1] + 0.05 + p.rand() * 0.3]; p.fill(P.line(b, ex), { c: p.c2, w: 0.011 }); for (let j = 0; j < 4; j++) { const fx = ex[0] + (p.rand() - 0.5) * 0.09, fy = ex[1] + (p.rand() - 0.5) * 0.09, fr = 0.045 + p.rand() * 0.02; p.fill(P.flower(fx, fy, fr, 5, p.rand() * 6, 0.7), { c: p.c1, h: 0.35 }); p.fill(P.circle(fx, fy, fr * 0.28), { c: "#D9C9A3" }); } } } } },
]);

export const MODERN_DESIGNS: ArtDesign[] = [...MAGNETIC, ...GLASS, ...CHROME_NEW, ...AURA, ...LACE, ...FRENCH_NEW, ...STRIPES, ...JEWEL, ...JAPANESE, ...BRIDE_NEW];
