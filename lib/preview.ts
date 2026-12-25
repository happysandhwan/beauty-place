"use client";
import { bridge, type Frame } from "@/lib/stage";
import { useStoryStore } from "@/store/storyStore";
/**
 * Renders the live 3D hand to an image with the Beauty Place name in the corner.
 * Needs the 3D canvas (studio or homepage); returns null on devices without WebGL.
 */
export function renderPreview(type: "image/png" | "image/jpeg", w: number, h: number): Promise<Blob | null> {
  const shot = bridge.capture?.(w, h); if (!shot) return Promise.resolve(null);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  x.fillStyle = "#F9E4E7"; x.fillRect(0, 0, w, h); x.drawImage(shot, 0, 0);
  const k = w / 1600, fam = getComputedStyle(document.body).fontFamily;
  x.fillStyle = "#590D24"; x.font = `800 ${Math.round(64 * k)}px ${fam}`; x.fillText("Beauty Place", 80 * k, 130 * k);
  return new Promise((r) => c.toBlob(r, type, 0.88));
}
/** The order preview's camera: the whole hand, nails toward the lens, in a 4:5 frame. Independent of the customer's view. */
export const ORDER_FRAME: Frame = { theta: 0, phi: 30, dist: 62, tx: -0.4, ty: 4.2, tz: -1.4, zoom: 1 };
/** True when at least a few percent of the render has visible pixels: a lost context or an unloaded model reads as empty. */
function hasPicture(shot: HTMLCanvasElement) {
  const t = document.createElement("canvas"); t.width = 40; t.height = 50; const x = t.getContext("2d", { willReadFrequently: true })!; x.drawImage(shot, 0, 0, 40, 50);
  const px = x.getImageData(0, 0, 40, 50).data; let seen = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 24) seen++;
  return seen > 40 * 50 * 0.04;
}
/**
 * The picture that goes with a WhatsApp order: the live 3D design (same materials, every finger as configured) from a fixed angle,
 * on the studio's pink, with the name in the corner. Only the WebGL scene is drawn, so no editing controls can appear.
 * Resolves null without WebGL or when the render comes back empty.
 */
export async function renderOrderPreview(w = 1080, h = 1350): Promise<Blob | null> {
  if (!useStoryStore.getState().ready) return null;
  const shot = bridge.capture?.(w, h, ORDER_FRAME); if (!shot || !hasPicture(shot)) return null;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const g = x.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.75); g.addColorStop(0, "#FFF8F7"); g.addColorStop(0.55, "#F9E4E7"); g.addColorStop(1, "#F0CFD6");
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.drawImage(shot, 0, 0);
  const k = w / 1080, fam = getComputedStyle(document.body).fontFamily;
  x.fillStyle = "#590D24"; x.font = `800 ${Math.round(44 * k)}px ${fam}`; x.fillText("Beauty Place", 56 * k, 92 * k);
  x.globalAlpha = 0.7; x.font = `600 ${Math.round(22 * k)}px ${fam}`; x.fillText("CUSTOM DESIGN", 58 * k, 128 * k);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
}
/** Saves a blob through the browser's normal download. */
export function downloadBlob(b: Blob, name: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
