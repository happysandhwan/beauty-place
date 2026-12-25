/**
 * The nail art library: every design the studio offers, in one configurable list.
 * Pure data and drawing programs. It imports no browser or three.js code at load, so the server reads it too:
 * the order endpoint checks art ids against it and prices them from it.
 *
 * Each design has:
 *   look      what applying it does: base polish, finish, art colours and starting settings (the thumbnail shows exactly this)
 *   controls  only the settings that design actually uses
 *   tier      its price (see data/pricing.ts)
 *   draw      the painting program (lib/nailArt/painter.ts), or `shader` for the seven original GPU-drawn styles
 *   fx        a live shader effect on top of the paint (holographic, iridescent, cat eye, velvet, jelly)
 *   decor     real 3D pieces set on the nail (components/three/artDecor.ts)
 */
import type { Shape } from "@/data/nailOptions";
import { P, alpha, darken, fbm, hsl, lighten, mix, noise, rgb, type Draw, type Pen, type Pt } from "./painter";
import { GOLD, INK, LEAF, M, SILVER, WHITE, flakes } from "./motifs";

export const ART_CATEGORIES = [
  { id: "french", label: "French tips", code: "FR" }, { id: "floral", label: "Floral", code: "FL" }, { id: "bridal", label: "Bridal", code: "BR" },
  { id: "chrome", label: "Chrome & metallic", code: "CH" }, { id: "minimal", label: "Minimal", code: "MN" }, { id: "trending", label: "Trending", code: "TR" },
  { id: "marble", label: "Marble", code: "MB" }, { id: "glitter", label: "Glitter", code: "GL" }, { id: "abstract", label: "Abstract", code: "AB" },
  { id: "cute", label: "Cute & playful", code: "CU" }, { id: "premium", label: "Premium 3D art", code: "3D" }, { id: "seasonal", label: "Seasonal & festive", code: "SF" },
  // the curated salon collections (lib/nailArt/curated.ts)
  { id: "glitter-ombre", label: "Glitter Ombre", code: "GO" }, { id: "butterfly", label: "Butterfly", code: "BF" }, { id: "luxury-french", label: "Luxury French", code: "LF" },
  { id: "hearts", label: "Hearts & Romance", code: "HR" }, { id: "matte", label: "Matte Luxury", code: "ML" }, { id: "swirls", label: "Swirls & Ribbons", code: "SR" },
  { id: "bridal-collection", label: "Bridal Collection", code: "BC" }, { id: "korean", label: "Korean Nail Art", code: "KR" }, { id: "premium-floral", label: "Premium Floral", code: "PF" },
  { id: "luxury-stone", label: "Luxury Stone", code: "LS" },
  // the 2026/27 trend collections (lib/nailArt/modern.ts)
  { id: "magnetic", label: "Cat Eye & Velvet", code: "MG" }, { id: "glass-jelly", label: "Glass & Jelly", code: "GJ" }, { id: "liquid-chrome", label: "Liquid Chrome", code: "LC" },
  { id: "aura-nuance", label: "Aura & Nuance", code: "AN" }, { id: "lace-coquette", label: "Lace & Coquette", code: "CQ" }, { id: "modern-french", label: "Modern French", code: "MF" },
  { id: "stripes-prep", label: "Stripes & Prep", code: "SP" }, { id: "jewellery", label: "Gems & Jewellery", code: "GM" }, { id: "japanese-3d", label: "Japanese 3D Gel", code: "J3" },
  { id: "modern-bridal", label: "Modern Bridal", code: "NB" },
] as const;
export type ArtCategory = (typeof ART_CATEGORIES)[number]["id"];
export type ArtControl = "c1" | "c2" | "c3" | "size" | "rotate" | "place" | "density" | "glitter" | "metal" | "decoSize" | "line" | "depth" | "fade" | "finish";
export const CONTROL_LABEL: Record<ArtControl, string> = { c1: "Art colour", c2: "Second colour", c3: "Accent colour", size: "Pattern size", rotate: "Pattern angle", place: "Placement", density: "Density", glitter: "Glitter", metal: "Metallic shine", decoSize: "3D piece size", line: "Line thickness", depth: "French tip depth", fade: "Gradient intensity", finish: "Gloss or matte" };
/** a control's name for one design (a design can call its first colour "Tip colour", its accent "Glitter colour", and so on) */
export const controlLabel = (d: ArtDesign | null, c: ArtControl) => d?.labels?.[c] ?? CONTROL_LABEL[c];
/** price tiers; the amounts live in data/pricing.ts */
export type ArtTier = "french" | "frenchLuxe" | "standard" | "detailed" | "premium";
export const TIER_LABEL: Record<ArtTier, string> = { french: "French tips", frenchLuxe: "Luxe French tips", standard: "Nail art", detailed: "Detailed nail art", premium: "Premium 3D nail art" };
export const COMPLEXITY: Record<ArtTier, "Simple" | "Detailed" | "Premium"> = { french: "Simple", frenchLuxe: "Detailed", standard: "Simple", detailed: "Detailed", premium: "Premium" };
export const TONES = ["pink", "red", "nude", "white", "black", "gold", "silver", "blue", "green", "purple", "orange", "multi"] as const;
export type Tone = (typeof TONES)[number];
export const OCCASIONS = ["everyday", "office", "party", "bridal", "festive", "date", "vacation"] as const;
export type Occasion = (typeof OCCASIONS)[number];
/** live shader effects: 1 holographic, 2 iridescent pearl, 3 cat eye, 4 jelly glass, 5 velvet */
export type ArtFx = 0 | 1 | 2 | 3 | 4 | 5;

export interface ArtLook { base: string; c1: string; c2: string; c3?: string; finish?: "glossy" | "matte" | "jelly"; size?: number; density?: number; glitter?: number; metal?: number; decoSize?: number; place?: "center" | "tip" | "base" | "side"; rotate?: number; line?: number; depth?: number; fade?: number }
export interface ArtDesign {
  id: string; code: string; name: string; note: string; cat: ArtCategory; tier: ArtTier;
  tags: string[]; tones: Tone[]; occasions: Occasion[]; shapes: Shape[];
  look: ArtLook; controls: ArtControl[];
  draw?: Draw; shader?: number; fx?: ArtFx; decor?: string;
  /** sparkle size in the shader: 1 is regular glitter, 2-3 is micro glitter */
  grain?: number;
  /** names for this design's controls, where the generic ones would be vague */
  labels?: Partial<Record<ArtControl, string>>;
  /** the curated collection it belongs to, if any (see lib/nailArt/curated.ts) */
  collection?: string;
  /** retired from the customer-facing library (still resolvable, so saved orders, links and gallery looks keep working) */
  retired?: boolean;
}

import { TAU, chrome, field, lerp3, ss, stone, tipDepth } from "./kit";
import { CURATED_CATEGORIES, CURATED_DESIGNS, CURATED_REUSE } from "./curated";
import { MODERN_DESIGNS } from "./modern";

// ---------- the library
type Spec = Omit<ArtDesign, "code" | "cat" | "tier" | "shapes" | "tags"> & { tier?: ArtTier; shapes?: Shape[]; tags?: string[] };
const ALL_SHAPES: Shape[] = ["almond", "oval", "squoval", "square", "coffin", "stiletto", "round"];
const cat = (c: ArtCategory, tier: ArtTier, list: Spec[]): ArtDesign[] => list.map((s, i) => ({ shapes: ALL_SHAPES, tags: [], ...s, tier: s.tier ?? tier, cat: c, code: `${ART_CATEGORIES.find((x) => x.id === c)!.code}-${String(i + 1).padStart(2, "0")}` }));

