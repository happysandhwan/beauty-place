"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
/**
 * The site's small motion vocabulary, wired once for every page:
 *  - [data-reveal="text" | "mask"] eases in as it enters the viewport
 *  - .btn and [data-magnetic] lean toward the pointer (fine pointers only)
 *  - a trailing cursor names the action under it: [data-cursor="View"]
 *  - a cherry curtain lifts after each route change
 * Everything stands down for reduced motion and touch.
 */
export function Motion() {
  const path = usePathname(), cursor = useRef<HTMLDivElement>(null), [label, setLabel] = useState(""), first = useRef(true), [curtain, setCurtain] = useState(0);

  // reveals: re-scan after each route change, and as client components add new nodes
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    const scan = () => document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => io.observe(el));
    scan(); const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);

  // curtain on navigation (not on the first load)
  useEffect(() => { if (first.current) { first.current = false; return; } if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setCurtain((c) => c + 1); }, [path]);

  // magnetic buttons + contextual cursor
  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || calm) return;
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf = 0, mag: HTMLElement | null = null;
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; if (cursor.current) cursor.current.style.transform = `translate3d(${cx}px,${cy}px,0)`; raf = requestAnimationFrame(loop); };
    const release = () => { if (mag) { mag.style.transform = ""; mag = null; } };
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY; const t = e.target as HTMLElement, c = cursor.current; if (!c) return;
      const lab = t.closest<HTMLElement>("[data-cursor]"), link = t.closest("a,button,[role=tab],label,input,select,textarea");
      setLabel(lab?.dataset.cursor ?? ""); c.classList.toggle("has-label", Boolean(lab)); c.classList.toggle("on-link", !lab && Boolean(link)); c.classList.remove("hidden");
      const m = t.closest<HTMLElement>(".btn:not(:disabled),[data-magnetic]");
      if (m !== mag) release();
      if (m) { mag = m; const r = m.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2); m.style.transition = "transform .5s cubic-bezier(.22,.8,.2,1)"; m.style.transform = `translate(${dx * 0.22}px,${dy * 0.3}px)`; }
    };
    const leave = () => { cursor.current?.classList.add("hidden"); release(); };
    // a click can open a layer under a still pointer (lightbox, menu): read what is under it again
    const click = () => setTimeout(() => { const el = document.elementFromPoint(x, y) as HTMLElement | null, c = cursor.current; if (!el || !c) return; const lab = el.closest<HTMLElement>("[data-cursor]"); setLabel(lab?.dataset.cursor ?? ""); c.classList.toggle("has-label", Boolean(lab)); c.classList.toggle("on-link", !lab && Boolean(el.closest("a,button"))); }, 450);
    addEventListener("click", click);
    addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", leave); raf = requestAnimationFrame(loop);
    return () => { removeEventListener("click", click); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); release(); };
  }, []);
  // a click that changes the page should not leave the cursor holding a stale label
  useEffect(() => { setLabel(""); cursor.current?.classList.remove("has-label", "on-link"); }, [path]);

  return (
    <>
      <div ref={cursor} aria-hidden className="cursor hidden"><span>{label}</span></div>
      {curtain > 0 && <div key={curtain} aria-hidden className="curtain play"><span className="display text-[clamp(2rem,5vw,4rem)]">Beauty <span className="italic">Place</span></span></div>}
    </>
  );
}
