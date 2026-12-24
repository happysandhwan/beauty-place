"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
let lenis: Lenis | null = null;
/** freeze page scrolling while a fullscreen layer (lightbox, menu) is open */
export const lockScroll = (on: boolean) => { if (lenis) { if (on) lenis.stop(); else lenis.start(); } document.documentElement.style.overflow = on ? "hidden" : ""; };
export const scrollToY = (y: number, duration = 1.1) => (lenis ? lenis.scrollTo(y, { duration }) : window.scrollTo({ top: y, behavior: "auto" }));
export function SmoothScroll() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({ lerp: 0.1, prevent: (n) => n.hasAttribute("data-lenis-prevent") }); lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis?.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = null; };
  }, []);
  useEffect(() => { if (!location.hash) { lenis?.scrollTo(0, { immediate: true, force: true }); window.scrollTo(0, 0); } }, [path]);
  return null;
}
