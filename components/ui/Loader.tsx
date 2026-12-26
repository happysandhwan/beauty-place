"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStoryStore } from "@/store/storyStore";
import { lockScroll } from "@/components/layout/SmoothScroll";

/**
 * "The first coat": shown once per browser session, on the first page load.
 * On the night ground, an almond nail fills with ruby lacquer as the page really loads: each step is something that has
 * actually arrived (the fonts, the page, and on 3D pages the hand model and its three skin textures, seen through the
 * browser's own resource timing), and the polish never runs ahead of them. Then the colour blooms and lifts away.
 * The inline script in app/layout.tsx sets html[data-loading] before first paint, so the loader never
 * flashes for returning visitors, and without JavaScript it never shows at all.
 */
const STEPS = ["Filing", "Shaping", "Colouring", "Top coat"];
const NAIL = "M60 6C88 6 104 52 104 104V176C104 188 96 196 84 196H36C24 196 16 188 16 176V104C16 52 32 6 60 6Z";
type Phase = "load" | "full" | "bloom" | "lift" | "gone";

export function Loader() {
  const path = usePathname(), [phase, setPhase] = useState<Phase>("load"), [p, setP] = useState(0), nail = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.dataset.loading) { setPhase("gone"); useStoryStore.getState().set({ shown: true }); return; }
    lockScroll(true);
    const needs3D = path === "/" || path.startsWith("/studio") || path === "/lab";
    // what this page is waiting for; each is ticked off only when it has really arrived
    const files = needs3D ? ["/models/hand.glb", "/textures/skin_normal.webp", "/textures/skin_mask.webp", "/textures/pores_normal.webp"] : [];
    const gates: Record<string, boolean> = { fonts: !document.fonts, page: document.readyState === "complete", model: !needs3D, ...Object.fromEntries(files.map((f) => [f, false])) };
    document.fonts?.ready.then(() => { gates.fonts = true; });
    const onLoad = () => { gates.page = true; }; addEventListener("load", onLoad, { once: true });
    const check = (s: { ready: boolean; webgl: boolean }) => { if (s.ready || !s.webgl) { gates.model = true; for (const f of files) gates[f] = true; } };
    check(useStoryStore.getState()); const unsub = useStoryStore.subscribe(check);
    const seen = (list: PerformanceEntryList) => { for (const e of list) for (const f of files) if (e.name.includes(f)) gates[f] = true; };
    seen(performance.getEntriesByType("resource")); let po: PerformanceObserver | null = null;
    try { po = new PerformanceObserver((l) => seen(l.getEntries())); po.observe({ type: "resource", buffered: true }); } catch {}

    const start = performance.now(); let shown = 0, last = -1, raf = 0;
    const tick = (now: number) => {
      const t = (now - start) / 1000, list = Object.values(gates), frac = list.filter(Boolean).length / list.length;
      // a short floor so a cached page does not flash, and a ceiling (6s): a slow model keeps loading behind the page and fades in when ready
      const all = (frac === 1 && t > 0.6) || t > 6, target = all ? 100 : frac * 100;
      shown = Math.max(shown, shown + (target - shown) * (all ? 0.12 : 0.08));
      if (shown > 99.6) shown = 100;
      const r = Math.floor(shown); if (r !== last) { last = r; setP(r); }
      if (shown < 100) raf = requestAnimationFrame(tick); else setPhase("full");
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); unsub(); po?.disconnect(); removeEventListener("load", onLoad); };
    // the first route decides what to wait for; later navigations never show the loader
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // full → bloom → lift → gone
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, html = document.documentElement;
    if (phase === "full") {
      const r = nail.current?.getBoundingClientRect();
      if (r && root.current) {
        // the bloom is a 2rem dot scaled up from the nail: a transform stays on the compositor, a growing clip-path repaints the screen over the WebGL canvas every frame
        const x = r.left + r.width / 2, y = r.top + r.height * 0.55, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.current.style.setProperty("--bx", `${x}px`); root.current.style.setProperty("--by", `${y}px`); root.current.style.setProperty("--bs", String(Math.ceil((far * 2.1) / 32)));
      }
      const t = setTimeout(() => setPhase(calm ? "lift" : "bloom"), calm ? 100 : 260); return () => clearTimeout(t);
    }
    if (phase === "bloom") { const t = setTimeout(() => setPhase("lift"), 750); return () => clearTimeout(t); }
    if (phase === "lift") {
      delete html.dataset.loading; useStoryStore.getState().set({ shown: true });
      const t = setTimeout(() => { setPhase("gone"); lockScroll(false); try { sessionStorage.setItem("bp-loaded", "1"); } catch {} }, calm ? 450 : 900);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === "gone") return null;
  const step = STEPS[Math.min(3, Math.floor(p / 25))];
  return (
    <div ref={root} className={`loader is-${phase}`} role="progressbar" aria-label="Loading Beauty Place" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
      <div className="loader-in">
      <div className="loader-top">
        <span className="display text-[1.35rem] tracking-[-0.04em]">Beauty <span className="italic">Place</span></span>
        <span className="eyebrow text-champagne/80 max-sm:hidden">Nail atelier · Designed in 3D</span>
      </div>

      <div ref={nail} className="loader-nail" aria-hidden>
        <svg viewBox="0 0 120 202" className="h-full w-full overflow-visible">
          <defs><clipPath id="ld-nail"><path d={NAIL} /></clipPath></defs>
          <defs><linearGradient id="ld-lac" x1="0" x2="1"><stop offset="0" stopColor="#5e0b1e" /><stop offset=".45" stopColor="#b51235" /><stop offset="1" stopColor="#52091d" /></linearGradient></defs>
          <path d={NAIL} fill="#2a0912" />
          <g clipPath="url(#ld-nail)">
            <g style={{ transform: `translateY(${200 - p * 2.06}px)`, transition: "transform .25s linear" }}>
              <path className="loader-wave" d="M0 8Q15 0 30 8T60 8T90 8T120 8T150 8T180 8T210 8T240 8V230H0Z" fill="url(#ld-lac)" />
            </g>
            <rect x="27" y="30" width="9" height="120" rx="4.5" fill="#fff" opacity={p > 40 ? 0.32 : 0} style={{ transition: "opacity .8s" }} />
            <rect className="loader-shine" x="-60" y="-10" width="26" height="230" fill="#fff" opacity=".35" transform="rotate(18)" />
          </g>
          <path d={NAIL} fill="none" stroke="#d9b987" strokeWidth="1.1" />
        </svg>
      </div>

      <div className="loader-foot">
        <p className="serif italic text-[clamp(1.3rem,2.2vw,1.9rem)] text-champagne"><span key={step} className="loader-step">{step}</span></p>
        <p className="display loader-count text-cream">{String(p).padStart(3, "0")}<span className="serif italic text-[.35em] tracking-normal">%</span></p>
      </div>

      <div className="loader-bloom" aria-hidden>
        <i className="loader-dot" />
        <span className="display text-[clamp(2.4rem,7vw,6.5rem)] text-cream">Your <span className="italic text-champagne">canvas.</span></span>
      </div>
      </div>
    </div>
  );
}