const FRENCH = cat("french", "french", [
  { id: "french-classic", name: "Classic French", note: "The crisp white smile line.", tags: ["minimal", "trending"], tones: ["white", "nude"], occasions: ["everyday", "office", "bridal"], shapes: ["almond", "square", "oval", "squoval"], look: { base: "#F2CFC8", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["c1"], shader: 1 },
  { id: "french-micro", name: "Micro French", note: "A whisper-thin tip that follows the free edge.", tags: ["minimal", "trending"], tones: ["white", "nude"], occasions: ["everyday", "office"], look: { base: "#EFCBC3", c1: "#FFFFFF", c2: "#FFFFFF", size: 1 }, controls: ["c1", "size"],
    draw: (p) => p.fill(p.tipBand(0.1 + 0.1 * p.size), { c: p.c1 }) },
  { id: "french-double", name: "Double French", note: "A tip and a floating second line beneath it.", tones: ["white", "pink"], occasions: ["everyday", "date"], look: { base: "#F3D6CF", c1: "#FFFFFF", c2: "#C98D7E" }, controls: ["c1", "c2", "size"],
    draw: (p) => { const d = tipDepth(p, 0.26); p.fill(p.tipBand(d, 0.15), { c: p.c1 }); p.fill(p.tipStripe(d + 0.09 * p.size, 0.055 * p.size, 0.15), { c: p.c2 }); } },
  { id: "french-reverse", name: "Reverse French", note: "The colour moves to the cuticle as a moon.", tones: ["nude", "red"], occasions: ["office", "party"], look: { base: "#F2D7CF", c1: "#7A0E1E", c2: "#7A0E1E" }, controls: ["c1", "size"],
    draw: (p) => p.fill(p.cuticleBand(0.42 * p.size + 0.12), { c: p.c1 }) },
  { id: "french-chrome", name: "Chrome French", note: "Mirror chrome tips over sheer nude.", tier: "frenchLuxe", tags: ["trending"], tones: ["silver", "nude"], occasions: ["party", "date"], look: { base: "#EBCFC6", c1: "#D9DCE2", c2: "#D9DCE2", metal: 0.95 }, controls: ["c1", "size", "metal"],
    draw: (p) => { const d = tipDepth(p, 0.3); p.fill(p.tipBand(d, 0.18), { c: p.lg(-1, p.L, 1, p.L - d, [[0, lighten(p.c1, 0.4)], [0.5, p.c1], [1, darken(p.c1, 0.2)]]), m: 1, h: 0.12 }); } },
  { id: "french-glitter", name: "Glitter French", note: "Sparkling tips edged with a fine line.", tier: "frenchLuxe", tones: ["gold", "nude"], occasions: ["party", "festive"], look: { base: "#F1D0C6", c1: "#E8C27A", c2: "#E8C27A", glitter: 0.9 }, controls: ["c1", "size", "glitter"],
    draw: (p) => { const d = tipDepth(p, 0.32), band = p.tipBand(d, 0.12); p.fill(band, { c: p.c1, a: 0.75, g: 1 }); flakes(p, 26, [p.c1, lighten(p.c1, 0.4)], 0.035, { y0: p.L - d - 0.1, m: 0.8 }); p.fill(P.curve(p.tipLine(d, 0.12)), { c: p.c1, w: 0.025, m: 1 }); } },
  { id: "french-side", name: "Side French", note: "An asymmetric tip sweeping to one side.", tones: ["white", "black"], occasions: ["office", "date"], look: { base: "#EFD2CA", c1: "#1A1418", c2: "#1A1418" }, controls: ["c1", "size"],
    draw: (p) => p.fill(p.tipBand(tipDepth(p, 0.42), 0, 0.85), { c: p.c1 }) },
  { id: "french-rainbow", name: "Rainbow French", note: "A pastel tip on every nail, each its own colour.", tags: ["trending"], tones: ["multi"], occasions: ["vacation", "everyday"], look: { base: "#F4DCD6", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["size"],
    draw: (p) => { const h = (p.seed * 0.19 + 0.95) % 1; p.fill(p.tipBand(tipDepth(p, 0.3), 0.12), { c: p.lg(-1, 0, 1, 0, [[0, hsl(h, 0.7, 0.76)], [1, hsl(h + 0.08, 0.72, 0.72)]]) }); } },
  { id: "french-v-cut", name: "V-Cut French", note: "A sharp chevron instead of a smile.", tones: ["white", "red"], occasions: ["party", "office"], shapes: ["coffin", "square", "almond", "stiletto"], look: { base: "#F0D2CA", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["c1", "size"],
    draw: (p) => { const d = tipDepth(p, 0.5), cy = p.tipY(0) - d, sy = Math.min(p.tipY(-0.95), p.tipY(0.95)) - 0.06; p.fill(P.poly([[-1.6, sy], [0, cy], [1.6, sy], [1.6, p.L + 1], [-1.6, p.L + 1]]), { c: p.c1 }); } },
  { id: "french-floating", name: "Floating French", note: "A line suspended just below the free edge.", tags: ["minimal"], tones: ["white", "nude"], occasions: ["office", "everyday"], look: { base: "#EDCDC4", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["c1", "size"],
    draw: (p) => p.fill(p.tipStripe(tipDepth(p, 0.3), 0.095 * p.size, 0.35), { c: p.c1 }) },
]);

const FLORAL = cat("floral", "detailed", [
  { id: "floral-cherry-blossom", name: "Cherry Blossom", note: "Blossoms on a fine brown branch.", tags: ["trending"], tones: ["pink"], occasions: ["everyday", "date"], look: { base: "#F6E3E3", c1: "#F4B6C3", c2: "#C2566A", size: 1, density: 0.5 }, controls: ["c1", "c2", "size", "density"],
    draw: (p) => { const y0 = p.L * 0.18; M.sprig(p, [[-1.2, y0], [-0.4, y0 + 0.5], [0.3, y0 + 0.75], [0.9, y0 + 1.2]], "#6B4A3A", 0.0001, 0.03, true); for (const [x, y] of p.scatter(p.count(2, 6), { min: 0.42 * p.size })) M.blossom(p, x, y, 0.42 * p.size * (0.8 + p.rand() * 0.4), p.c1, p.c2, p.rand() * TAU); } },
  { id: "floral-mini-daisy", name: "Mini Daisy", note: "Little white daisies with sunny centres.", tags: ["trending", "minimal"], tones: ["white", "pink"], occasions: ["everyday", "vacation"], look: { base: "#F2C9C6", c1: "#FFFFFF", c2: "#F2C14E", size: 1, density: 0.55 }, controls: ["c1", "c2", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(2, 8), { min: 0.44 * p.size })) M.daisy(p, x, y, 0.4 * p.size * (0.75 + p.rand() * 0.5), p.c1, p.c2, p.rand() * TAU); } },
  { id: "floral-rose-garden", name: "Rose Garden", note: "Painted blooms with leaves and gold hearts.", tones: ["pink", "white"], occasions: ["everyday", "date", "bridal"], look: { base: "#F3EBE6", c1: "#C2566A", c2: "#C2566A" }, controls: ["c1"], tier: "standard", shader: 3 },
  { id: "floral-lavender", name: "Lavender Flowers", note: "Sprigs of lavender rising from the cuticle.", tones: ["purple"], occasions: ["everyday", "vacation"], look: { base: "#F1ECF4", c1: "#9C7CC9", c2: "#6F8A5C", density: 0.55 }, controls: ["c1", "c2", "density"],
    draw: (p) => { const n = p.count(2, 4); for (let i = 0; i < n; i++) { const x = -0.55 + (1.1 * (i + 0.5)) / n + (p.rand() - 0.5) * 0.15, top = Math.min(p.L - 0.35, p.L * (0.55 + p.rand() * 0.25)), lean = (p.rand() - 0.5) * 0.2;
      p.fill(P.curve([[x - lean, 0.2], [x, top * 0.5], [x + lean, top]]), { c: p.c2, w: 0.022 }); p.fill(P.leaf(x - lean * 0.6, top * 0.28, 0.32, 0.06, Math.PI / 2 + 0.5 * (i % 2 ? 1 : -1)), { c: p.c2 });
      for (let k = 0; k < 9; k++) { const t = 0.45 + (k / 9) * 0.55, bx = x + lean * (t * 2 - 1), by = top * t; for (const sd of [-1, 1]) p.fill(P.ellipse(bx + sd * 0.04, by, 0.04, 0.06, sd * 0.4), { c: k % 2 ? p.c1 : lighten(p.c1, 0.25), h: 0.15 }); } } } },
  { id: "floral-white-jasmine", name: "White Jasmine", note: "Star-petalled jasmine and buds on vines.", tones: ["white", "green"], occasions: ["bridal", "festive", "everyday"], look: { base: "#E9D2C6", c1: "#FFFFFF", c2: "#FFFFFF", size: 1, density: 0.5 }, controls: ["c1", "size", "density"],
    draw: (p) => { M.sprig(p, [[-0.9, p.L * 0.12], [-0.2, p.L * 0.35], [0.4, p.L * 0.55], [0.7, p.L * 0.8]], LEAF, 0.2, 0.018); for (const [x, y] of p.scatter(p.count(2, 6), { min: 0.42 * p.size })) M.jasmine(p, x, y, 0.42 * p.size, p.c1, p.rand() * TAU);
      for (const [x, y] of p.scatter(p.count(1, 4), { min: 0.3 })) p.fill(P.drop(x, y, 0.05, p.rand() * TAU), { c: p.c1, h: 0.2 }); } },
  { id: "floral-sunflower", name: "Sunflower", note: "One big sunflower with a seeded heart.", tones: ["orange", "gold"], occasions: ["vacation", "everyday"], look: { base: "#F6EEDC", c1: "#F2B53A", c2: "#F2B53A", size: 1.1, place: "center" }, controls: ["c1", "size", "place", "rotate"],
    draw: (p) => p.motif(() => M.sunflower(p, 0, 0, 0.92, p.c1)) },
  { id: "floral-tulip", name: "Tulip Art", note: "Two painted tulips on slim stems.", tones: ["red", "pink", "green"], occasions: ["everyday", "office"], look: { base: "#F7EFEA", c1: "#E0566B", c2: "#5E8A4E", size: 1 }, controls: ["c1", "c2", "size", "place"],
    draw: (p) => p.motif(() => { M.tulip(p, -0.22, 0.15, 0.62, p.c1, p.c2, 0.18); M.tulip(p, 0.26, -0.1, 0.52, lighten(p.c1, 0.2), p.c2, -0.2); }) },
  { id: "floral-tropical", name: "Tropical Flowers", note: "Hibiscus on a split palm leaf.", tags: ["trending"], tones: ["red", "green", "multi"], occasions: ["vacation"], look: { base: "#F8EFE6", c1: "#E2445C", c2: "#2F7A4E", size: 1, rotate: 0 }, controls: ["c1", "c2", "size", "rotate"],
    draw: (p) => p.motif(() => { M.monstera(p, -0.25, -0.75, 0.95, p.c2, p.base, -0.35); M.hibiscus(p, 0.18, 0.25, 0.72, p.c1, 0.4); }) },
  { id: "floral-botanical", name: "Botanical Leaves", note: "Line-drawn leaves climbing the nail.", tags: ["minimal"], tones: ["green", "nude"], occasions: ["office", "everyday"], look: { base: "#EFE3D8", c1: "#4E6B45", c2: "#4E6B45", size: 1 }, controls: ["c1", "size", "rotate"],
    draw: (p) => p.motif(() => M.sprig(p, [[0, -1.1], [0.12, -0.6], [-0.05, -0.1], [0.1, 0.4], [0, 0.9]], p.c1, 0.36, 0.034, false)) },
  { id: "floral-3d-flowers", name: "3D Flowers", note: "Raised gel petals with pearl centres.", tier: "premium", tags: ["trending"], tones: ["pink", "white"], occasions: ["date", "party", "bridal"], look: { base: "#E9A9B6", c1: "#FFFFFF", c2: "#FFFFFF", decoSize: 1 }, controls: ["c1", "decoSize"], decor: "flowers3d",
    draw: (p) => { for (const [x, y] of p.scatter(5, { min: 0.3 })) p.fill(P.circle(x, y, 0.035), { c: p.c1, h: 0.4 }); } },
]);

const BRIDAL = cat("bridal", "detailed", [
  { id: "bridal-golden-lace", name: "Golden Lace", note: "Gold lace scallops with a fine net.", tones: ["gold", "white"], occasions: ["bridal", "festive"], look: { base: "#F4E4D8", c1: "#D9B26A", c2: "#D9B26A", metal: 0.9 }, controls: ["c1", "metal", "size"],
    draw: (p) => M.laceEdge(p, tipDepth(p, 0.5), p.c1, 1) },
  { id: "bridal-pearls", name: "Bridal Pearls", note: "A crescent of real pearls on milk.", tier: "premium", tones: ["white", "gold"], occasions: ["bridal"], look: { base: "#F3E9E2", c1: "#D9B26A", c2: "#D9B26A", decoSize: 1, metal: 1 }, controls: ["metal", "decoSize"], decor: "bridalPearls",
    draw: (p) => { p.fill(P.curve(p.frame.cut.map(([x, y]): Pt => [x * 0.92, y + 0.36])), { c: GOLD, w: 0.02, m: 1 }); } },
  { id: "bridal-kundan", name: "Kundan Art", note: "Set stones framed in gold filigree.", tier: "premium", tones: ["gold", "red", "green"], occasions: ["bridal", "festive"], look: { base: "#7A0E1E", c1: "#D9B26A", c2: "#D9B26A", decoSize: 1, metal: 1 }, controls: ["metal", "decoSize"], decor: "kundan",
    draw: (p) => { const y = p.L * 0.5; for (let k = 0; k < 2; k++) p.fill(P.circle(0, y, 0.34 + k * 0.1), { c: GOLD, m: 1, w: 0.025, h: 0.25 }); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; p.fill(P.leaf(Math.cos(a) * 0.44, y + Math.sin(a) * 0.44, 0.16, 0.05, a), { c: GOLD, m: 1, h: 0.25 }); } } },
  { id: "bridal-mehndi", name: "Mehndi Inspired", note: "Henna-brown mandala, vines and dots.", tones: ["nude", "orange"], occasions: ["bridal", "festive"], look: { base: "#EFD9C8", c1: "#7A3A1E", c2: "#7A3A1E", size: 1 }, controls: ["c1", "size"],
    draw: (p) => { const y = p.L * 0.42; M.mandala(p, 0, y, 0.75 * p.size, p.c1, 0, 0, 3); M.sprig(p, [[0, y + 0.5 * p.size], [-0.15, p.L * 0.78], [0.1, p.L - 0.2]], p.c1, 0.16, 0.015, false);
      for (let i = -3; i <= 3; i++) p.fill(P.circle(i * 0.2, Math.min(p.L - 0.2, y - 0.62 * p.size), 0.028), { c: p.c1 }); } },
  { id: "bridal-royal-red", name: "Royal Red", note: "Red lacquer with a gold moon and bead line.", tones: ["red", "gold"], occasions: ["bridal", "festive", "party"], look: { base: "#9C0F22", c1: "#D9B26A", c2: "#D9B26A", metal: 1 }, controls: ["c1", "metal"],
    draw: (p) => { p.fill(p.cuticleBand(0.34), { c: p.c1, m: 1 }); const pts = p.frame.cut.map(([x, y]): Pt => [x * 0.92, y + 0.48]); for (let i = 1; i < pts.length - 1; i += 2) p.fill(P.circle(pts[i][0], pts[i][1], 0.035), { c: p.c1, m: 1, h: 0.4 }); M.blossom(p, 0, p.L * 0.66, 0.26, p.c1, p.c1); } },
  { id: "bridal-champagne-gold", name: "Champagne Gold", note: "Champagne sheer scattered with gold leaf.", tones: ["gold", "nude"], occasions: ["bridal", "party"], look: { base: "#EDD8C2", c1: "#E2BE7E", c2: "#E2BE7E", glitter: 0.6, metal: 1, density: 0.6 }, controls: ["c1", "glitter", "metal", "density"],
    draw: (p) => { flakes(p, p.count(10, 34), [p.c1, lighten(p.c1, 0.25), darken(p.c1, 0.12)], 0.06, { shape: "leaf" }); p.glitterFade(p.L * 0.55, p.L, 0, 0.9); } },
  { id: "bridal-diamond-bride", name: "Diamond Bride", note: "A line of crystals over diamond dust.", tier: "premium", tones: ["white", "silver"], occasions: ["bridal"], look: { base: "#F4ECEA", c1: "#FFFFFF", c2: "#FFFFFF", glitter: 0.8, decoSize: 1 }, controls: ["glitter", "decoSize"], decor: "diamondLine",
    draw: (p) => { p.fill(p.cuticleBand(0.6), { c: "#FFFFFF", a: 0.35, g: 1 }); p.glitterFade(0.2, p.L * 0.6, 1, 0, p.cuticleBand(0.9)); } },
  { id: "bridal-ivory-lace", name: "Ivory Lace", note: "Woven lace florals over a soft net.", tones: ["white"], occasions: ["bridal"], look: { base: "#F1D3C4", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["c1"], tier: "standard", shader: 6 },
  { id: "bridal-rose-gold", name: "Rose Gold Bridal", note: "Rose-gold tips and swirling filigree.", tones: ["pink", "gold"], occasions: ["bridal", "date"], look: { base: "#F3DAD3", c1: "#D49A88", c2: "#D49A88", metal: 1, size: 1 }, controls: ["c1", "metal", "size"],
    draw: (p) => { const d = tipDepth(p, 0.26); p.fill(p.tipBand(d, 0.2), { c: p.c1, m: 1 }); for (const sd of [-1, 1]) p.fill(P.spiral(sd * 0.28, p.L - d - 0.32 * p.size, 0.2 * p.size, 1.6, sd > 0 ? 0 : Math.PI), { c: p.c1, w: 0.02, m: 1, h: 0.2 }); } },
  { id: "bridal-traditional", name: "Traditional Indian Bridal", note: "Paisley, beading and a gold border.", tones: ["red", "gold"], occasions: ["bridal", "festive"], look: { base: "#F1DDCF", c1: "#C9A063", c2: "#A3172A", metal: 1 }, controls: ["c1", "c2", "metal"],
    draw: (p) => { p.fill(p.tipBand(tipDepth(p, 0.22)), { c: p.c2 }); p.fill(P.curve(p.tipLine(tipDepth(p, 0.22))), { c: p.c1, w: 0.03, m: 1 }); M.paisley(p, 0, p.L * 0.45, 0.85, p.c1, 1, -0.3, p.c2);
      for (const [x, y] of p.tipLine(tipDepth(p, 0.22) + 0.08).filter((_, i) => i % 2)) if (Math.abs(x) < 1) p.fill(P.circle(x, y, 0.03), { c: p.c1, m: 1, h: 0.4 }); } },
]);

const CHROME = cat("chrome", "detailed", [
  { id: "chrome-liquid-silver", name: "Liquid Silver", note: "Poured mirror chrome with soft ripples.", tags: ["trending"], tones: ["silver"], occasions: ["party", "date"], look: { base: "#9C9FA6", c1: "#D7DADF", c2: "#D7DADF", metal: 1 }, controls: ["c1", "metal"],
    draw: (p) => chrome(p, p.c1, { ripple: 0.7 }) },
  { id: "chrome-rose-gold", name: "Rose Gold Chrome", note: "Warm rose-gold mirror.", tones: ["pink", "gold"], occasions: ["party", "bridal", "date"], look: { base: "#C98D7E", c1: "#E2A896", c2: "#E2A896", metal: 1 }, controls: ["c1", "metal"],
    draw: (p) => chrome(p, p.c1) },
  { id: "chrome-mirror-gold", name: "Mirror Gold", note: "Polished 24k mirror.", tones: ["gold"], occasions: ["festive", "party"], look: { base: "#B58B4A", c1: "#E4C27C", c2: "#E4C27C", metal: 1 }, controls: ["c1", "metal"],
    draw: (p) => chrome(p, p.c1) },
  { id: "chrome-metallic-waves", name: "Metallic Waves", note: "Raised chrome waves across colour.", tags: ["trending"], tones: ["silver", "black"], occasions: ["party"], look: { base: "#16131A", c1: "#D7DADF", c2: "#D7DADF", metal: 1, size: 1 }, controls: ["c1", "metal", "size", "rotate"],
    draw: (p) => { p.at(0, p.mid, p.rot, 1, () => { for (let i = -3; i <= 3; i++) p.fill(P.wave(i * 0.45 * p.size, 0.12 * p.size, 4.2 / p.size, i * 0.9, -2, 2), { c: p.c1, w: 0.07 * p.size, m: 1, h: 0.9 }); }); } },
  { id: "chrome-hearts", name: "Chrome Hearts", note: "Puffed chrome hearts on gloss.", tags: ["trending"], tones: ["silver", "pink"], occasions: ["date", "party"], look: { base: "#F1C9CF", c1: "#D7DADF", c2: "#D7DADF", metal: 1, density: 0.45, size: 1 }, controls: ["c1", "metal", "density", "size"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 5), { min: 0.5 * p.size })) { const s = 0.3 * p.size * (0.8 + p.rand() * 0.4), h = P.heart(x, y, s, (p.rand() - 0.5) * 0.8); p.fill(h, { c: p.rg(x - s * 0.3, y + s * 0.3, 0, s * 1.3, [[0, lighten(p.c1, 0.5)], [1, darken(p.c1, 0.25)]]), m: 1 }); p.dome(h, x, y + s * 0.1, s * 1.1, 1); } } },
  { id: "chrome-sculpted", name: "Sculpted Chrome", note: "Molten chrome lines in 3D relief.", tier: "premium", tags: ["trending"], tones: ["silver", "nude"], occasions: ["party"], look: { base: "#E9D3CC", c1: "#D7DADF", c2: "#D7DADF", metal: 1, size: 1 }, controls: ["c1", "metal", "size"],
    draw: (p) => { for (let i = 0; i < 3; i++) { const pts: Pt[] = []; let x = (p.rand() - 0.5) * 1.2; for (let y = 0.2; y < p.L - 0.1; y += 0.25) { x += (p.rand() - 0.5) * 0.5; x = Math.max(-0.8, Math.min(0.8, x)); pts.push([x, y]); } const path = P.curve(pts); p.fill(path, { c: p.c1, w: (0.06 + 0.05 * p.rand()) * p.size, m: 1, h: 1 }); }
      for (const [x, y] of p.scatter(3, { min: 0.4 })) { const b = P.circle(x, y, 0.07 * p.size); p.fill(b, { c: p.c1, m: 1 }); p.dome(b, x, y, 0.07 * p.size, 1); } } },
  { id: "chrome-holographic", name: "Holographic Chrome", note: "Prismatic chrome that shifts as the hand moves.", tags: ["trending"], tones: ["silver", "multi"], occasions: ["party", "vacation"], look: { base: "#B9BCC4", c1: "#E8EAEE", c2: "#E8EAEE", metal: 1 }, controls: ["metal"], fx: 1,
    draw: (p) => chrome(p, "#E8EAEE") },
  { id: "chrome-pearl", name: "Pearl Chrome", note: "Glazed pearl over a milky base.", tags: ["trending"], tones: ["white", "pink"], occasions: ["bridal", "everyday", "office"], look: { base: "#F4E8E4", c1: "#FFF6F4", c2: "#FFF6F4", metal: 0.45 }, controls: ["c1", "metal"], fx: 2,
    draw: (p) => p.fill(p.full(), { c: p.lg(-1, 0, 1, p.L, [[0, p.c1], [0.5, lighten(p.c1, 0.4)], [1, p.c1]]), a: 0.65, m: 1 }) },
  { id: "chrome-iridescent", name: "Iridescent Chrome", note: "Oil-slick chrome, violet to green.", tones: ["purple", "multi"], occasions: ["party"], look: { base: "#2B2234", c1: "#B7A2D6", c2: "#B7A2D6", metal: 1 }, controls: ["c1", "metal"], fx: 2,
    draw: (p) => chrome(p, p.c1) },
  { id: "chrome-flames", name: "Chrome Flames", note: "Raised chrome flames licking up from the tip.", tags: ["trending"], tones: ["silver", "black"], occasions: ["party"], look: { base: "#121014", c1: "#D7DADF", c2: "#D7DADF", metal: 1, size: 1 }, controls: ["c1", "metal", "size"],
    draw: (p) => { for (let i = 0; i < 5; i++) { const x = -0.85 + i * 0.42 + (p.rand() - 0.5) * 0.1, top = p.L - (0.5 + p.rand() * 0.9) * p.size * (i % 2 ? 0.8 : 1.15), d = 0.17 * p.size; const fl = P.curve([[x - d, p.L + 0.3], [x - d * 0.6, top + 0.5], [x + d * 0.6, top + 0.2], [x - d * 0.2, top], [x + d * 0.5, top + 0.55], [x + d * 1.1, p.L + 0.3]], true); p.fill(fl, { c: p.lg(0, top, 0, p.L, [[0, lighten(p.c1, 0.4)], [1, darken(p.c1, 0.1)]]), m: 1, h: 0.8 }); } } },
]);

