import { NailShape } from "@/lib/nailGeometry";
import { LENGTH_CM, SHAPES, type Length, type Shape } from "@/data/nailOptions";
const BED = { name: "", bone: "", width: 0.95, bed: 1.0, tip: 1.2, radius: 1.2, lift: 0, matrix: [] };
const cache = new Map<string, { d: string; h: number }>();
/** The same function that shapes the 3D nail draws its icon, so the two can never disagree. */
function outline(shape: Shape, length: Length) {
  const key = shape + length, hit = cache.get(key); if (hit) return hit;
  const s = new NailShape(BED); s.set(SHAPES.indexOf(shape), LENGTH_CM[length]); const top: string[] = [], low: string[] = [], N = 40;
  for (let i = 0; i <= N; i++) { const u = Math.sin(((i / N) * 2 - 1) * Math.PI * 0.5), a = s.yTip(u), b = s.yCuticle(u); top.push(`${(u * s.halfWidth(a) * 20).toFixed(2)} ${((s.T - a) * 20).toFixed(2)}`); low.unshift(`${(u * s.halfWidth(b) * 20).toFixed(2)} ${((s.T - b) * 20).toFixed(2)}`); }
  const side = (sg: number) => { const o: string[] = [], a = s.yTip(1), b = s.yCuticle(1); for (let i = 1; i < 14; i++) { const y = a + (b - a) * (i / 14); o.push(`${(sg * s.halfWidth(y) * 20).toFixed(2)} ${((s.T - y) * 20).toFixed(2)}`); } return o; };
  const r = { d: `M${[...top, ...side(1), ...low, ...side(-1).reverse()].join("L")}Z`, h: s.T * 20 }; cache.set(key, r); return r;
}
export function NailGlyph({ shape = "almond", length = "medium", fill = "none", className = "", gloss = false, box }: { shape?: Shape; length?: Length; fill?: string; className?: string; gloss?: boolean; box?: number }) {
  const { d, h } = outline(shape, length), H = box ?? h;
  return <svg aria-hidden viewBox={`-11 ${h - H - 1} 22 ${H + 2}`} className={className}><path d={d} fill={fill} stroke="currentColor" strokeWidth={fill === "none" ? 1 : 0.35} strokeOpacity={fill === "none" ? 1 : 0.35} vectorEffect={fill === "none" ? "non-scaling-stroke" : undefined} />{gloss && <path d={`M4.6 ${h * 0.36}Q5.9 ${h * 0.6} 5 ${h * 0.82}`} stroke="#fff" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" fill="none" />}</svg>;
}
