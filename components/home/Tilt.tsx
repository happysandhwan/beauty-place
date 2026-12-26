"use client";
import { useEffect, useRef } from "react";
/** leans its contents toward the pointer in 3D (fine pointers, full motion only) */
export function Tilt({ children, className = "", max = 12 }: { children: React.ReactNode; className?: string; max?: number }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current?.closest("section") ?? box.current; if (!el || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; if (inner.current) inner.current.style.transform = `perspective(1400px) rotateY(${x * max}deg) rotateX(${-y * max * 0.7}deg) translate3d(${x * 24}px, ${y * 16}px, 0)`; };
    const leave = () => { if (inner.current) inner.current.style.transform = ""; };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [max]);
  return <div ref={box} className={className}><div ref={inner} className="h-full w-full transition-transform duration-[1.2s] ease-silk will-change-transform">{children}</div></div>;
}