const MINIMAL = cat("minimal", "standard", [
  { id: "minimal-single-dot", name: "Single Dot", note: "One perfect dot, wherever you want it.", tones: ["gold", "nude"], occasions: ["office", "everyday"], look: { base: "#EDD3CB", c1: "#C9A063", c2: "#C9A063", size: 1, place: "base" }, controls: ["c1", "size", "place"],
    draw: (p) => p.motif(() => { const b = P.circle(0, 0, 0.16); p.fill(b, { c: p.c1, m: rgb(p.c1)[0] > 180 && rgb(p.c1)[2] < 140 ? 1 : 0, h: 0.5 }); p.dome(b, 0, 0, 0.16, 0.6); }) },
  { id: "minimal-fine-lines", name: "Fine Lines", note: "A vertical line and two dots.", tones: ["silver", "gold"], occasions: ["office", "everyday"], look: { base: "#EBC3C1", c1: "#E4E6EA", c2: "#E4E6EA" }, controls: ["c1"], shader: 7 },
  { id: "minimal-tiny-hearts", name: "Tiny Hearts", note: "A few little hearts, placed by hand.", tags: ["trending"], tones: ["red", "pink"], occasions: ["date", "everyday"], look: { base: "#F4E4E1", c1: "#C3122A", c2: "#C3122A", size: 1, density: 0.3 }, controls: ["c1", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 5), { min: 0.34 * p.size, y0: p.L * 0.25 })) p.fill(P.heart(x, y, 0.14 * p.size, (p.rand() - 0.5) * 0.7), { c: p.c1 }); } },
  { id: "minimal-abstract-lines", name: "Abstract Lines", note: "Two loose brush lines that cross.", tones: ["black", "nude"], occasions: ["office"], look: { base: "#E9D6CC", c1: "#1B1518", c2: "#1B1518" }, controls: ["c1", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { p.fill(P.curve([[-1, -0.9], [-0.2, -0.3], [0.1, 0.4], [0.9, 1.1]]), { c: p.c1, w: 0.045 }); p.fill(P.curve([[1, -0.6], [0.3, -0.2], [-0.4, 0.5], [-0.9, 0.7]]), { c: p.c1, w: 0.028 }); }) },
  { id: "minimal-stars", name: "Minimal Stars", note: "Four-point sparkles in silver.", tones: ["silver", "black"], occasions: ["party", "everyday"], look: { base: "#1E1A22", c1: "#E4E6EA", c2: "#E4E6EA", density: 0.4, size: 1 }, controls: ["c1", "density", "size"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(2, 7), { min: 0.3 * p.size })) { const r = 0.12 * p.size * (0.6 + p.rand() * 0.6); p.fill(P.star(x, y, r, 4, 0.22, 0), { c: p.c1, m: 1 }); } } },
  { id: "minimal-half-moon", name: "Half Moon", note: "A painted lunula at the cuticle.", tones: ["white", "nude"], occasions: ["office", "everyday"], look: { base: "#7A3B46", c1: "#F3EBE6", c2: "#F3EBE6", size: 1 }, controls: ["c1", "size"],
    draw: (p) => { p.fill(p.cuticleBand(0.22 + 0.26 * p.size), { c: p.c1 }); p.fill(P.curve(p.frame.cut.map(([x, y]): Pt => [x * 1.02, y + (0.22 + 0.26 * p.size) * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - x * x))) + 0.06])), { c: GOLD, w: 0.016, m: 1 }); } },
  { id: "minimal-negative-space", name: "Negative Space", note: "Bare nail showing through crisp cut-outs.", tags: ["trending"], tones: ["black", "nude"], occasions: ["office", "party"], look: { base: "#121014", c1: "#121014", c2: "#121014", size: 1 }, controls: ["size", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { p.fill(P.rect(-2, -0.12 * p.size, 4, 0.24 * p.size), { bare: true }); p.fill(P.circle(0.35, 0.55 * p.size, 0.16 * p.size), { bare: true }); p.fill(P.rect(-2, -2.6, 1.6, 2.2), { bare: true }); }) },
  { id: "minimal-geometric", name: "Geometric Lines", note: "Fine triangles in gold.", tones: ["gold", "white"], occasions: ["office"], look: { base: "#F5F2EE", c1: "#C9A063", c2: "#C9A063" }, controls: ["c1", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { const st = { c: p.c1, w: 0.032, m: 1 }; p.fill(P.poly([[-0.7, -0.7], [0.4, 0.9], [0.8, -0.3]]), st); p.fill(P.line([-1.5, 0.2], [1.5, -0.4]), st); p.fill(P.poly([[-0.5, 0.4], [0, 1.2], [0.4, 0.5]], false), st); }) },
  { id: "minimal-micro-flowers", name: "Micro Flowers", note: "Five-dot flowers, small as a freckle.", tones: ["white", "pink"], occasions: ["everyday", "office"], look: { base: "#C99AA2", c1: "#FFFFFF", c2: "#F2C14E", density: 0.35 }, controls: ["c1", "c2", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 5), { min: 0.3 })) { for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; p.fill(P.circle(x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, 0.06), { c: p.c1 }); } p.fill(P.circle(x, y, 0.045), { c: p.c2 }); } } },
  { id: "minimal-gold-outline", name: "Gold Outline", note: "A fine gold line tracing the nail.", tones: ["gold", "nude"], occasions: ["office", "bridal"], look: { base: "#F1D9CF", c1: "#D9B26A", c2: "#D9B26A", metal: 1 }, controls: ["c1", "metal"],
    draw: (p) => { const inset = 0.11, tip = p.tipLine(inset).slice(1, -1), y0 = tip[0][1], cut = p.frame.cut.map(([x, y]): Pt => [x * 0.86, y + inset + 0.05]); const side = (sd: number) => Array.from({ length: 10 }, (_, i): Pt => { const y = cut[sd < 0 ? 0 : cut.length - 1][1] + ((y0 - cut[0][1]) * i) / 9; return [sd * (p.hw(y) - inset), y]; });
      p.fill(P.poly([...cut, ...side(1), ...[...tip].reverse(), ...side(-1).reverse()]), { c: p.c1, w: 0.034, m: 1 }); } },
]);

