/**
 * Painted art textures: one pair (colour + material) per design, settings, finger and nail outline.
 * Shared, reference counted and kept in a small least-recently-used cache, so switching back to a design is instant
 * and textures nobody shows any more are disposed.
 */
import * as THREE from "three";
import { artOf } from "@/lib/nailArt/catalog";
import { paint, type ArtFrame, type Pt } from "@/lib/nailArt/painter";
import type { NailShape } from "@/lib/nailGeometry";

/** the parts of a coat that change the painting (glitter and metal are live shader settings, not part of the paint) */
export interface ArtPaint { art: string; color: string; artColor: string; artColor2: string; artColor3: string; artSize: number; artRotate: number; artPlace: "center" | "tip" | "base" | "side"; artDensity: number; artLine: number; artDepth: number; artFade: number }

/** the nail's real outline, in half-widths, for the painter */
export function frameOf(s: NailShape): ArtFrame {
  const hw = s.hw, tip: Pt[] = [], cut: Pt[] = [];
  for (let k = 0; k <= 32; k++) { const u = Math.sin((-1 + k / 16) * Math.PI * 0.5), yt = s.yTip(u), yc = s.yCuticle(u); tip.push([(u * s.halfWidth(yt)) / hw, yt / hw]); cut.push([(u * s.halfWidth(yc)) / hw, yc / hw]); }
  return { L: s.T / hw, bed: s.bed.bed / hw, tip, cut, hw: (y) => s.halfWidth(y * hw) / hw };
}
export const shapeKey = (s: NailShape) => `${s.bed.name}|${s.shape.toFixed(2)}|${s.free.toFixed(2)}`;
const paintKey = (c: ArtPaint, s: NailShape, seed: number) => [c.art, c.color, c.artColor, c.artColor2, c.artColor3, c.artSize.toFixed(2), Math.round(c.artRotate), c.artPlace, c.artDensity.toFixed(2), c.artLine.toFixed(2), c.artDepth.toFixed(2), c.artFade.toFixed(2), seed, shapeKey(s)].join("|");
/** the painter's parameters for a coat */
export const paramsOf = (c: ArtPaint, seed: number) => ({ c1: c.artColor, c2: c.artColor2, c3: c.artColor3, base: c.color, size: c.artSize, rotate: c.artRotate, place: c.artPlace, density: c.artDensity, line: c.artLine, depth: c.artDepth, fade: c.artFade, seed });

interface Entry { map: THREE.CanvasTexture; mat: THREE.DataTexture; refs: number }
const cache = new Map<string, Entry>(), KEEP = 30;
export const BLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); BLANK.needsUpdate = true;
export const BLANK_MAT = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLANK_MAT.needsUpdate = true;

/** a painted texture pair for this coat on this nail, or null for designs drawn by the shader or for no art */
export function acquireArt(c: ArtPaint, s: NailShape, seed: number): { key: string; map: THREE.Texture; mat: THREE.Texture } | null {
  const d = artOf(c.art); if (!d?.draw || d.shader) return null;
  const key = paintKey(c, s, seed); let e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); }
  else {
    const out = paint(d.draw, frameOf(s), paramsOf(c, seed));
    const map = new THREE.CanvasTexture(out.col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.DataTexture(out.mat, out.w, out.h, THREE.RGBAFormat); mat.wrapS = mat.wrapT = THREE.ClampToEdgeWrapping; mat.magFilter = THREE.LinearFilter; mat.minFilter = THREE.LinearMipmapLinearFilter; mat.generateMipmaps = true; mat.needsUpdate = true;
    e = { map, mat, refs: 0 }; cache.set(key, e); trim();
  }
  e.refs++; return { key, map: e.map, mat: e.mat };
}
export function retainArt(key: string | null) { const e = key ? cache.get(key) : null; if (e) e.refs++; }
export function releaseArt(key: string | null) { if (!key) return; const e = cache.get(key); if (e) { e.refs = Math.max(0, e.refs - 1); trim(); } }
function trim() {
  let idle = 0; for (const e of cache.values()) if (!e.refs) idle++;
  for (const [k, e] of cache) { if (idle <= KEEP) break; if (e.refs) continue; e.map.dispose(); e.mat.dispose(); cache.delete(k); idle--; }
}
