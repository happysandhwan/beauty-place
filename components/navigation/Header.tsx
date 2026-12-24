"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { NAV, SALON } from "@/data/salonConfig";

export function Header() {
  const path = usePathname(), [open, setOpen] = useState(false), [solid, setSolid] = useState(false), [dark, setDark] = useState(false), studio = path.startsWith("/studio");
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const f = () => {
      const story = document.getElementById("story"), end = story ? story.offsetTop + story.offsetHeight - 80 : 8, y = scrollY;
      setSolid(y > end); setDark(Boolean(story) && y < end && y > story!.offsetHeight * 0.865);
    };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const ink = open || dark ? "text-ivory" : "text-ink";
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${ink} ${solid && !open && !studio ? "bg-ivory" : ""}`} style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="gutter grid h-[var(--bar)] grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="display justify-self-start text-[1.55rem] leading-none tracking-[-0.03em]" aria-label="Beauty Place, home">Beauty <span className="italic">Place</span></Link>
          <nav aria-label="Main" className="hidden gap-8 text-[0.94rem] font-medium lg:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined} className="py-3 underline-offset-[7px] hover:underline aria-[current=page]:underline">{n.label}</Link>)}
          </nav>
          <div className="flex items-center gap-1 justify-self-end">
            {!studio && <Link href="/book" className={`btn small max-lg:!hidden ${dark ? "light" : ""}`}>Book Appointment</Link>}
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} className="-mr-3 grid size-12 place-items-center lg:hidden">{open ? <X strokeWidth={1.4} /> : <Menu strokeWidth={1.4} />}</button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div id="menu" data-lenis-prevent initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.55, ease: [0.22, 0.8, 0.2, 1] }} className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-burgundy pt-28 text-ivory lg:hidden" style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
            <nav aria-label="Mobile" className="gutter flex flex-col">{NAV.map((n) => <Link key={n.href} href={n.href} className="display py-2.5 text-[2.9rem] aria-[current=page]:italic" aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>)}</nav>
            <div className="gutter"><Link href="/book" className="btn light w-full">Book Appointment</Link>{SALON.phone && <a className="link mt-4" href={`tel:${SALON.phone}`}>{SALON.phone}</a>}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