const TRENDING = cat("trending", "detailed", [
  { id: "trend-korean-jelly", name: "Korean Jelly", note: "Sheer jelly tint with glassy gel drops.", tags: ["trending"], tones: ["pink"], occasions: ["everyday", "date"], look: { base: "#F07C95", c1: "#F07C95", c2: "#F07C95", density: 0.5 }, controls: ["c1", "density"], fx: 4,
    draw: (p) => { p.fill(p.full(), { c: p.c1, a: 0.35 }); for (const [x, y] of p.scatter(p.count(2, 7), { min: 0.28 })) { const r = 0.06 + p.rand() * 0.09, b = P.circle(x, y, r); p.fill(b, { c: lighten(p.c1, 0.2), a: 0.6 }); p.dome(b, x, y, r, 1); p.fill(P.ellipse(x - r * 0.35, y + r * 0.35, r * 0.28, r * 0.16, -0.7), { c: WHITE, a: 0.85 }); } } },
  { id: "trend-glass", name: "Glass Nails", note: "Clear glass with prismatic shards.", tags: ["trending"], tones: ["white", "multi"], occasions: ["party", "vacation"], look: { base: "#E9EEF2", c1: "#DDE8F2", c2: "#DDE8F2", density: 0.55 }, controls: ["c1", "density"], fx: 4,
    draw: (p) => { for (const [x, y] of p.scatter(p.count(5, 16), { min: 0.22, edge: 1 })) { const r = 0.1 + p.rand() * 0.14, a = p.rand() * TAU, pts = Array.from({ length: 3 + Math.floor(p.rand() * 2) }, (_, i): Pt => [x + Math.cos(a + i * 2.1 + p.rand()) * r, y + Math.sin(a + i * 2.1 + p.rand()) * r]); p.fill(P.poly(pts), { c: mix(p.c1, hsl(p.rand(), 0.6, 0.85), 0.5), a: 0.55, m: 0.6, h: 0.2 }); } } },
  { id: "trend-aura", name: "Aura Nails", note: "A blurred glow blooming from the centre.", tags: ["trending"], tones: ["pink", "purple"], occasions: ["everyday", "date"], look: { base: "#F6E3EE", c1: "#E0559A", c2: "#E0559A", size: 1, place: "center" }, controls: ["c1", "size", "place"],
    draw: (p) => { const [x, y] = p.anchor(), r = 0.95 * p.size; p.fill(p.full(), { c: p.rg(x, y, 0, r, [[0, alpha(p.c1, 0.95)], [0.4, alpha(p.c1, 0.6)], [1, alpha(p.c1, 0)]]) }); } },
  { id: "trend-cat-eye", name: "Cat Eye", note: "A magnetic band of light that follows the camera.", tags: ["trending"], tones: ["black", "silver", "purple"], occasions: ["party", "date"], look: { base: "#1A1320", c1: "#C8B6E8", c2: "#C8B6E8" }, controls: ["c1"], fx: 3,
    draw: (p) => p.fill(p.full(), { c: darken(p.base, 0.1), a: 0.35 }) },
  { id: "trend-velvet", name: "Velvet Nails", note: "Soft, deep velvet with a wide sparkling sheen.", tags: ["trending"], tones: ["red", "purple"], occasions: ["party", "festive"], look: { base: "#4A0B1C", c1: "#E06A82", c2: "#E06A82" }, controls: ["c1"], fx: 5,
    draw: (p) => p.fill(p.full(), { c: darken(p.base, 0.15), a: 0.3 }) },
  { id: "trend-water-droplets", name: "Water Droplets", note: "Painted dew drops in glossy relief.", tags: ["trending"], tones: ["white", "blue"], occasions: ["vacation", "everyday"], look: { base: "#C9D6E8", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.5, size: 1 }, controls: ["density", "size"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(3, 10), { min: 0.28 * p.size })) { const r = (0.05 + p.rand() * 0.08) * p.size, d = P.drop(x, y, r, p.rand() * 0.6 - 0.3); p.fill(d, { c: p.rg(x + r * 0.3, y - r * 0.4, 0, r * 1.4, [[0, alpha(darken(p.base, 0.3), 0.55)], [1, alpha(WHITE, 0.25)]]) }); p.dome(d, x, y, r * 1.3, 1); p.fill(P.ellipse(x - r * 0.35, y + r * 0.3, r * 0.3, r * 0.15, -0.6), { c: WHITE, a: 0.95 }); } } },
  { id: "trend-coquette-bows", name: "Coquette Bows", note: "Little ribbon bows on soft pink.", tags: ["trending"], tones: ["pink", "white"], occasions: ["date", "everyday"], look: { base: "#F7D9DE", c1: "#FFFFFF", c2: "#FFFFFF", size: 1, density: 0.3 }, controls: ["c1", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 4), { min: 0.55 * p.size, y0: p.L * 0.3 })) M.bow(p, x, y, 0.55 * p.size, p.c1, (p.rand() - 0.5) * 0.5, darken(p.base, 0.25)); } },
  { id: "trend-glazed-donut", name: "Glazed Donut", note: "Milky base with a pearly glazed sheen.", tags: ["trending"], tones: ["white", "nude"], occasions: ["everyday", "bridal", "office"], look: { base: "#F1E4DC", c1: "#FFFFFF", c2: "#FFFFFF", metal: 0.55 }, controls: ["metal"], fx: 2,
    draw: (p) => p.fill(p.full(), { c: p.lg(-1, p.L, 1, 0, [[0, "#FFF8F4"], [0.5, "#F7EDE8"], [1, "#FFFFFF"]]), a: 0.55, m: 1 }) },
  { id: "trend-tortoiseshell", name: "Tortoiseshell", note: "Amber and espresso blotches under gloss.", tones: ["orange", "nude"], occasions: ["office", "everyday"], look: { base: "#C68A3E", c1: "#3A1C0C", c2: "#8A4A12", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c2), B = rgb(p.c1), sc = 1.6 / p.size, s = p.seed * 5.1; field(p, (x, y) => { const n = fbm(x * sc + s, y * sc * 0.9, 11, 4); const a = ss(0.42, 0.52, n), b = ss(0.58, 0.66, n); return a > 0.01 ? [lerp3(A, B, b), Math.min(1, 0.6 * a + 0.4 * b + 0.2)] : null; }); } },
  { id: "trend-soap", name: "Soap Nails", note: "Sheer milky pink, clean and glassy.", tags: ["trending", "minimal"], tones: ["pink", "white"], occasions: ["office", "everyday", "bridal"], look: { base: "#F3D3D6", c1: "#FFFFFF", c2: "#FFFFFF" }, controls: ["c1"], fx: 4,
    draw: (p) => p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c1, 0.1)], [0.55, alpha(p.c1, 0.45)], [1, alpha(p.c1, 0.2)]]) }) },
  { id: "trend-ombre", name: "Baby Boomer Ombre", note: "Colour fading softly into the tip.", tags: ["trending"], tones: ["white", "pink"], occasions: ["everyday", "bridal", "office"], look: { base: "#E9E1F0", c1: "#9B6AD6", c2: "#9B6AD6" }, controls: ["c1"], tier: "standard", shader: 2 },
]);

