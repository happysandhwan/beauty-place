/** Turning library choices into nail changes: one design, a ready-made set, or a coordinated surprise. */
import { ART_DEFAULTS, FINGERS, type Finger, type NailDesign } from "@/data/nailOptions";
import { ART_SETS, type ArtSet } from "@/data/artSets";
import { ART_DESIGNS, artOf, type ArtCategory, type ArtDesign } from "./catalog";

/** the design's own look and starting settings; `keep` leaves the customer's base colour and finish alone */
export function artPatch(d: ArtDesign | null, current?: NailDesign, keep = false): Partial<NailDesign> {
  if (!d) return { art: "none" };
  const L = d.look;
  const look = keep && current ? (current.finish === "natural" ? { finish: "glossy" as const } : {}) : { color: L.base, finish: L.finish ?? "glossy" };
  return { art: d.id, artColor: L.c1, artColor2: L.c2, artColor3: L.c3 ?? ART_DEFAULTS.artColor3, artSize: L.size ?? 1, artRotate: L.rotate ?? 0, artPlace: L.place ?? "center", artDensity: L.density ?? ART_DEFAULTS.artDensity, glitter: L.glitter ?? ART_DEFAULTS.glitter, metal: L.metal ?? ART_DEFAULTS.metal, decoSize: L.decoSize ?? 1, artLine: L.line ?? 1, artDepth: L.depth ?? 1, artFade: L.fade ?? ART_DEFAULTS.artFade, ...look };
}
/** a set, finger by finger */
export function setPatch(s: ArtSet, f: Finger, current: NailDesign): Partial<NailDesign> {
  const n = s.fingers[f], d = artOf(n.art);
  return { ...artPatch(d, current), ...(n.base ? { color: n.base } : {}), ...(n.c1 ? { artColor: n.c1 } : {}), ...(n.c2 ? { artColor2: n.c2 } : {}), ...(n.c3 ? { artColor3: n.c3 } : {}), ...(n.density !== undefined ? { artDensity: n.density } : {}), ...(n.finish ? { finish: n.finish } : {}), ...(n.accessory ? { accessory: n.accessory } : {}), ...(s.shape ? { shape: s.shape } : {}), ...(s.length ? { length: s.length } : {}) };
}
export const setById = (id: string) => ART_SETS.find((s) => s.id === id) ?? null;

/** Palettes a stylist would put together, each with the kinds of art it suits */
const PALETTES: { name: string; base: string; c1: string; c2: string; cats: ArtCategory[] }[] = [
  { name: "Blush & Gold", base: "#F2D6CF", c1: "#D9B26A", c2: "#FFFFFF", cats: ["bridal", "minimal", "glitter", "floral"] },
  { name: "Cherry Noir", base: "#6B0B1F", c1: "#E4E6EA", c2: "#C3122A", cats: ["chrome", "minimal", "trending"] },
  { name: "Milk & Honey", base: "#F3EBE6", c1: "#C9A063", c2: "#7A3A1E", cats: ["minimal", "bridal", "marble"] },
  { name: "Lilac Haze", base: "#E9E1F0", c1: "#9B6AD6", c2: "#FFFFFF", cats: ["floral", "trending", "glitter"] },
  { name: "Sea Glass", base: "#CFE3E6", c1: "#2E7FA0", c2: "#FFFFFF", cats: ["abstract", "marble", "cute"] },
  { name: "Peach Sorbet", base: "#F6C7B0", c1: "#FFFFFF", c2: "#E0566B", cats: ["floral", "cute", "french"] },
  { name: "Emerald & Gold", base: "#0F4A2E", c1: "#D9B26A", c2: "#3E8A5E", cats: ["marble", "bridal", "glitter"] },
  { name: "Midnight Silver", base: "#141216", c1: "#DADDE3", c2: "#7C4CC9", cats: ["chrome", "minimal", "glitter"] },
  { name: "Rose Quartz", base: "#F1CDD3", c1: "#FFFFFF", c2: "#C98D7E", cats: ["marble", "french", "floral"] },
  { name: "Sunset", base: "#F9D9C9", c1: "#E0559A", c2: "#F2A65A", cats: ["abstract", "trending", "glitter"] },
  { name: "Espresso Nude", base: "#D3A78F", c1: "#2F201C", c2: "#FFFFFF", cats: ["abstract", "minimal", "french"] },
  { name: "Candy", base: "#FBE6EA", c1: "#E2384B", c2: "#F6C843", cats: ["cute", "abstract"] },
  { name: "Ivory Bride", base: "#F4ECEA", c1: "#FFFFFF", c2: "#D9B26A", cats: ["bridal", "premium", "french"] },
  { name: "Festive Red", base: "#A3172A", c1: "#E0B65E", c2: "#FFFFFF", cats: ["seasonal", "bridal", "glitter"] },
];
/** quiet designs that let a feature nail shine */
const COMPANION = ART_DESIGNS.filter((d) => ["minimal", "french", "glitter"].includes(d.cat) && d.controls.includes("c1") && d.id !== "minimal-negative-space");
const PATTERNS: { name: string; hero: Finger[] }[] = [{ name: "feature nail", hero: ["ring"] }, { name: "two feature nails", hero: ["index", "ring"] }, { name: "alternating", hero: ["thumb", "middle", "pinky"] }];

/**
 * A coordinated set, not a random one: one palette for the whole hand, a feature design that suits that palette,
 * and a quieter companion design in the same colours on the other nails.
 */
export function surprise(rand = Math.random): { name: string; patch: (f: Finger, cur: NailDesign) => Partial<NailDesign> } {
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const pal = pick(PALETTES), heroes = ART_DESIGNS.filter((d) => pal.cats.includes(d.cat) && (d.controls.includes("c1") || d.decor));
  const hero = pick(heroes), friend = pick(COMPANION.filter((d) => d.id !== hero.id)), pattern = pick(PATTERNS);
  const coloured = (d: ArtDesign, cur: NailDesign): Partial<NailDesign> => ({ ...artPatch(d, cur), color: pal.base, ...(d.controls.includes("c1") ? { artColor: pal.c1 } : {}), ...(d.controls.includes("c2") ? { artColor2: pal.c2 } : {}) });
  return { name: `${pal.name}: ${hero.name} with ${friend.name}, ${pattern.name}`, patch: (f, cur) => coloured(pattern.hero.includes(f) ? hero : friend, cur) };
}
export { FINGERS };
