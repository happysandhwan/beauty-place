/**
 * Library thumbnails. Every card shows its design rendered by the real nail renderer (components/three/ArtThumbs.tsx):
 * the same WebGL context, material, painted textures and 3D pieces as the hand, on one reference nail.
 * Cards ask only when they scroll into view; finished pictures are kept as object URLs for the visit.
 * Without WebGL the painter draws the same artwork in 2D instead, clipped to the nail outline.
 */
import rig from "@/data/handRig.json";
import { LENGTH_CM, SHAPES, nail } from "@/data/nailOptions";
import { NailShape, type NailBed } from "@/lib/nailGeometry";
import { useStoryStore } from "@/store/storyStore";
import { artOf } from "./catalog";
import { artPatch } from "./apply";
import { paint } from "./painter";

export const THUMB_W = 240, THUMB_H = 320;
const urls = new Map<string, string>(), waiting = new Map<string, Set<(u: string) => void>>(), queue: string[] = [];
let live = false;
/** the 3D renderer announces itself while the canvas is mounted */
export function setThumbRenderer(on: boolean) { live = on; }
export function nextThumbJob() { return queue.shift() ?? null; }
export function thumbUrl(id: string) { return urls.get(id) ?? null; }

export function requestThumb(id: string, cb: (url: string) => void): () => void {
  const have = urls.get(id); if (have) { cb(have); return () => {}; }
  let set = waiting.get(id); if (!set) waiting.set(id, (set = new Set()));
  set.add(cb); if (!queue.includes(id)) queue.push(id);
  // no WebGL on this device (or the canvas is not mounted): paint it in 2D
  if (!useStoryStore.getState().webgl || !live) setTimeout(() => { if (!live && queue.includes(id)) { queue.splice(queue.indexOf(id), 1); finishThumb(id, flat(id)); } }, live ? 0 : 900);
  return () => { set!.delete(cb); if (!set!.size) { waiting.delete(id); const i = queue.indexOf(id); if (i >= 0) queue.splice(i, 1); } };
}
/** called with the rendered picture; turns it into a URL and tells every card waiting for it */
export function finishThumb(id: string, c: HTMLCanvasElement) {
  c.toBlob((b) => {
    if (!b) return; const u = URL.createObjectURL(b); urls.set(id, u);
    for (const cb of waiting.get(id) ?? []) cb(u); waiting.delete(id);
  }, "image/webp", 0.9);
}

/** the reference nail every thumbnail is shown on: the middle finger, almond, medium */
export function thumbShape() { const s = new NailShape((rig.nails as NailBed[])[2]); s.set(SHAPES.indexOf("almond"), LENGTH_CM.medium); return s; }

/** 2D fallback: the painted artwork over the base colour, clipped to the outline */
function flat(id: string) {
  const c = document.createElement("canvas"); c.width = THUMB_W; c.height = THUMB_H; const g = c.getContext("2d")!, d = artOf(id), n = nail(artPatch(d));
  const s = thumbShape(), hw = s.hw, L = s.T / hw, k = Math.min((THUMB_H * 0.86) / L, (THUMB_W * 0.86) / 2), ox = THUMB_W / 2, oy = THUMB_H / 2 + (L * k) / 2;
  const P = new Path2D(); for (let i = 0; i <= 40; i++) { const u = Math.sin((-1 + i / 20) * Math.PI * 0.5), y = s.yTip(u); P[i ? "lineTo" : "moveTo"](ox + ((u * s.halfWidth(y)) / hw) * k, oy - (y / hw) * k); } for (let i = 40; i >= 0; i--) { const u = Math.sin((-1 + i / 20) * Math.PI * 0.5), y = s.yCuticle(u); P.lineTo(ox + ((u * s.halfWidth(y)) / hw) * k, oy - (y / hw) * k); } P.closePath();
  g.save(); g.clip(P); g.fillStyle = n.color; g.fillRect(0, 0, THUMB_W, THUMB_H);
  if (d?.draw) { const art = paint(d.draw, { L, bed: s.bed.bed / hw, hw: (y) => s.halfWidth(y * hw) / hw, ...outline(s) }, { c1: n.artColor, c2: n.artColor2, c3: n.artColor3, base: n.color, size: n.artSize, rotate: n.artRotate, place: n.artPlace, density: n.artDensity, line: n.artLine, depth: n.artDepth, fade: n.artFade, seed: 2 }); g.drawImage(art.col, ox - k, oy - (art.h / 96) * k, 2 * k, (art.h / 96) * k); }
  const sh = g.createLinearGradient(ox - k, 0, ox + k, 0); sh.addColorStop(0, "rgba(0,0,0,.18)"); sh.addColorStop(0.35, "rgba(255,255,255,.28)"); sh.addColorStop(0.5, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.14)"); g.fillStyle = sh; g.fillRect(0, 0, THUMB_W, THUMB_H); g.restore();
  return c;
}
function outline(s: NailShape) {
  const hw = s.hw, tip: [number, number][] = [], cut: [number, number][] = [];
  for (let k = 0; k <= 32; k++) { const u = Math.sin((-1 + k / 16) * Math.PI * 0.5), yt = s.yTip(u), yc = s.yCuticle(u); tip.push([(u * s.halfWidth(yt)) / hw, yt / hw]); cut.push([(u * s.halfWidth(yc)) / hw, yc / hw]); }
  return { tip, cut };
}