const MARBLE = cat("marble", "detailed", [
  { id: "marble-white", name: "White Marble", note: "Carrara clouds, grey veins and gold.", tones: ["white", "gold"], occasions: ["office", "everyday", "bridal"], look: { base: "#F3EBE6", c1: "#6E5560", c2: "#6E5560" }, controls: ["c1"], tier: "standard", shader: 4 },
  { id: "marble-black", name: "Black Marble", note: "Nero marble with white and gold veins.", tones: ["black", "gold"], occasions: ["party", "office"], look: { base: "#141216", c1: "#F2F0F2", c2: "#D9B26A", size: 1, metal: 1 }, controls: ["c1", "c2", "size", "metal"],
    draw: (p) => stone(p, { vein: p.c1, cloud: "#6E6A70", gold: p.c2, cloudA: 0.35 }) },
  { id: "marble-emerald", name: "Emerald Marble", note: "Malachite bands in bottle green.", tones: ["green"], occasions: ["festive", "party"], look: { base: "#0F4A2E", c1: "#2F8A5A", c2: "#0A2E1C", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 1.2 / p.size, s = p.seed * 2.3; field(p, (x, y) => { const w = fbm(x * sc * 0.8 + s, y * sc * 0.8, 3, 3) * 2.2, r = Math.hypot(x * sc - 0.9, y * sc * 0.7 - 0.2) + w, t = 0.5 + 0.5 * Math.sin(r * 26), e = ss(0.75, 0.95, t); return [lerp3(A, B, ss(0.2, 0.8, t)), 0.92, 0, 0, e * 0.15]; }); } },
  { id: "marble-pink", name: "Pink Marble", note: "Blush stone with rose and white veins.", tones: ["pink", "white"], occasions: ["everyday", "date"], look: { base: "#F3C8CF", c1: "#FFFFFF", c2: "#FFFFFF", size: 1 }, controls: ["c1", "size"],
    draw: (p) => stone(p, { vein: p.c1, cloud: "#D9849A", cloudA: 0.5 }) },
  { id: "marble-rose-quartz", name: "Rose Quartz", note: "Cloudy pink crystal with faint fractures.", tones: ["pink"], occasions: ["bridal", "everyday"], look: { base: "#F1CDD3", c1: "#FCEFF1", c2: "#FCEFF1", size: 1 }, controls: ["c1", "size"],
    draw: (p) => { const C = rgb(p.c1), D = rgb(darken(p.base, 0.12)), sc = 1.4 / p.size, s = p.seed * 4.4; field(p, (x, y) => { const n = fbm(x * sc + s, y * sc, 21, 4), crack = ss(0.012, 0.003, Math.abs(fbm(x * sc * 1.8 + 3, y * sc * 1.8, 23, 3) - 0.5)) * 0.6; return [lerp3(lerp3(D, C, ss(0.3, 0.75, n)), [255, 255, 255], crack), Math.min(1, 0.25 + 0.55 * n + crack), 0, 0, crack * 0.2]; }); } },
  { id: "marble-jade", name: "Jade Stone", note: "Translucent jade with deeper mottling.", tones: ["green"], occasions: ["festive", "everyday"], look: { base: "#7FB89A", c1: "#BFE3CC", c2: "#2E6A4C", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 1.5 / p.size, s = p.seed * 1.9; field(p, (x, y) => { const n = fbm(x * sc + s, y * sc * 1.2, 31, 4), m = fbm(x * sc * 2.5, y * sc * 2.5 + s, 33, 3); return [lerp3(A, B, ss(0.35, 0.8, n) * 0.8 + ss(0.6, 0.75, m) * 0.2), 0.55 + 0.35 * n]; }); } },
  { id: "marble-ocean", name: "Ocean Marble", note: "Deep blue swirls edged with sea foam.", tones: ["blue", "white"], occasions: ["vacation"], look: { base: "#1B4F7A", c1: "#3E86B8", c2: "#E8F3F8", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c1), F = rgb(p.c2), sc = 1.1 / p.size, s = p.seed * 6.2; field(p, (x, y) => { const wx = fbm(x * sc + s, y * sc, 41, 3), v = fbm(x * sc * 1.2 + wx * 2.5, y * sc + wx * 1.5, 43, 4) * 4, f = v - Math.floor(v), foam = ss(0.06, 0, Math.abs(f - 0.5)) ; return [lerp3(lerp3(A, rgb(darken(p.c1, 0.4)), Math.floor(v) % 2 ? 0.6 : 0), F, foam), 0.85]; }); } },
  { id: "marble-gold", name: "Gold Marble", note: "White stone run through with real gold veins.", tones: ["gold", "white"], occasions: ["bridal", "festive", "party"], look: { base: "#F5F1EC", c1: "#D9B26A", c2: "#D9B26A", metal: 1, size: 1 }, controls: ["c1", "metal", "size"],
    draw: (p) => { stone(p, { vein: "#B9B2B0", cloud: "#D8D2CF", gold: p.c1, cloudA: 0.35, veinA: 0.5 }); const s = p.seed; for (let i = 0; i < 2; i++) { const pts: Pt[] = []; let x = -1 + p.rand() * 0.6; for (let y = p.L * (0.1 + i * 0.3); y < p.L; y += 0.3) { x += 0.15 + (p.rand() - 0.3) * 0.4 + s * 0; pts.push([x, y]); } if (pts.length > 2) p.fill(P.curve(pts), { c: p.c1, w: 0.03, m: 1, h: 0.2 }); } } },
  { id: "marble-galaxy", name: "Galaxy Marble", note: "Nebula clouds, stars and stardust.", tags: ["trending"], tones: ["purple", "blue", "black"], occasions: ["party"], look: { base: "#0E0B1F", c1: "#7C4CC9", c2: "#2E7FD1", glitter: 0.7 }, controls: ["c1", "c2", "glitter"],
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), s = p.seed * 3.3; field(p, (x, y) => { const n = fbm(x * 1.3 + s, y * 1.1, 51, 5), m = fbm(x * 1.8 + 7, y * 1.6 + s, 53, 4), a = ss(0.4, 0.75, n); return [lerp3(lerp3(A, B, ss(0.35, 0.7, m)), [255, 220, 245], ss(0.78, 0.95, n) * 0.6), a * 0.9, 0, 0.6 * a]; });
      for (const [x, y] of p.scatter(18, { min: 0.12, edge: 1 })) p.fill(P.star(x, y, 0.015 + p.rand() * 0.035, 4, 0.3, 0), { c: WHITE }); } },
  { id: "marble-amber", name: "Amber Marble", note: "Resin amber with dark inclusions and gold.", tones: ["orange", "gold"], occasions: ["festive", "office"], look: { base: "#C9762A", c1: "#F2B25A", c2: "#4A2008", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), sc = 1.3 / p.size, s = p.seed * 2.9; field(p, (x, y) => { const n = fbm(x * sc + s, y * sc, 61, 4), d = ss(0.6, 0.7, fbm(x * sc * 2 + 5, y * sc * 2, 63, 3)), g = ss(0.012, 0.003, Math.abs(fbm(x * sc * 1.3, y * sc * 1.3 + s, 65, 3) - 0.5)); return [lerp3(lerp3(A, B, d), rgb(GOLD), g), 0.45 + 0.4 * n + d * 0.3, g, 0, g * 0.3]; }); } },
]);

const GLITTER = cat("glitter", "standard", [
  { id: "glitter-full", name: "Full Glitter", note: "Wall-to-wall sparkle.", tones: ["gold", "silver", "pink"], occasions: ["party", "festive"], look: { base: "#E5B9C2", c1: "#F2D3DA", c2: "#F2D3DA", glitter: 1 }, controls: ["c1", "glitter"],
    draw: (p) => p.fill(p.full(), { c: p.c1, a: 0.55, g: 1 }) },
  { id: "glitter-fade", name: "Glitter Fade", note: "Sparkle melting down from the tip.", tags: ["trending"], tones: ["gold", "nude"], occasions: ["party", "bridal", "everyday"], look: { base: "#F0D4CB", c1: "#E8C27A", c2: "#E8C27A", glitter: 1, size: 1 }, controls: ["c1", "glitter", "size"],
    draw: (p) => { const y0 = p.L * (1 - 0.6 * p.size); p.fill(p.full(), { c: p.lg(0, y0, 0, p.L, [[0, alpha(p.c1, 0)], [1, alpha(p.c1, 0.8)]]) }); p.glitterFade(y0, p.L, 0, 1); } },
  { id: "glitter-tips", name: "Glitter Tips", note: "A glitter-dipped free edge.", tones: ["silver", "gold"], occasions: ["party", "everyday"], look: { base: "#EFD6CF", c1: "#DADDE3", c2: "#DADDE3", glitter: 1, size: 1 }, controls: ["c1", "glitter", "size"],
    draw: (p) => p.fill(p.tipBand(tipDepth(p, 0.34)), { c: p.c1, a: 0.8, g: 1 }) },
  { id: "glitter-diamond-dust", name: "Diamond Dust", note: "Fine iridescent dust over sheer white.", tones: ["white", "silver"], occasions: ["bridal", "party"], look: { base: "#F3EEF0", c1: "#FFFFFF", c2: "#FFFFFF", glitter: 0.75 }, controls: ["glitter"], fx: 2,
    draw: (p) => p.fill(p.full(), { c: WHITE, a: 0.3, g: 0.7, m: 0.3 }) },
  { id: "glitter-gold-flakes", name: "Gold Flakes", note: "Torn gold leaf, set by hand.", tones: ["gold"], occasions: ["festive", "bridal", "party"], look: { base: "#F1E6DD", c1: "#D9B26A", c2: "#D9B26A", density: 0.55, metal: 1, size: 1 }, controls: ["c1", "density", "metal", "size"],
    draw: (p) => flakes(p, p.count(6, 26), [p.c1, lighten(p.c1, 0.2), darken(p.c1, 0.1)], 0.075 * p.size, { shape: "leaf" }) },
  { id: "glitter-silver-confetti", name: "Silver Confetti", note: "Round and hex silver confetti.", tones: ["silver", "multi"], occasions: ["party", "festive"], look: { base: "#E8E2EC", c1: "#DADDE3", c2: "#DADDE3", density: 0.6, size: 1 }, controls: ["c1", "density", "size"],
    draw: (p) => { flakes(p, p.count(8, 30), [p.c1, lighten(p.c1, 0.3)], 0.05 * p.size, { shape: "dot" }); flakes(p, p.count(4, 14), [p.c1], 0.04 * p.size, { shape: "hex" }); } },
  { id: "glitter-holographic", name: "Holographic Glitter", note: "Rainbow-flashing holo glitter.", tags: ["trending"], tones: ["multi", "silver"], occasions: ["party", "vacation"], look: { base: "#C8C9D2", c1: "#EDEEF2", c2: "#EDEEF2", glitter: 1 }, controls: ["glitter"], fx: 1,
    draw: (p) => p.fill(p.full(), { c: "#EDEEF2", a: 0.45, g: 1, m: 0.7 }) },
  { id: "glitter-star", name: "Star Glitter", note: "Star-shaped glitter in fine sparkle.", tones: ["gold", "black"], occasions: ["party", "festive"], look: { base: "#1D1A26", c1: "#E8C27A", c2: "#E8C27A", density: 0.5, size: 1, glitter: 0.5 }, controls: ["c1", "density", "size", "glitter"],
    draw: (p) => { p.fill(p.full(), { g: 0.35 }); flakes(p, p.count(5, 18), [p.c1, lighten(p.c1, 0.3)], 0.06 * p.size, { shape: "star" }); } },
  { id: "glitter-shimmer-lines", name: "Shimmer Lines", note: "Stripes of glitter in fine bands.", tones: ["silver", "pink"], occasions: ["party", "office"], look: { base: "#F1D9DD", c1: "#DADDE3", c2: "#DADDE3", glitter: 1, density: 0.5 }, controls: ["c1", "rotate", "glitter", "density"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { const n = p.count(2, 6); for (let i = 0; i < n; i++) { const x = -1 + (2 * (i + 0.5)) / n; p.fill(P.rect(x - 0.035, -3, 0.07, 6), { c: p.c1, a: 0.85, g: 1, m: 0.6 }); } }) },
  { id: "glitter-sparkle-ombre", name: "Sparkle Ombre", note: "Two-colour ombre, sparkle in the blend.", tones: ["pink", "purple"], occasions: ["party", "date"], look: { base: "#F3D6E0", c1: "#E87FA8", c2: "#9B6AD6", glitter: 0.9 }, controls: ["c1", "c2", "glitter"],
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, p.L * 0.15, 0, p.L, [[0, alpha(p.c1, 0)], [0.45, alpha(p.c1, 0.8)], [1, p.c2]]) }); p.glitterFade(p.L * 0.25, p.L, 0.1, 1); } },
]);

