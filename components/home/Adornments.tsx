"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { COLLECTIONS } from "@/data/collections";
import { PRICING, inr } from "@/data/pricing";
import { FINGERS, type Accessory, type Finish } from "@/data/nailOptions";
import { useNailStore } from "@/store/nailStore";

type Item = { id: string; name: string; note: string; look: string; focus: string; zoom: number } & ({ accessory: Accessory } | { finish: Finish });
/** each adornment shown in close-up on one of the studio's photographs that actually wears it */
const ITEMS: Item[] = [
  { id: "pearls", name: "Pearls", note: "Seed pearls set along the cuticle, or a single one as a full stop.", look: "indian-bridal-pearl-nail-art", focus: "47% 60%", zoom: 2.1, accessory: "pearls" },
  { id: "crystals", name: "Crystals", note: "One dew drop, or a whole constellation catching the light.", look: "lavender-aura-dew-drop-manicure", focus: "60% 52%", zoom: 2.3, accessory: "rhinestones" },
  { id: "foil", name: "Gold foil", note: "Leaf gold laid into the colour and sealed under gloss.", look: "emerald-malachite-nail-art-on-silk", focus: "66% 64%", zoom: 2.1, accessory: "foil" },
  { id: "charms", name: "Charms", note: "Tiny metal stars and studs, set where you want them.", look: "midnight-orbit-velvet-nails", focus: "42% 58%", zoom: 2.2, accessory: "charms" },
  { id: "chrome", name: "Chrome", note: "A mirror finish, buffed on as a fine powder.", look: "liquid-silver-chrome-nail-artistry", focus: "40% 44%", zoom: 1.9, finish: "chrome" },
  { id: "cateye", name: "Cat eye", note: "A magnetic band of light that moves as your hand does.", look: "rose-gold-cat-eye-velvet-manicure", focus: "46% 46%", zoom: 1.9, finish: "cateye" },
].map((x) => x as Item);
const price = (x: Item) => ("accessory" in x ? `+${inr(PRICING.accessory[x.accessory] ?? 0)} a nail` : `+${inr(PRICING.finish[x.finish] ?? 0)} a set`);
/** the loupe's 72 ticks, rounded so the server and the browser print identical coordinates */
const r2 = (v: number) => Math.round(v * 100) / 100;
const TICKS = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, r1 = i % 6 ? 94.5 : 92.5; return [r2(100 + Math.cos(a) * r1), r2(100 + Math.sin(a) * r1), r2(100 + Math.cos(a) * 97), r2(100 + Math.sin(a) * 97)]; });
/** accessories go on the accent nails, finishes on all five; everything else the customer chose is kept */
const ACCENT = ["index", "ring"] as const;
const what = (x: Item) => ("accessory" in x ? `Adds ${x.name.toLowerCase()} to your index and ring nails` : `Gives all five nails the ${x.name.toLowerCase()} finish`);

/**
 * Adornments: the jewellery of the hand. A jeweller's loupe shows each one close up on a real photograph; choosing one adds it to
 * the customer's own design in the studio (it does not replace what they have already chosen).
 */
export function Adornments() {
  const [k, setK] = useState(0), x = ITEMS[k], c = COLLECTIONS.find((l) => l.id === x.look)!, router = useRouter();
  const add = (it: Item) => {
    const s = useNailStore.getState();
    if ("accessory" in it) s.patchFingers(ACCENT, { accessory: it.accessory }, "accessory"); else s.patchFingers(FINGERS, { finish: it.finish }, "finish");
    router.push("/studio");
  };
  const Loupe = (
    <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
      {/* the loupe's ring, with fine ticks like a jeweller's lens */}
      <svg aria-hidden viewBox="0 0 200 200" className="absolute -inset-[6%] h-[112%] w-[112%] text-champagne/50">
        <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeWidth=".4" />
        {TICKS.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth=".4" />)}
      </svg>
      <div className="absolute inset-0 overflow-hidden rounded-full shadow-[0_60px_120px_-40px_rgba(163,20,47,.55)]" style={{ background: c.backdrop }}>
        <AnimatePresence initial={false}>
          <motion.div key={x.id} initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-0">
            <Image src={c.image} alt={`${x.name} in close-up, on the ${c.name} look`} fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" style={{ transform: `scale(${x.zoom})`, transformOrigin: x.focus }} />
          </motion.div>
        </AnimatePresence>
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_80px_rgba(19,3,10,.55)]" />
      </div>
      <p className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-cream/55">In close-up · <span className="serif text-[0.95rem] normal-case italic tracking-normal text-champagne">{c.name}</span></p>
    </div>
  );
  return (
    <section aria-labelledby="ad-h" className="grain relative z-20 overflow-hidden bg-night pad-y text-cream">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(45% 55% at 72% 50%, rgba(163,20,47,.22), transparent 70%)" }} />
      <div className="gutter relative grid items-center gap-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <p className="mb-5 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-champagne"><i className="h-px w-8 bg-champagne/60" />Adornments &amp; finishes</p>
          <h2 id="ad-h" className="text-[length:var(--text-title)]">The jewellery<br /><span className="italic text-champagne">of the hand.</span></h2>
          <div className="mt-12 lg:hidden">{Loupe}</div>
          <ul className="mt-16 border-t border-cream/12 lg:mt-12">
            {ITEMS.map((it, i) => { const on = i === k; return (
              <li key={it.id} className="border-b border-cream/12">
                <button aria-expanded={on} onClick={() => setK(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setK(i)} className="group flex w-full items-baseline gap-4 py-4 text-left">
                  <span className="w-6 text-[0.72rem] font-semibold tabular-nums tracking-[0.12em] text-cream/40">{String(i + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 text-[clamp(1.6rem,2.6vw,2.6rem)] leading-none tracking-[-0.03em] transition-colors duration-500 ${on ? "serif italic text-champagne" : "display text-cream/70 group-hover:text-cream"}`}>{it.name}</span>
                  <span className="text-[0.82rem] tabular-nums text-cream/55">{price(it)}</span>
                </button>
                <AnimatePresence initial={false}>{on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 0.8, 0.2, 1] }} className="overflow-hidden">
                  <div className="flex flex-wrap items-end justify-between gap-4 pb-5 pl-10"><p className="max-w-[22rem] text-[0.98rem] leading-snug text-cream/75">{it.note}<span className="mt-1 block text-[0.8rem] text-cream/45">{what(it)}. Everything else you chose stays.</span></p><button onClick={() => add(it)} className="btn small gold">Add to my design <span className="arrow" aria-hidden>↗</span></button></div>
                </motion.div>}</AnimatePresence>
              </li>); })}
          </ul>
        </div>
        <div className="hidden lg:col-span-6 lg:col-start-7 lg:block">{Loupe}</div>
      </div>
    </section>
  );
}
