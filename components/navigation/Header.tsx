"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NAV } from "@/data/salonConfig";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export const Wordmark = ({ className = "" }: { className?: string }) => <span className={`display ${className}`}>Beauty <span className="italic">Place</span></span>;

/** A floating header: wordmark, a glass pill of links with a sliding marker, and one small booking button. */
export function Header() {
  const path = usePathname(), [open, setOpen] = useState(false), [dark, setDark] = useState(false), [hide, setHide] = useState(false), [solid, setSolid] = useState(false), studio = path.startsWith("/studio"), home = path === "/";
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    // Smooth scrolling eases out in tiny steps, and a fixed "moved more than 4px" test flips the header on every one of them.
    // Instead, travel is summed per direction: hide after 56px down, return after 28px up. The story is measured on resize, not per frame.
    const story = document.getElementById("story");
    let top = 0, height = 0, last = scrollY, travel = 0, hidden = false, raf = 0;
    const measure = () => { if (story) { top = story.offsetTop; height = story.offsetHeight; } };
    const update = () => {
      raf = 0;
      const y = Math.max(0, scrollY), dy = y - last; last = y;
      const inStory = Boolean(story) && y < top + height - 80, bottom = y >= document.documentElement.scrollHeight - innerHeight - 2;
      // over the cherry finale of the story the type turns ivory
      setDark(inStory && y > top + height * 0.865);
      // past the story, the bar gets a frosted backing so page text never runs under the wordmark
      setSolid(!inStory && y > 24);
      if (y < 160 || inStory) { hidden = false; travel = 0; }
      else if (!bottom && dy !== 0) {
        if (Math.sign(dy) !== Math.sign(travel)) travel = 0;
        travel += dy;
        if (travel > 56) hidden = true; else if (travel < -28) hidden = false;
      }
      setHide(hidden);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const ro = new ResizeObserver(() => { measure(); onScroll(); });
    measure(); update(); if (story) ro.observe(story); ro.observe(document.body);
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); ro.disconnect(); cancelAnimationFrame(raf); };
  }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  // the homepage is set on a night ground from top to bottom, so its header is always the light-on-dark version
  const light = (dark || home) && !open, onCherry = dark || home || open;
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-[transform,color] duration-700 ease-silk ${onCherry ? "text-ivory" : "text-ink"} ${hide && !open ? "-translate-y-full" : ""}`} style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 border-b backdrop-blur-xl backdrop-saturate-150 transition-opacity duration-500 ${home ? "border-champagne/10 bg-night/75" : "border-ink/[0.06] bg-ivory/75"} ${solid && !open ? "opacity-100" : "opacity-0"}`} />
        <div className="gutter grid h-[var(--bar)] grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="justify-self-start text-[1.45rem] leading-none" aria-label="Beauty Place, home"><Wordmark /></Link>
          <nav aria-label="Main" className={`glass hidden rounded-full p-1 text-[0.88rem] font-semibold lg:flex ${home && !open ? "!bg-cream/[0.06] !shadow-[inset_0_0_0_1px_rgba(217,190,146,.2)]" : light ? "!bg-white/10 !shadow-none" : ""}`}>
            {NAV.map((n) => { const on = n.href === "/" ? path === "/" : path.startsWith(n.href); return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className="relative rounded-full px-4 py-2">
                {on && <motion.i layoutId="nav-dot" className={`absolute inset-0 rounded-full ${home ? "bg-champagne" : light ? "bg-ivory" : "bg-burgundy"}`} transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
                <span className={`relative transition-colors duration-300 ${on ? (home ? "text-night" : light ? "text-burgundy" : "text-ivory") : ""}`}>{n.label}</span>
              </Link>); })}
          </nav>
          <div className="flex items-center gap-2 justify-self-end">
            {!studio && <Link href="/book" className={`btn small max-lg:!hidden ${home ? "gold" : light ? "light" : ""}`}>Book a visit <span className="arrow" aria-hidden>↗</span></Link>}
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} className={`flex h-11 items-center gap-2.5 rounded-full px-4 text-[0.85rem] font-semibold lg:hidden ${open ? "bg-champagne text-night" : home ? "bg-cream/[0.07] shadow-[inset_0_0_0_1px_rgba(217,190,146,.25)] backdrop-blur-xl" : "glass"}`}>
              <span className="relative block h-2.5 w-4"><i className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-500 ease-silk ${open ? "translate-y-[4px] rotate-45" : ""}`} /><i className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-current transition-transform duration-500 ease-silk ${open ? "-translate-y-[4px] -rotate-45" : ""}`} /></span>{open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div id="menu" data-lenis-prevent initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-night pt-28 text-cream lg:hidden" style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))", backgroundImage: "radial-gradient(80% 50% at 85% 0%, rgba(163,20,47,.45), transparent 70%)" }}>
            <nav aria-label="Mobile" className="gutter flex flex-col">{NAV.map((n, i) => (
              <motion.div key={n.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.18 + i * 0.05, duration: 0.7, ease: [0.22, 0.8, 0.2, 1] }}>
                <Link href={n.href} className="flex items-baseline gap-4 border-b border-cream/12 py-3" aria-current={path === n.href ? "page" : undefined}><span className="eyebrow w-6 text-champagne/70">0{i + 1}</span><span className={`text-[2.6rem] leading-none ${path === n.href ? "serif italic text-[3rem] text-champagne" : "display"}`}>{n.label}</span></Link>
              </motion.div>))}
            </nav>
            <div className="gutter mt-8 flex items-end gap-4">
              <div className="arch relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-maroon"><Image src="/images/looks/indian-bridal-pearl-nail-art.webp" alt="" fill sizes="96px" className="object-cover" /></div>
              <p className="serif text-[1.5rem] italic leading-tight text-champagne">Your nails, your canvas. Designed in 3D, made by hand.</p>
            </div>
            <div className="gutter mt-auto grid grid-cols-2 gap-2 pt-8"><Link href="/book" className="btn gold">Book a visit</Link><a className="btn line" href={whatsappHref({ topic: "chat" })} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />WhatsApp</a></div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