const ABSTRACT = cat("abstract", "detailed", [
  { id: "abstract-swirls", name: "Swirls", note: "Two-tone swirls in loose loops.", tags: ["trending"], tones: ["multi", "pink"], occasions: ["everyday", "party"], look: { base: "#F6EEE8", c1: "#E0559A", c2: "#F2A65A", size: 1 }, controls: ["c1", "c2", "size", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, p.size, () => { for (let i = -2; i <= 2; i++) p.fill(P.curve(Array.from({ length: 12 }, (_, k): Pt => [-1.4 + k * 0.25, i * 0.42 + 0.22 * Math.sin(k * 1.1 + i)])), { c: i % 2 ? p.c1 : p.c2, w: 0.1, h: 0.1 }); }) },
  { id: "abstract-retro-waves", name: "Retro Waves", note: "Two colour waves traced in gold.", tones: ["multi"], occasions: ["everyday", "party"], look: { base: "#C9CCD2", c1: "#EDEFF2", c2: "#EDEFF2" }, controls: ["c1"], tier: "standard", shader: 5 },
  { id: "abstract-fluid", name: "Fluid Art", note: "Poured paint bands, swirled and settled.", tags: ["trending"], tones: ["multi", "blue"], occasions: ["party", "vacation"], look: { base: "#F3EDE6", c1: "#2E5C8A", c2: "#E8A07A", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { const A = rgb(p.c1), B = rgb(p.c2), W = [255, 255, 255], sc = 0.9 / p.size, s = p.seed * 2.1; field(p, (x, y) => { const wx = fbm(x * sc + s, y * sc, 71, 3), wy = fbm(x * sc, y * sc + 4 + s, 72, 3), v = (fbm(x * sc + wx * 3, y * sc + wy * 3, 73, 4) * 3.2) % 1; const c = v < 0.33 ? A : v < 0.55 ? W : v < 0.85 ? B : rgb(p.base); return [c, v > 0.85 ? 0 : 0.95]; }); } },
  { id: "abstract-blocks", name: "Geometric Blocks", note: "Colour blocks divided by fine lines.", tones: ["multi", "red"], occasions: ["office", "everyday"], look: { base: "#F5F2EE", c1: "#C3122A", c2: "#1E3F9A" }, controls: ["c1", "c2", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { p.fill(P.rect(-2, 0.25, 1.8, 2), { c: p.c1 }); p.fill(P.rect(0.35, -2, 2, 1.6), { c: p.c2 }); p.fill(P.rect(-0.2, -0.95, 0.55, 0.55), { c: "#F2C14E" }); for (const l of [P.line([-2, 0.25], [2, 0.25]), P.line([0.35, -3], [0.35, 3]), P.line([-0.2, -3], [-0.2, 0.25]), P.line([-2, -0.4], [0.35, -0.4])]) p.fill(l, { c: INK, w: 0.035 }); }) },
  { id: "abstract-checkerboard", name: "Checkerboard", note: "Checks that bend with the nail.", tags: ["trending"], tones: ["black", "white"], occasions: ["everyday", "party"], look: { base: "#F5F2EE", c1: "#151216", c2: "#151216", size: 1 }, controls: ["c1", "size", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { const s = 0.3 * p.size, n = Math.ceil(4 / s); for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) if ((i + j) % 2 === 0) p.fill(P.rect(i * s, j * s, s, s), { c: p.c1 }); }) },
  { id: "abstract-curved-lines", name: "Curved Lines", note: "Nested arcs sweeping from the corner.", tones: ["orange", "pink"], occasions: ["office", "everyday"], look: { base: "#F6E8DD", c1: "#D8643C", c2: "#E8A6A0", size: 1 }, controls: ["c1", "c2", "size"],
    draw: (p) => { for (let i = 0; i < 6; i++) p.fill(P.arc(-1, 0, (0.45 + i * 0.28) * p.size, -Math.PI / 2, Math.PI / 2), { c: i % 2 ? p.c2 : p.c1, w: 0.12 * p.size, cap: "butt" }); } },
  { id: "abstract-color-splash", name: "Color Splash", note: "Flicked paint splatters and drips.", tones: ["multi"], occasions: ["party", "vacation"], look: { base: "#F7F5F2", c1: "#E0559A", c2: "#2E9CC9", density: 0.6 }, controls: ["c1", "c2", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(3, 9), { min: 0.3, edge: 1 })) { const c = p.rand() > 0.5 ? p.c1 : p.c2, r = 0.08 + p.rand() * 0.14; p.fill(P.curve(Array.from({ length: 9 }, (_, i): Pt => { const a = (i * TAU) / 9, rr = r * (0.7 + p.rand() * 0.6); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }), true), { c }); for (let k = 0; k < 4; k++) { const a = p.rand() * TAU, d = r * (1.3 + p.rand()); p.fill(P.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.015 + p.rand() * 0.03), { c }); } } } },
  { id: "abstract-optical", name: "Optical Illusion", note: "Op-art stripes that warp in the middle.", tones: ["black", "white"], occasions: ["party"], look: { base: "#F5F2EE", c1: "#151216", c2: "#151216", size: 1 }, controls: ["c1", "size", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { for (let i = -14; i <= 14; i++) { const pts: Pt[] = []; for (let k = 0; k <= 30; k++) { const y = -3 + k * 0.2, b = Math.exp(-y * y * 1.2) * 0.35; pts.push([i * 0.16 * p.size + b * Math.sign(i) * (1 - Math.abs(i) / 14), y]); } if (i % 2 === 0) p.fill(P.curve(pts), { c: p.c1, w: 0.075 * p.size, cap: "butt" }); } }) },
  { id: "abstract-faces", name: "Abstract Faces", note: "One-line portrait, drawn without lifting.", tags: ["trending"], tones: ["black", "nude"], occasions: ["office", "date"], look: { base: "#EFD9CC", c1: "#1A1418", c2: "#1A1418", size: 1 }, controls: ["c1", "size", "place"],
    draw: (p) => p.motif(() => { p.fill(P.curve([[0.1, 0.8], [-0.2, 0.62], [-0.32, 0.3], [-0.2, 0.18], [-0.34, 0.04], [-0.22, -0.02], [-0.28, -0.14], [-0.14, -0.26], [-0.2, -0.42], [0.05, -0.55], [0.3, -0.5], [0.4, -0.2], [0.36, 0.2], [0.18, 0.5], [0.32, 0.72]]), { c: p.c1, w: 0.036 }); p.fill(P.curve([[-0.12, 0.18], [-0.02, 0.22], [0.06, 0.18]]), { c: p.c1, w: 0.02 }); p.fill(P.curve([[-0.1, -0.2], [0, -0.17], [0.06, -0.2]]), { c: "#B0283A", w: 0.03 }); }, 0.9) },
  { id: "abstract-modern-art", name: "Modern Art", note: "Cut-paper blobs with a gold dot.", tones: ["multi", "orange"], occasions: ["everyday", "office"], look: { base: "#F3EDE4", c1: "#D8643C", c2: "#3E6A5C" }, controls: ["c1", "c2", "rotate"],
    draw: (p) => p.at(0, p.mid, p.rot, 1, () => { p.fill(P.curve([[-1.1, -0.2], [-0.5, -0.6], [-0.1, -0.1], [-0.4, 0.5], [-1.1, 0.6]], true), { c: p.c1 }); p.fill(P.curve([[1.2, 0.3], [0.4, 0.4], [0.2, 1.1], [0.8, 1.4], [1.2, 1.2]], true), { c: p.c2 }); p.fill(P.circle(0.35, -0.6, 0.12), { c: GOLD, m: 1, h: 0.3 }); p.fill(P.curve([[-0.3, 1.0], [0.0, 0.7], [-0.1, 0.4]]), { c: INK, w: 0.02 }); }) },
]);

