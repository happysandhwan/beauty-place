import { FINGERS, LENGTH_CM, SHAPES, nail, type Accessory, type HandDesign, type NailDesign, type Shape } from "@/data/nailOptions";
import { DEFAULT_DESIGN } from "@/data/nailPresets";
import { ART_BY_ID, artOf } from "@/lib/nailArt/catalog";
import { artPatch } from "@/lib/nailArt/apply";
import { coatOf, type Coat } from "@/components/three/NailMaterials";
import { useNailStore } from "@/store/nailStore";
import { stage } from "./stage";

/**
 * The homepage story, nail by nail: a natural hand → extension tips → five shades brushed on → five library designs →
 * jewels set down → the finished bridal set. Every step is a real, orderable choice: the shades are named colours in the
 * studio's palettes, the art steps are designs from the library and the jewels are the studio's accessories, so the hand
 * the visitor ends on is exactly the set "Start customizing" opens.
 */

/** the five shades, one per finger (thumb..pinky) */
export const SHADES = [
  { name: "Champagne Nude", hex: "#E2C2A6" }, { name: "Burgundy", hex: "#541026" }, { name: "Cherry Red", hex: "#A80F1F" },
  { name: "Wine Red", hex: "#5E0B1E" }, { name: "Rose Gold", hex: "#C98D7E" },
] as const;
/** the brush visits index, middle, ring, little finger, then thumb: PAINT_ORDER[finger] is that finger's turn */
export const PAINT_ORDER = [4, 0, 1, 2, 3];
/** "palette": each finger wears its own shade; otherwise one hex for the whole hand */
export const PALETTE = "palette";

/** the shapes the story morphs through, in an order where each one grows naturally out of the last */
export const STORY_SHAPES: Shape[] = ["oval", "square", "coffin", "stiletto", "almond"];
export const NATURAL = { shape: SHAPES.indexOf("oval"), free: 0.1 };

/** the art chapter: one library design per finger, in the order the camera visits them. `keep` paints over the shade */
export const ART_STEPS: { label: string; design: string; finger: number; keep: boolean }[] = [
  { label: "Modern French", design: "lf-golden-edge", finger: 3, keep: true },
  { label: "Velvet cat eye", design: "mg-burgundy-cat-eye", finger: 1, keep: true },
  { label: "Liquid gold chrome", design: "chrome-mirror-gold", finger: 2, keep: false },
  { label: "Bridal mehndi", design: "bc-golden-mehndi", finger: 0, keep: true },
  { label: "Glitter gradient", design: "go-rose-gold-fade", finger: 4, keep: true },
];
/** the jewels chapter: accessory per finger, and the order they settle in */
export const JEWELS: { finger: number; accessory: Accessory; label: string }[] = [
  { finger: 2, accessory: "rhinestones", label: "Crystals" }, { finger: 3, accessory: "pearls", label: "Pearls" },
  { finger: 1, accessory: "charms", label: "Gold charms" }, { finger: 4, accessory: "bow", label: "Bow" },
];
const JEWEL_SLOT = FINGERS.map((_, i) => JEWELS.findIndex((j) => j.finger === i));

const base = (colour: string, i: number) => (colour === PALETTE ? SHADES[i].hex : colour);
let cache = { key: "", looks: [] as NailDesign[][] };
/** looks[0] is the painted hand, looks[k] has the first k art steps */
function looks(colour: string, shape: Shape) {
  const key = colour + shape; if (cache.key === key) return cache.looks;
  let l = FINGERS.map((_, i) => nail({ shape, length: "long", color: base(colour, i), finish: "glossy" })); const out = [l];
  for (const s of ART_STEPS) { const d = ART_BY_ID[s.design]; l = l.map((n, i) => (i === s.finger ? { ...n, ...artPatch(d, n, s.keep) } : n)); out.push(l); }
  cache = { key, looks: out }; return out;
}
/** the finished set the story ends on, as the studio would hold it */
export function bridalLook(colour: string, shape: Shape): HandDesign {
  const l = looks(colour, shape); const last = l[l.length - 1];
  return Object.fromEntries(FINGERS.map((f, i) => [f, { ...last[i], accessory: JEWELS.find((j) => j.finger === i)?.accessory ?? "none" }])) as HandDesign;
}

