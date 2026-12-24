"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { REVIEWS, REVIEWS_ARE_SAMPLES } from "@/data/reviews";
export function Reviews() {
  const [i, setI] = useState(0), r = REVIEWS[i];
  return (
    <section aria-label="Client reviews" className="relative z-20 bg-blush pad-y"><div className="gutter">
      <div className="grid gap-10 md:grid-cols-12"><div className="relative aspect-square max-w-[17rem] overflow-hidden md:col-span-3"><AnimatePresence initial={false}><motion.div key={i} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "-35%" }} transition={{ duration: 0.75, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-0"><Image src={r.image} alt="" fill sizes="17rem" className="object-cover object-top" /></motion.div></AnimatePresence></div>
        <div className="md:col-span-9" aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.blockquote key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4 }}><p className="display min-h-[3.1em] text-[clamp(2rem,4.5vw,4.6rem)] leading-[1.04] text-burgundy">{r.text}</p><footer className="mt-6 font-medium">{r.name}</footer></motion.blockquote></AnimatePresence></div></div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4"><div className="flex gap-3">{REVIEWS.map((_, k) => <button key={k} aria-label={`Show review ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} className="group grid h-11 w-14 place-items-center"><i className="h-px w-full bg-burgundy/40 transition-all group-aria-[current=true]:h-[3px] group-aria-[current=true]:bg-burgundy" /></button>)}</div>{REVIEWS_ARE_SAMPLES && <p className="text-[0.92rem]">Sample layout. Real client reviews will appear here.</p>}</div>
    </div></section>
  );
}