const CUTE = cat("cute", "detailed", [
  { id: "cute-butterflies", name: "Butterflies", note: "Painted butterflies with spotted wings.", tags: ["trending"], tones: ["blue", "purple"], occasions: ["everyday", "vacation"], look: { base: "#F3EEF4", c1: "#7EB6E0", c2: "#FFFFFF", size: 1 }, controls: ["c1", "c2", "size", "place", "rotate"],
    draw: (p) => p.motif(() => M.butterfly(p, 0, 0, 0.85, p.c1, p.c2, 0.15)) },
  { id: "cute-cherries", name: "Cherries", note: "A glossy cherry pair with a leaf.", tags: ["trending"], tones: ["red"], occasions: ["date", "vacation"], look: { base: "#F6EDE8", c1: "#C3122A", c2: "#C3122A", size: 1 }, controls: ["c1", "size", "place"],
    draw: (p) => p.motif(() => M.cherries(p, 0, 0, 0.9, p.c1)) },
  { id: "cute-strawberries", name: "Strawberries", note: "Seeded strawberries with leafy tops.", tones: ["red", "pink"], occasions: ["vacation", "everyday"], look: { base: "#FBE6EA", c1: "#E2384B", c2: "#E2384B", size: 1, density: 0.3 }, controls: ["c1", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 3), { min: 0.65 * p.size })) M.strawberry(p, x, y, 0.72 * p.size, p.c1, (p.rand() - 0.5) * 0.6); } },
  { id: "cute-bows", name: "Cute Bows", note: "One big bow over polka dots.", tones: ["pink", "red"], occasions: ["date", "everyday"], look: { base: "#F9D4DC", c1: "#C3122A", c2: "#FFFFFF", size: 1 }, controls: ["c1", "c2", "size", "place"],
    draw: (p) => { for (let j = 0; j < 12; j++) for (let i = -3; i <= 3; i++) p.fill(P.circle(i * 0.32 + (j % 2) * 0.16, j * 0.28, 0.045), { c: p.c2 }); p.motif(() => M.bow(p, 0, 0, 0.8, p.c1)); } },
  { id: "cute-smiley", name: "Smiley Faces", note: "Sunny smileys, scattered.", tags: ["trending"], tones: ["orange", "multi"], occasions: ["vacation", "everyday"], look: { base: "#F7EFE4", c1: "#F6C843", c2: "#F6C843", size: 1, density: 0.35 }, controls: ["c1", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 4), { min: 0.65 * p.size })) M.smiley(p, x, y, 0.95 * p.size, p.c1, (p.rand() - 0.5) * 0.8); } },
  { id: "cute-clouds", name: "Clouds", note: "Puffy white clouds on sky blue.", tags: ["trending"], tones: ["blue", "white"], occasions: ["everyday", "vacation"], look: { base: "#A9CBEA", c1: "#FFFFFF", c2: "#FFFFFF", size: 1, density: 0.45 }, controls: ["c1", "size", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(2, 5), { min: 0.55 * p.size, edge: 0.95 })) { const s = 0.34 * p.size * (0.8 + p.rand() * 0.5); p.fill(P.cloud(x + 0.02, y - 0.03, s), { c: darken(p.base, 0.1), a: 0.5 }); p.fill(P.cloud(x, y, s), { c: p.c1, h: 0.25 }); } } },
  { id: "cute-teddy", name: "Teddy Bears", note: "A little bear face, ears and all.", tones: ["nude", "orange"], occasions: ["everyday", "date"], look: { base: "#F6E6DA", c1: "#A56B44", c2: "#A56B44", size: 1 }, controls: ["c1", "size", "place"],
    draw: (p) => p.motif(() => M.teddy(p, 0, 0, 0.95, p.c1)) },
  { id: "cute-candy-hearts", name: "Candy Hearts", note: "Pastel candy hearts in sugary relief.", tones: ["pink", "multi"], occasions: ["date"], look: { base: "#FFF2F4", c1: "#F7B6C8", c2: "#F7B6C8", size: 1, density: 0.5 }, controls: ["size", "density"],
    draw: (p) => { const C = ["#F7B6C8", "#B9E3C6", "#F9E39A", "#C9B8F0", "#A9D6F2"]; for (const [x, y] of p.scatter(p.count(2, 5), { min: 0.5 * p.size })) M.candyHeart(p, x, y, 1.0 * p.size, C[Math.floor(p.rand() * C.length)], (p.rand() - 0.5) * 0.7); } },
  { id: "cute-rainbow", name: "Rainbow", note: "A pastel rainbow between two clouds.", tags: ["trending"], tones: ["multi"], occasions: ["vacation", "everyday"], look: { base: "#F7F2EC", c1: "#FFFFFF", c2: "#FFFFFF", size: 1 }, controls: ["size", "place"],
    draw: (p) => p.motif(() => M.rainbow(p, 0, 0, 1)) },
  { id: "cute-fruit", name: "Fruit Art", note: "Citrus, kiwi and watermelon, a different fruit per nail.", tones: ["multi", "green"], occasions: ["vacation"], look: { base: "#FBF4E8", c1: "#F2B53A", c2: "#F2B53A", size: 1 }, controls: ["size", "place"],
    draw: (p) => p.motif(() => { const k = p.seed % 4; if (k === 0) M.citrus(p, 0, 0, 1, "#F2B53A"); else if (k === 1) M.kiwi(p, 0, 0, 1); else if (k === 2) M.watermelon(p, 0, 0.1, 1); else M.citrus(p, 0, 0, 1, "#F07A3A"); }) },
]);

const PREMIUM = cat("premium", "premium", [
  { id: "p3d-crystal-flowers", name: "Crystal Flowers", note: "Flowers built from real crystals around a pearl.", tags: ["trending", "bridal"], tones: ["white", "silver"], occasions: ["bridal", "party"], look: { base: "#F5E6E6", c1: "#FFFFFF", c2: "#FFFFFF", decoSize: 1, place: "center" }, controls: ["decoSize", "place"], decor: "crystalFlowers",
    draw: (p) => p.fill(p.full(), { c: WHITE, a: 0.12, g: 0.25 }) },
  { id: "p3d-pearl-chains", name: "Pearl Chains", note: "Strands of seed pearls draped across.", tags: ["bridal"], tones: ["white", "gold"], occasions: ["bridal", "date"], look: { base: "#EFD6CF", c1: "#D9B26A", c2: "#D9B26A", decoSize: 1 }, controls: ["c1", "decoSize"], decor: "pearlChains",
    draw: (p) => p.fill(P.curve([[-1.2, p.L * 0.62], [0, p.L * 0.42], [1.2, p.L * 0.62]]), { c: p.c1, w: 0.016, m: 1 }) },
  { id: "p3d-diamond-clusters", name: "Diamond Clusters", note: "A cluster of crystals in mixed sizes.", tones: ["silver", "white"], occasions: ["party", "bridal"], look: { base: "#E9D9DC", c1: "#FFFFFF", c2: "#FFFFFF", decoSize: 1, place: "base" }, controls: ["decoSize", "place"], decor: "diamondCluster",
    draw: (p) => p.glitterFade(0, p.L * 0.5, 0.6, 0, p.cuticleBand(p.L * 0.45)) },
  { id: "p3d-sculpted-roses", name: "Sculpted Roses", note: "Gel roses sculpted petal by petal.", tags: ["trending"], tones: ["red", "pink"], occasions: ["date", "bridal"], look: { base: "#F6E2E4", c1: "#C9455E", c2: "#C9455E", decoSize: 1, place: "center" }, controls: ["c1", "decoSize", "place"], decor: "roses",
    draw: (p) => { const [x, y] = p.anchor(); M.sprig(p, [[x - 0.6, y - 0.7], [x - 0.3, y - 0.35], [x, y]], LEAF, 0.2, 0.02); } },
  { id: "p3d-butterflies", name: "3D Butterflies", note: "Butterfly wings lifting off the nail.", tones: ["blue", "purple"], occasions: ["party", "vacation"], look: { base: "#EEF0F6", c1: "#8AB6E8", c2: "#8AB6E8", decoSize: 1, place: "center" }, controls: ["c1", "decoSize", "place"], decor: "butterfly3d",
    draw: (p) => { const [x, y] = p.anchor(); p.fill(P.ellipse(x + 0.05, y - 0.08, 0.5, 0.36), { c: p.rg(x + 0.05, y - 0.08, 0, 0.5, [[0, alpha(INK, 0.18)], [1, alpha(INK, 0)]]) }); } },
  { id: "p3d-metallic-ribbons", name: "Metallic Ribbons", note: "Chrome ribbons twisting over the nail.", tones: ["silver", "gold"], occasions: ["party", "festive"], look: { base: "#1F1A22", c1: "#D7DADF", c2: "#D7DADF", decoSize: 1 }, controls: ["c1", "decoSize"], decor: "ribbons",
    draw: (p) => p.fill(p.full(), { c: darken(p.base, 0.1), a: 0.2 }) },
  { id: "p3d-crystal-hearts", name: "Crystal Hearts", note: "Faceted crystal hearts, tinted.", tags: ["trending"], tones: ["pink", "red"], occasions: ["date"], look: { base: "#F9DDE3", c1: "#F06A8A", c2: "#F06A8A", decoSize: 1, place: "center" }, controls: ["c1", "decoSize", "place"], decor: "crystalHearts",
    draw: (p) => { for (const [x, y] of p.scatter(6, { min: 0.3 })) p.fill(P.heart(x, y, 0.05, 0), { c: p.c1, a: 0.6 }); } },
  { id: "p3d-water-droplets", name: "Water Droplets 3D", note: "Clear glass droplets that catch the light.", tones: ["white", "blue"], occasions: ["vacation", "party"], look: { base: "#6F93BE", c1: "#FFFFFF", c2: "#FFFFFF", decoSize: 1 }, controls: ["decoSize"], decor: "droplets",
    draw: (p) => p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(WHITE, 0.05)], [1, alpha(WHITE, 0.3)]]) }) },
  { id: "p3d-mini-charms", name: "Mini Charms", note: "Gold star, moon and heart charms.", tones: ["gold"], occasions: ["party", "everyday"], look: { base: "#F2E3DA", c1: "#D9B26A", c2: "#D9B26A", decoSize: 1 }, controls: ["decoSize"], decor: "miniCharms",
    draw: (p) => { for (const [x, y] of p.scatter(8, { min: 0.2 })) p.fill(P.star(x, y, 0.02, 4, 0.3), { c: GOLD, m: 1 }); } },
  { id: "p3d-gemstone-crown", name: "Gemstone Crown", note: "A gold crown set with coloured stones.", tones: ["gold", "red"], occasions: ["party", "festive", "bridal"], look: { base: "#4A0B1C", c1: "#D9B26A", c2: "#D9B26A", decoSize: 1, place: "base" }, controls: ["decoSize", "place"], decor: "crown",
    draw: (p) => p.fill(p.full(), { g: 0.25 }) },
]);

