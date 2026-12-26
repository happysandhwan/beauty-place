"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { COLLECTIONS, type Collection } from "@/data/collections";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { whatsappHref } from "@/lib/whatsappLinks";
import { useNailStore } from "@/store/nailStore";
import { scrollToY } from "@/components/layout/SmoothScroll";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ArchFrame, Flourish } from "./Motifs";

/** one photographed look from the lookbook for each ceremony of an Indian wedding */
const CEREMONIES = [
  { id: "mehendi", name: "Mehendi", line: "Henna afternoons ask for bottle green, banded like stone and traced in gold.", look: "emerald-malachite-nail-art-on-silk" },
  { id: "haldi", name: "Haldi", line: "Turmeric light: tortoiseshell and bare nude, every tip dipped in gold.", look: "amber-tortoiseshell-gold-tipped-nails" },
  { id: "sangeet", name: "Sangeet", line: "A night of music wants a little magnetism: a band of light through rose bronze.", look: "rose-gold-cat-eye-velvet-manicure" },
  { id: "wedding", name: "The wedding", line: "For the pheras: milky nude, pearls and a fine line of gold.", look: "indian-bridal-pearl-nail-art" },
  { id: "reception", name: "Reception", line: "Ruby lacquer, glassy as a jewel, for the first dance.", look: "cherry-glaze-glossy-almond-nails" },
].map((c) => ({ ...c, c: COLLECTIONS.find((x) => x.id === c.look)! }));
const n2 = (i: number) => String(i + 1).padStart(2, "0");

function useOpen() { const r = useRouter(); return (c: Collection) => { useNailStore.getState().load(c.design, c.skin, c.id); r.push("/studio"); }; }

/**
 * The Bridal Edit. On wide screens the section pins and the five ceremonies turn over as you scroll, each one a photograph in the
 * jharokha arch with its look, price and actions. On phones it is a deck of cards to swipe.
 */
