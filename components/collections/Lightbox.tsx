"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { Collection } from "@/data/collections";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { whatsappHref } from "@/lib/whatsappLinks";
import { lockScroll } from "@/components/layout/SmoothScroll";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

/** Fullscreen lookbook viewer: arrows, keys or a swipe to move; Try and Book on every plate. */
export function Lightbox({ list, index, onIndex, onTry }: { list: Collection[]; index: number | null; onIndex: (i: number | null) => void; onTry: (c: Collection) => void }) {
  const open = index !== null, c = open ? list[index] : null, closeBtn = useRef<HTMLButtonElement>(null), opener = useRef<Element | null>(null);
  const step = (d: number) => index !== null && onIndex((index + d + list.length) % list.length);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement; lockScroll(true); closeBtn.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onIndex(null); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); lockScroll(false); (opener.current as HTMLElement | null)?.focus?.(); };
  }, [open, index]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AnimatePresence>
      {c && (
        <motion.div role="dialog" aria-modal aria-label={`${c.name}, look ${index! + 1} of ${list.length}`} data-lenis-prevent initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[80] grid bg-ink text-ivory lg:grid-cols-[1fr_26rem]" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
          <div className="relative min-h-0 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={c.id} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.35} onDragEnd={(_, i) => { if (i.offset.x < -70) step(1); else if (i.offset.x > 70) step(-1); }}
                initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing">
                <Image src={c.image} alt={`${c.name} manicure`} fill loading="eager" sizes="(max-width:1024px) 100vw, 70vw" className="pointer-events-none select-none object-contain p-4 pt-16 lg:p-10" />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3 lg:bottom-8">
              <button onClick={() => step(-1)} aria-label="Previous look" className="grid size-12 place-items-center rounded-full bg-ivory/10 backdrop-blur transition-colors hover:bg-ivory/20"><ArrowLeft size={18} strokeWidth={1.5} /></button>
              <span className="eyebrow w-16 text-center tabular-nums">{String(index! + 1).padStart(2, "0")} / {list.length}</span>
              <button onClick={() => step(1)} aria-label="Next look" className="grid size-12 place-items-center rounded-full bg-ivory/10 backdrop-blur transition-colors hover:bg-ivory/20"><ArrowRight size={18} strokeWidth={1.5} /></button>
            </div>
          </div>
          <aside className="flex flex-col justify-end gap-5 border-ivory/10 p-6 max-lg:pt-2 lg:border-l lg:p-10">
            <AnimatePresence mode="wait" initial={false}><motion.div key={c.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4 }}>
              <p className="eyebrow text-blush">{c.ref}</p>
              <h2 className="mt-3 text-[clamp(2.4rem,4vw,3.6rem)]"><span className="italic">{c.name}</span></h2>
              <p className="mt-3 max-w-[22rem] text-ivory/75">{c.note}</p>
              <p className="mt-4 text-[0.9rem] text-ivory/60">From {inr(estimate(c.design).total)} · sample prices</p>
            </motion.div></AnimatePresence>
            <div className="flex flex-wrap gap-2.5"><button className="btn light" onClick={() => onTry(c)}>Try this look <span className="arrow" aria-hidden>↗</span></button><a className="btn line" href={whatsappHref({ look: c.id })} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />Book on WhatsApp</a></div>
          </aside>
          <button ref={closeBtn} onClick={() => onIndex(null)} aria-label="Close" className="absolute right-[var(--gutter)] top-[calc(1rem+env(safe-area-inset-top))] grid size-12 place-items-center rounded-full bg-ivory/10 backdrop-blur transition-colors hover:bg-ivory/20"><X size={20} strokeWidth={1.5} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