const SEASONAL = cat("seasonal", "detailed", [
  { id: "season-diwali-gold", name: "Diwali Gold", note: "A gold diya with rangoli dots and sparkle.", tones: ["gold", "orange"], occasions: ["festive"], look: { base: "#7A1022", c1: "#E0B65E", c2: "#E0B65E", metal: 1, size: 1, glitter: 0.7 }, controls: ["c1", "metal", "size", "place", "glitter"],
    draw: (p) => { p.glitterFade(p.L * 0.6, p.L, 0, 0.8); p.motif(() => { M.diya(p, 0, 0, 0.85, p.c1, 1); for (let i = 0; i < 9; i++) { const a = Math.PI * 1.1 + (i * Math.PI * 0.8) / 8; p.fill(P.circle(Math.cos(a) * 0.48, Math.sin(a) * 0.48 - 0.05, 0.03), { c: p.c1, m: 1, h: 0.3 }); } }); } },
  { id: "season-christmas-snow", name: "Christmas Snow", note: "Snowflakes on festive red.", tones: ["red", "white"], occasions: ["festive", "party"], look: { base: "#A3172A", c1: "#FFFFFF", c2: "#FFFFFF", density: 0.45, size: 1 }, controls: ["c1", "density", "size"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 4), { min: 0.6 * p.size })) M.snowflake(p, x, y, 0.9 * p.size, p.c1, p.rand()); for (const [x, y] of p.scatter(p.count(6, 16), { min: 0.1, edge: 1 })) p.fill(P.circle(x, y, 0.018), { c: p.c1, g: 0.6 }); } },
  { id: "season-valentine", name: "Valentine's Hearts", note: "Hearts in two reds, one outlined.", tones: ["red", "pink"], occasions: ["date"], look: { base: "#F8E1E4", c1: "#C3122A", c2: "#F07A93", density: 0.5 }, controls: ["c1", "c2", "density"],
    draw: (p) => { p.scatter(p.count(2, 6), { min: 0.36 }).forEach(([x, y], i) => { const s = 0.16 + p.rand() * 0.08, h = P.heart(x, y, s, (p.rand() - 0.5) * 0.6); p.fill(h, i % 3 === 2 ? { c: p.c1, w: 0.022 } : { c: i % 2 ? p.c2 : p.c1 }); }); } },
  { id: "season-new-year", name: "New Year Glitter", note: "Fireworks, confetti and a midnight sparkle.", tones: ["gold", "silver", "black"], occasions: ["party", "festive"], look: { base: "#121022", c1: "#E8C27A", c2: "#DADDE3", glitter: 0.8, density: 0.5 }, controls: ["c1", "c2", "glitter", "density"],
    draw: (p) => { for (const [x, y] of p.scatter(p.count(1, 3), { min: 0.7 })) { const c = p.rand() > 0.5 ? p.c1 : p.c2; for (let i = 0; i < 14; i++) { const a = (i * TAU) / 14, r0 = 0.06, r1 = 0.22 + p.rand() * 0.12; p.fill(P.line([x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]), { c, w: 0.018, m: 1 }); p.fill(P.circle(x + Math.cos(a) * (r1 + 0.03), y + Math.sin(a) * (r1 + 0.03), 0.016), { c, m: 1 }); } }
      flakes(p, p.count(6, 20), [p.c1, p.c2], 0.035, { shape: "dot" }); p.glitterFade(0, p.L, 0.2, 0.8); } },
  { id: "season-summer-citrus", name: "Summer Citrus", note: "Lemon and orange slices.", tags: ["trending"], tones: ["orange", "gold"], occasions: ["vacation"], look: { base: "#FFF6E4", c1: "#F2C230", c2: "#F2C230", size: 1, density: 0.4 }, controls: ["c1", "size", "density"],
    draw: (p) => { p.scatter(p.count(1, 3), { min: 0.7 * p.size }).forEach(([x, y], i) => M.citrus(p, x, y, 0.9 * p.size, i % 2 ? "#F07A3A" : p.c1, p.rand())); } },
  { id: "season-winter-frost", name: "Winter Frost", note: "Ice crystals creeping in from the tip.", tones: ["blue", "white", "silver"], occasions: ["festive", "party"], look: { base: "#BFD3E6", c1: "#FFFFFF", c2: "#FFFFFF", glitter: 0.6, size: 1 }, controls: ["c1", "glitter", "size"],
    draw: (p) => { const grow = (x: number, y: number, a: number, len: number, d: number) => { if (d > 3 || len < 0.03) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; p.fill(P.line([x, y], [x2, y2]), { c: p.c1, w: 0.02 * (1 - d * 0.2), h: 0.3, g: 0.5 }); grow(x2, y2, a, len * 0.62, d + 1); grow((x + x2) / 2, (y + y2) / 2, a + 0.9, len * 0.45, d + 1); grow((x + x2) / 2, (y + y2) / 2, a - 0.9, len * 0.45, d + 1); };
      for (let i = 0; i < 4; i++) { const x = -0.75 + i * 0.5, y = p.tipY(x) - 0.02; grow(x, y, -Math.PI / 2 + (p.rand() - 0.5) * 0.8, 0.42 * p.size, 0); } p.fill(p.tipBand(0.25), { c: p.c1, a: 0.35, g: 0.7 }); } },
  { id: "season-autumn-leaves", name: "Autumn Leaves", note: "Falling maple leaves in rust and amber.", tones: ["orange", "red"], occasions: ["everyday", "festive"], look: { base: "#F3E4D2", c1: "#C8501E", c2: "#D99A2B", density: 0.45, size: 1 }, controls: ["c1", "c2", "density", "size"],
    draw: (p) => { p.scatter(p.count(1, 4), { min: 0.6 * p.size }).forEach(([x, y], i) => M.maple(p, x, y, 1.0 * p.size, i % 2 ? p.c2 : p.c1, (p.rand() - 0.5) * 1.4)); } },
  { id: "season-spring-blossom", name: "Spring Blossom", note: "Pastel fade with sprigs of blossom.", tones: ["pink", "green"], occasions: ["everyday", "date"], look: { base: "#F9EEF0", c1: "#F4B6C3", c2: "#9CC59A", density: 0.45 }, controls: ["c1", "c2", "density"],
    draw: (p) => { p.fill(p.full(), { c: p.lg(0, 0, 0, p.L, [[0, alpha(p.c2, 0)], [1, alpha(p.c2, 0.45)]]) }); M.sprig(p, [[-0.9, p.L * 0.2], [-0.3, p.L * 0.45], [0.3, p.L * 0.6]], darken(p.c2, 0.3), 0.18, 0.018); for (const [x, y] of p.scatter(p.count(2, 5), { min: 0.4 })) M.blossom(p, x, y, 0.3, p.c1, darken(p.c1, 0.3), p.rand() * TAU); } },
  { id: "season-halloween", name: "Halloween Art", note: "A spider web, bats and a pumpkin.", tones: ["black", "orange"], occasions: ["party", "festive"], look: { base: "#18141A", c1: "#F07A1E", c2: "#F07A1E", size: 1 }, controls: ["c1", "size", "place"],
    draw: (p) => { M.web(p, 1, p.tipY(1), 1.1, "#EDEDED"); M.bat(p, -0.35, p.L * 0.72, 0.55, "#5A4A66", 0.2); p.motif(() => M.pumpkin(p, 0, 0, 0.9, p.c1)); } },
  { id: "season-festive-mandala", name: "Festive Mandala", note: "A full gold mandala, dot by dot.", tones: ["gold", "red"], occasions: ["festive", "bridal"], look: { base: "#8A1426", c1: "#E0B65E", c2: "#E0B65E", metal: 1, size: 1 }, controls: ["c1", "metal", "size", "place"],
    draw: (p) => p.motif(() => M.mandala(p, 0, 0, 1.05, p.c1, 1, 0, 4)) },
]);

// the seven existing designs that also belong to a curated collection carry it as a tag (and keep their own codes)
for (const d of [...FLORAL, ...BRIDAL, ...CHROME, ...TRENDING, ...MARBLE, ...PREMIUM]) { const c = CURATED_REUSE[d.id]; if (c && !d.tags.includes(c)) { d.tags = [...d.tags, c]; d.collection = c; } }
/**
 * Designs retired from the customer-facing library in the 2026/27 refresh: basic lines and dots, cartoon motifs,
 * dated florals and geometrics, flat glitter and near-duplicates. They stay in ART_DESIGNS so a saved order, a shared
 * link or a gallery look that names one still renders and prices exactly as before; they are only hidden from browsing.
 */
export const RETIRED = new Set([
  "french-reverse", "french-chrome", "french-glitter", "french-side", "french-rainbow", "french-floating",
  "floral-mini-daisy", "floral-rose-garden", "floral-lavender", "floral-white-jasmine", "floral-sunflower", "floral-tulip", "floral-tropical", "floral-botanical",
  "bridal-mehndi", "bridal-royal-red", "bridal-champagne-gold", "bridal-rose-gold",
  "chrome-metallic-waves", "chrome-holographic", "chrome-flames",
  "minimal-single-dot", "minimal-fine-lines", "minimal-tiny-hearts", "minimal-abstract-lines", "minimal-stars", "minimal-half-moon", "minimal-negative-space", "minimal-geometric", "minimal-micro-flowers",
  "trend-soap", "marble-black", "marble-pink", "marble-rose-quartz", "marble-jade", "marble-ocean", "marble-galaxy", "marble-amber",
  "glitter-full", "glitter-fade", "glitter-tips", "glitter-silver-confetti", "glitter-holographic", "glitter-star", "glitter-shimmer-lines", "glitter-sparkle-ombre",
  "abstract-swirls", "abstract-retro-waves", "abstract-fluid", "abstract-blocks", "abstract-checkerboard", "abstract-curved-lines", "abstract-color-splash", "abstract-optical", "abstract-faces", "abstract-modern-art",
  "cute-butterflies", "cute-cherries", "cute-strawberries", "cute-bows", "cute-smiley", "cute-clouds", "cute-teddy", "cute-candy-hearts", "cute-rainbow", "cute-fruit",
  "p3d-gemstone-crown", "season-christmas-snow", "season-valentine", "season-new-year", "season-summer-citrus", "season-winter-frost", "season-autumn-leaves", "season-spring-blossom", "season-halloween", "season-festive-mandala",
  "hr-heart-confetti", "hr-mini-pink-hearts", "hr-red-heart-trail", "hr-valentine-ribbon", "hr-golden-love", "kr-glass-strawberry", "sr-pastel-curves", "sr-ocean-waves", "sr-abstract-pink", "sr-black-minimal-waves", "sr-double-ribbon",
  "pf-mini-tulips", "pf-tropical-bloom", "pf-white-daisy", "pf-lavender-garden", "pf-rose-petals", "bf-rainbow-butterfly",
]);
export const ART_DESIGNS: ArtDesign[] = [...MODERN_DESIGNS, ...FRENCH, ...FLORAL, ...BRIDAL, ...CHROME, ...MINIMAL, ...TRENDING, ...MARBLE, ...GLITTER, ...ABSTRACT, ...CUTE, ...PREMIUM, ...SEASONAL, ...CURATED_DESIGNS];
for (const d of ART_DESIGNS) if (RETIRED.has(d.id)) d.retired = true;
/** what the customer browses: everything that is not retired */
export const ACTIVE_DESIGNS = ART_DESIGNS.filter((d) => !d.retired);
/** the curated collections, each with its ten designs (new and existing) */
export const COLLECTION_IDS = CURATED_CATEGORIES.map((c) => c.id);
export const ART_BY_ID: Record<string, ArtDesign> = Object.fromEntries(ART_DESIGNS.map((d) => [d.id, d]));
export const artOf = (id: string): ArtDesign | null => ART_BY_ID[id] ?? null;
export const isArt = (id: unknown): id is string => typeof id === "string" && (id === "none" || id in ART_BY_ID);
/** the art colour is reported in orders only where the customer can choose it */
export const artUses = (id: string, c: ArtControl) => !!artOf(id)?.controls.includes(c);
/** the library filters: trend and occasion lists that gather designs across collections */
export const LIBRARY_TABS = [
  { id: "all", label: "All" }, { id: "trending", label: "Trending now" }, { id: "new", label: "New arrivals" }, { id: "korean", label: "Korean" }, { id: "japanese", label: "Japanese" },
  { id: "luxury", label: "Luxury" }, { id: "bridal", label: "Bridal" }, { id: "chrome", label: "Chrome" }, { id: "cateye", label: "Cat eye" }, { id: "3d", label: "3D art" },
  { id: "party", label: "Party" }, { id: "everyday", label: "Everyday luxury" }, { id: "recent", label: "Recently selected" }, { id: "fav", label: "Favourites" },
] as const;
export type LibraryTab = (typeof LIBRARY_TABS)[number]["id"];
const has = (d: ArtDesign, ...t: string[]) => t.some((x) => d.tags.includes(x));
export const inTab = (d: ArtDesign, t: string): boolean => {
  switch (t) {
    case "all": return true;
    case "korean": return has(d, "korean") || d.cat === "korean" || d.cat === "glass-jelly";
    case "japanese": return has(d, "japanese") || d.cat === "japanese-3d";
    case "luxury": return has(d, "luxury") || d.tier === "premium" || d.tier === "frenchLuxe" || !!d.decor;
    case "bridal": return d.occasions.includes("bridal") || ["bridal", "bridal-collection", "modern-bridal"].includes(d.cat);
    case "chrome": return has(d, "chrome") || d.cat === "chrome" || d.cat === "liquid-chrome";
    case "cateye": return d.fx === 3 || d.fx === 5;
    case "3d": return has(d, "3d") || !!d.decor || d.cat === "premium" || d.cat === "japanese-3d";
    case "party": return d.occasions.includes("party");
    case "everyday": return has(d, "everyday") || (d.occasions.includes("everyday") && d.occasions.includes("office"));
    default: return d.cat === t || d.collection === t || has(d, t);
  }
};
/** the collections a customer can browse, in library order, each with at least one active design */
export const BROWSE_CATEGORIES = ART_CATEGORIES.filter((c) => ACTIVE_DESIGNS.some((d) => d.cat === c.id || d.collection === c.id));
export const searchArt = (q: string) => { const s = q.trim().toLowerCase(); if (!s) return ACTIVE_DESIGNS; return ACTIVE_DESIGNS.filter((d) => [d.name, d.code, d.note, ART_CATEGORIES.find((c) => c.id === d.cat)!.label, ...d.tags, ...d.tones, ...d.occasions].some((v) => v.toLowerCase().includes(s))); };
export { SILVER };