export function BridalEdit() {
  const section = useRef<HTMLElement>(null), [i, setI] = useState(0), open = useOpen();
  useEffect(() => {
    let raf = 0;
    const read = () => { raf = 0; const el = section.current; if (!el || innerWidth < 1024) return; const r = el.getBoundingClientRect(), p = Math.min(0.999, Math.max(0, -r.top / (r.height - innerHeight))); setI(Math.floor(p * CEREMONIES.length)); };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  const jump = (k: number) => { const el = section.current; if (!el) return; scrollToY(el.offsetTop + ((k + 0.5) / CEREMONIES.length) * (el.offsetHeight - innerHeight), 1.4); };
  const C = CEREMONIES[i];
  const Intro = (
    <>
      <p className="mb-5 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-ruby"><i className="h-px w-8 bg-ruby/60" />The bridal edit</p>
      <h2 id="bridal-h" className="text-[clamp(3rem,5.6vw,6.4rem)] text-wine">For every<br /><span className="italic text-ruby">ceremony.</span></h2>
      <p className="mt-6 max-w-[26rem] text-[length:var(--text-lede)] leading-snug text-wine/75">Five days, five moods. A look for each one, photographed in the studio, ready to wear as it is or to make your own on the 3D hand.</p>
    </>
  );
  return (
    <section ref={section} id="bridal" aria-labelledby="bridal-h" className="relative z-20 bg-cream text-wine lg:h-[380svh]">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 50% at 70% 40%, rgba(217,190,146,.28), transparent 70%)" }} />

      {/* wide screens: pinned spread */}
      <div className="gutter sticky top-0 hidden h-svh grid-cols-12 items-center gap-6 overflow-hidden pt-[var(--bar)] lg:grid">
        <div className="relative z-10 col-span-4 self-center">
          {Intro}
          <ol className="mt-10 border-t border-wine/15" aria-label="Ceremonies">
            {CEREMONIES.map((c, k) => (
              <li key={c.id} className="border-b border-wine/15"><button aria-current={k === i ? "step" : undefined} onClick={() => jump(k)} className="group flex w-full items-baseline gap-4 py-2.5 text-left">
                <span className="w-6 text-[0.72rem] font-semibold tabular-nums tracking-[0.12em] text-wine/50">{n2(k)}</span>
                <span className={`serif text-[clamp(1.3rem,1.8vw,1.85rem)] leading-none transition-all duration-500 ease-silk ${k === i ? "translate-x-2 italic text-ruby" : "text-wine/55 group-hover:text-wine"}`}>{c.name}</span>
              </button></li>
            ))}
          </ol>
        </div>

        <div className="relative col-span-5 col-start-5 flex h-full items-center justify-center">
          {/* the ceremony's name, set huge and outlined behind the arch */}
          <AnimatePresence mode="popLayout" initial={false}><motion.span key={C.id} aria-hidden initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.9, ease: [0.22, 0.8, 0.2, 1] }} className="serif pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(7rem,15vw,17rem)] italic leading-none text-transparent [-webkit-text-stroke:1px_rgba(163,20,47,.22)]">{C.name.replace("The ", "")}</motion.span></AnimatePresence>
          <div className="relative h-[min(72svh,46rem)] aspect-[4/5]">
            <ArchFrame className="-inset-[14px] h-[calc(100%+28px)] w-[calc(100%+28px)] text-gold" />
            <div className="arch relative h-full w-full overflow-hidden" style={{ background: C.c.backdrop }}>
              <AnimatePresence initial={false}>
                <motion.div key={C.id} initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 0.999 }} transition={{ duration: 1.15, ease: [0.76, 0, 0.24, 1] }} className="absolute inset-0">
                  <motion.div initial={{ scale: 1.18 }} animate={{ scale: 1.04 }} transition={{ duration: 2.2, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-0"><Image src={C.c.image} alt={`${C.c.name} manicure, for the ${C.name.replace("The ", "").toLowerCase()}`} fill sizes="(max-width: 1400px) 40vw, 36rem" className="object-cover" /></motion.div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="relative z-10 col-span-3 self-end pb-[9svh]" aria-live="polite">
          <p className="mb-8 text-right text-[0.78rem] font-semibold tabular-nums tracking-[0.16em] text-wine/55"><span className="text-ruby">{n2(i)}</span> / {n2(CEREMONIES.length - 1)}</p>
          <AnimatePresence mode="wait" initial={false}><motion.div key={C.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: [0.22, 0.8, 0.2, 1] }}>
            <Flourish draw={false} className="mb-4 w-32 text-gold" />
            <p className="text-[0.74rem] font-semibold uppercase tracking-[0.18em] text-wine/55">The look</p>
            <p className="serif mt-1 text-[2.2rem] italic leading-[1.02] text-wine">{C.c.name}</p>
            <p className="mt-3 text-[0.98rem] leading-snug text-wine/75">{C.line}</p>
            <p className="mt-4 text-[0.86rem] tabular-nums text-wine/60">From {inr(estimate(C.c.design).total)} · sample price</p>
          </motion.div></AnimatePresence>
          <div className="mt-6 flex flex-col items-start gap-2">
            <button onClick={() => open(C.c)} className="btn ruby">Design this look <span className="arrow" aria-hidden>↗</span></button>
            <a href={whatsappHref({ look: C.c.id })} target="_blank" rel="noopener noreferrer" className="link gap-2 text-wine"><WhatsAppIcon size={16} />Book it on WhatsApp</a>
          </div>
        </div>
      </div>

      {/* phones: a deck to swipe */}
      <div className="relative py-[clamp(4.5rem,14vw,6rem)] lg:hidden">
        <div className="gutter">{Intro}</div>
        <ul className="no-bar mt-10 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-4 overflow-x-auto px-[var(--gutter)] pb-2" aria-label="Ceremonies">
          {CEREMONIES.map((c, k) => (
            <li key={c.id} className="w-[78vw] max-w-[22rem] shrink-0 snap-start">
              <div className="relative px-2.5 pt-2.5">
                <ArchFrame className="inset-0 h-full w-full text-gold" />
                <div className="arch relative aspect-[4/5] overflow-hidden" style={{ background: c.c.backdrop }}><Image src={c.c.image} alt={`${c.c.name} manicure, for the ${c.name.replace("The ", "").toLowerCase()}`} fill sizes="78vw" className="object-cover" /></div>
              </div>
              <p className="mt-5 flex items-baseline gap-3"><span className="text-[0.72rem] font-semibold tabular-nums tracking-[0.12em] text-ruby">{n2(k)}</span><span className="serif text-[2rem] italic leading-none">{c.name}</span></p>
              <p className="mt-2 text-[0.95rem] leading-snug text-wine/75"><b className="font-semibold text-wine">{c.c.name}.</b> {c.line}</p>
              <p className="mt-2 text-[0.82rem] tabular-nums text-wine/60">From {inr(estimate(c.c.design).total)} · sample price</p>
              <div className="mt-4 flex gap-2"><button onClick={() => open(c.c)} className="btn ruby small flex-1">Design this look</button><a href={whatsappHref({ look: c.c.id })} target="_blank" rel="noopener noreferrer" aria-label={`Book ${c.c.name} on WhatsApp`} className="btn line small !px-4 text-wine"><WhatsAppIcon size={16} /></a></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
