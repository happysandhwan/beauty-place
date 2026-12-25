import type * as THREE from "three";
/**
 * The stage is a plain mutable object shared by GSAP (which writes it) and the render
 * loop (which reads it). Nothing here triggers a React render.
 */
export interface Shot { theta: number; phi: number; dist: number; tx: number; ty: number; tz: number; sx: number; sy: number; roll: number }
export const stage = {
  mode: "hidden" as "story" | "studio" | "hidden",
  /** camera orbit in degrees around a target near the hand; sx/sy shift the picture in the frame (fractions) */
  shot: { theta: 0, phi: 8, dist: 52, tx: 0, ty: 2, tz: 0, sx: 0, sy: 0, roll: 0 } as Shot,
  orbit: { theta: 0, phi: 0, zoom: 1 },
  hand: { rx: 0, ry: 0, rz: 0 },
  /** pose weights: rest is implied by whatever is left over */
  pose: { fan: 1, drape: 0, close: 0 },
  light: { env: 1, key: 2.2, rot: 0, shadow: 0.22 },
  story: { shape: 0, free: 0.12, polish: 0, art: 0, shapePick: 0, lengthPick: 0 },
  bottle: { show: 0, open: 0 },
  /** homepage hero: crossfade from look `from` to look `to` (t 0..1); `w` fades the whole look out as the story begins */
  hero: { from: 0, to: 0, t: 1, w: 1 },
  intro: 0, snap: true,
};
export type Stage = typeof stage;
/** a fixed camera for captures: orbit angles in degrees around the target point, distance, and lens zoom */
export interface Frame { theta: number; phi: number; dist: number; tx: number; ty: number; tz: number; zoom: number }
/** filled in by the scene so UI can reach the renderer without prop drilling */
export const bridge: { pick?: (x: number, y: number) => string | null; capture?: (w: number, h: number, frame?: Frame) => HTMLCanvasElement; invalidate?: () => void; tip?: THREE.Vector3; cuticle?: THREE.Vector3; camera?: THREE.Camera } = {};
