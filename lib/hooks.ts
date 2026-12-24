"use client";
import { useSyncExternalStore } from "react";
export function useMedia(q: string) {
  return useSyncExternalStore((cb) => { const m = matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); }, () => matchMedia(q).matches, () => false);
}
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");