/** the customer has not designed anything in this visit: nothing of theirs can be lost by starting from the story's set */
export const pristine = () => { const s = useNailStore.getState(); return !s.past.length && s.design === DEFAULT_DESIGN; };
const SAVED = "beauty-place:design";
export function savedDesign(): HandDesign | null {
  try { const s = JSON.parse(localStorage.getItem(SAVED) ?? "null"); return s?.design?.thumb ? (Object.fromEntries(FINGERS.map((f) => [f, nail(s.design[f])])) as HandDesign) : null; } catch { return null; }
}
let home = { key: null as unknown, colour: "", shape: "", design: DEFAULT_DESIGN as HandDesign };
/** what "Now make it yours" shows: the customer's design if they have one (or saved one), otherwise the set the story built */
export function homeDesign(colour: string, shape: Shape): HandDesign {
  const s = useNailStore.getState();
  if (home.key === s.design && home.colour === colour && home.shape === shape) return home.design;
  const design = !pristine() ? s.design : savedDesign() ?? bridalLook(colour, shape);
  home = { key: s.design, colour, shape, design }; return design;
}
/** before the visitor's first change on the homepage: bring their saved design back, or start from the story's set */
export function adoptHome(colour: string, shape: Shape) {
  if (!pristine()) return; const st = useNailStore.getState();
  if (!st.restore()) st.load(bridalLook(colour, shape));
}

const BARE: Coat = coatOf(nail({ color: "#EBC3C1", finish: "natural", artColor: "#FFFFFF" }));
const cl = (x: number) => Math.min(1, Math.max(0, x)), ease = (t: number) => t * t * (3 - 2 * t);
export interface NailFrame { a: Coat; b: Coat; reveal: number; acc: Accessory; appear: number; settle: number; decor: string; free: number; ghost: number }
/** extension tip progress for one finger: 0 floating, 1 bonded */
export const ghostOf = (i: number, ext: number) => cl((ext - [0.32, 0, 0.08, 0.16, 0.24][i]) / 0.6);

export function storyNail(i: number, colour: string, shape: Shape): NailFrame {
  const L = looks(colour, shape), y = stage.story, w = stage.wash;
  const g = ghostOf(i, y.ext), grow = ease(cl((g - 0.82) / 0.18)), free = NATURAL.free + (LENGTH_CM.long - NATURAL.free) * grow;
  const slot = JEWEL_SLOT[i], acc: Accessory = slot < 0 ? "none" : JEWELS[slot].accessory;
  const appear = ease(cl(y.jewel / 0.14)), settle = slot < 0 ? 0 : ease(cl((y.jewel - 0.22 - slot * 0.15) / 0.3));
  const frame = (look: (L: NailDesign[][]) => { a: NailDesign | null; b: NailDesign; t: number }) => {
    const n = look(L); let a = n.a ? coatOf(n.a) : BARE; const b = coatOf(n.b);
    // a newly chosen shade washes over the old one, cuticle to tip
    if (w.t < 0.999 && w.from !== colour) a = coatOf(look(looks(w.from, shape)).b);
    return { a, b, reveal: w.t < 0.999 && w.from !== colour ? w.t : n.t, decor: artOf(n.b.art)?.decor ?? "" };
  };
  const f = y.art <= 0.0001
    ? frame((L) => ({ a: null, b: L[0][i], t: cl(y.polish - PAINT_ORDER[i]) }))
    : frame((L) => { const k = Math.min(Math.floor(y.art), L.length - 2), t = cl(y.art - k); return { a: L[k][i], b: L[k + 1][i], t: L[k][i] === L[k + 1][i] ? 1 : t }; });
  // before the brush, the natural nail; the shade only exists once painted
  if (y.polish <= 0.0001 && y.art <= 0.0001) Object.assign(f, { a: BARE, b: BARE, reveal: 0 });
  return { ...f, acc: y.jewel > 0.0001 ? acc : "none", appear, settle, free, ghost: g };
}
