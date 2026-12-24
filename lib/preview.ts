"use client";
import { bridge } from "@/lib/stage";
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
/** Saves a blob through the browser's normal download. */
export function downloadBlob(b: Blob, name: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
