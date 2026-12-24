import { FINGERS, nail, type NailDesign } from "@/data/nailOptions";
import { SIGNATURE } from "@/data/nailPresets";
import { HERO_LOOKS } from "@/data/heroLooks";
import { coatOf, type Coat } from "@/components/three/NailMaterials";
import { stage } from "./stage";

export const ART_STEPS = ["French tips", "Gold foil", "Pearls", "Rhinestones", "Floral", "Marble", "Chrome powder", "Glitter", "3D bows"];
/** which nail the camera leans towards at each step (thumb = 0) */
export const ART_FOCUS = [2, 2, 3, 1, 4, 1, 2, 1, 3, 2];
/** order the brush visits the nails */
export const PAINT_ORDER = [4, 0, 1, 2, 3];

type Look = NailDesign[];
let cacheKey = "", looks: Look[] = [];
function build(colour: string) {
  if (cacheKey === colour) return looks; cacheKey = colour;
  const set = (l: Look, i: number[], p: Partial<NailDesign>): Look => l.map((d, k) => (i.includes(k) ? nail({ color: d.color, ...p }) : d));
  const all = [0, 1, 2, 3, 4]; let l: Look = all.map(() => nail({ color: colour })); looks = [l];
  const steps: [number[], Partial<NailDesign>][] = [
    [all, { color: "#EBC3C1", art: "french", artColor: "#FFFFFF" }], [[2], { color: "#541026", accessory: "foil" }], [[3], { color: "#F3EBE6", accessory: "pearls" }],
    [[1], { color: "#EBC3C1", accessory: "rhinestones" }], [[4], { color: "#F3EBE6", art: "floral", artColor: "#C2566A" }], [[1], { color: "#F3EBE6", art: "marble", artColor: "#6E5560" }],
    [[2], { color: "#D9A596", finish: "chrome" }], [[1], { color: "#C98D7E", finish: "glitter" }], [[3], { color: "#EBC3C1", accessory: "bow" }],
  ];
  for (const [i, p] of steps) looks.push((l = set(l, i, p)));
  looks.push(FINGERS.map((f) => SIGNATURE[f])); return looks;
}
const BARE: Coat = { color: "#EBC3C1", finish: "natural", art: "none", artColor: "#fff", foil: false };
export interface NailFrame { a: Coat; b: Coat; reveal: number; accA: NailDesign["accessory"]; accB: NailDesign["accessory"]; accT: number }
export function storyNail(i: number, colour: string): NailFrame {
  const L = build(colour), { polish, art } = stage.story, clamp = (x: number) => Math.min(1, Math.max(0, x)), h = stage.hero;
  // the hero wears a finished collection; it fades back to bare nails before the brush arrives
  if (art <= 0.0001 && polish <= 0.0001 && h.w > 0.0001) {
    const to = HERO_LOOKS[h.to].design[FINGERS[i]], from = HERO_LOOKS[h.from].design[FINGERS[i]];
    if (h.w < 0.999) return { a: BARE, b: coatOf(to), reveal: h.w, accA: "none", accB: to.accessory, accT: h.w };
    return { a: coatOf(from), b: coatOf(to), reveal: h.t, accA: from.accessory, accB: to.accessory, accT: h.t };
  }
  if (art <= 0.0001) return { a: BARE, b: coatOf(L[0][i]), reveal: clamp(polish - PAINT_ORDER[i]), accA: "none", accB: "none", accT: 0 };
  const k = Math.min(Math.floor(art), L.length - 2), A = L[k][i], B = L[k + 1][i], t = clamp(art - k), same = A === B;
  // the coat is brushed on first, the decoration is set down after it
  return { a: coatOf(A), b: coatOf(B), reveal: same ? 1 : clamp(t / 0.55), accA: A.accessory, accB: B.accessory, accT: same ? 1 : t };
}
