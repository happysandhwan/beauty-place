"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { SERVICES } from "@/data/services";
import { inr } from "@/data/pricing";
import { useBookingStore } from "@/store/bookingStore";
export function ServiceMenu({ limit, heading = true, cream = false }: { limit?: number; heading?: boolean; cream?: boolean }) {
  const [open, setOpen] = useState<string | null>(SERVICES[0].id), list = limit ? SERVICES.slice(0, limit) : SERVICES, active = SERVICES.find((s) => s.id === open) ?? SERVICES[0];
  return (
    <section aria-label="Services" className={`relative z-20 pad-y ${cream ? "bg-cream" : "bg-ivory"}`}><div className="gutter grid gap-10 lg:grid-cols-[1fr_minmax(0,24rem)] lg:gap-24">
      <div>{heading && <><p data-reveal="text" className="eyebrow mb-5 text-burgundy">Services · sample prices</p><h2 data-reveal="text" className="mb-12 text-[length:var(--text-title)] text-burgundy">Made by<br /><span className="italic">hand.</span></h2></>}
        <ul className="border-t border-ink/15">{list.map((s, i) => { const on = open === s.id; return (
          <li key={s.id} className="border-b border-ink/15"><h3 className="tracking-normal"><button aria-expanded={on} aria-controls={`s-${s.id}`} onClick={() => setOpen(on ? null : s.id)} className="group flex w-full items-center gap-4 py-5 text-left md:py-6"><span className="eyebrow w-7 shrink-0 self-center text-mute">0{i + 1}</span><span className={`flex-1 text-[clamp(1.75rem,3.3vw,3.1rem)] leading-none tracking-[-0.02em] transition-[font-style] ${on ? "italic text-burgundy" : ""}`}>{s.name}</span><span className="font-sans text-[1rem] tabular-nums max-sm:hidden">{s.price ? `${inr(s.price)}${s.unit ? ` ${s.unit}` : ""}` : "On consultation"}</span><Plus strokeWidth={1.2} className={`shrink-0 transition-transform duration-500 ease-silk ${on ? "rotate-45" : ""}`} /></button></h3>
            <AnimatePresence initial={false}>{on && <motion.div id={`s-${s.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 0.8, 0.2, 1] }} className="overflow-hidden"><div className="flex flex-wrap items-end justify-between gap-5 pb-7"><div className="max-w-[34rem]"><p className="text-[1.08rem]">{s.description}</p><p className="mt-2 text-[0.95rem] text-mute">About {s.minutes} minutes<span className="sm:hidden">, {s.price ? `${inr(s.price)}${s.unit ? ` ${s.unit}` : ""}` : "price on consultation"}</span></p></div><Link href="/book" onClick={() => useBookingStore.getState().set({ service: s.id, step: 1 })} className="btn small line">Book this service</Link></div></motion.div>}</AnimatePresence></li>); })}</ul>
        <p className="mt-5 text-[0.92rem] text-mute">Sample prices and times, to be confirmed by the salon.</p>{limit && <Link href="/services" className="link mt-3">See the full menu</Link>}</div>
      <div className="sticky top-28 hidden aspect-[4/5] self-start overflow-hidden rounded-[2px] bg-shell shadow-[0_50px_90px_-50px_rgba(89,13,36,.55)] lg:block"><AnimatePresence mode="popLayout"><motion.div key={active.image} initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 0.99 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-0"><Image src={active.image} alt="" fill sizes="24rem" className="object-cover" /></motion.div></AnimatePresence></div>
    </div></section>
  );
}
