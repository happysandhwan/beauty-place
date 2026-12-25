"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { COLLECTIONS } from "@/data/collections";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { whatsappHref } from "@/lib/whatsappLinks";
import { useNailStore } from "@/store/nailStore";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

const Q = [
  { id: "mood", q: "Your mood", a: [["soft", "Soft & quiet"], ["bold", "Bold & glossy"], ["playful", "Playful & painted"], ["glam", "Glam & metallic"]] },
  { id: "length", q: "Your length", a: [["short", "Short"], ["medium", "Medium"], ["long", "Long & statement"]] },
  { id: "when", q: "The occasion", a: [["daily", "Every day"], ["wedding", "A wedding"], ["night", "A night out"]] },
] as const;
type Answers = Partial<Record<(typeof Q)[number]["id"], string>>;
/** how each lookbook photograph answers the three questions */
const TAGS: Record<string, [string[], string, string[]]> = {
  "cherry-glaze-glossy-almond-nails": [["bold"], "long", ["night", "daily"]], "liquid-silver-chrome-nail-artistry": [["glam", "bold"], "long", ["night"]],
  "indian-bridal-pearl-nail-art": [["soft", "glam"], "long", ["wedding"]], "emerald-malachite-nail-art-on-silk": [["bold", "playful"], "long", ["night"]],
  "milky-french-pearl-elegance": [["soft"], "medium", ["daily", "wedding"]], "midnight-orbit-velvet-nails": [["bold"], "long", ["night"]],
  "rose-gold-cat-eye-velvet-manicure": [["glam"], "long", ["night", "wedding"]], "amber-tortoiseshell-gold-tipped-nails": [["glam", "playful"], "long", ["daily"]],
  "cobalt-chinoiserie-porcelain-manicure": [["playful"], "medium", ["daily"]], "lavender-aura-dew-drop-manicure": [["soft", "playful"], "medium", ["daily", "wedding"]],
  "peach-blossom-daisy-nail-art": [["playful", "soft"], "short", ["daily"]], "liquid-silver-chrome-manicure-portrait": [["glam"], "long", ["night"]],
};
const match = (a: Answers) => COLLECTIONS.reduce((best, c) => {
  const [mood, len, when] = TAGS[c.id] ?? [[], "", []];
  const score = (a.mood && mood.includes(a.mood) ? 3 - mood.indexOf(a.mood) * 0.5 : 0) + (a.length === len ? 2 : 0) + (a.when && when.includes(a.when) ? 2 : 0);
  return score > best.score ? { c, score } : best;
}, { c: COLLECTIONS[0], score: -1 }).c;

/** Three quick choices, one recommendation, updated with every tap. */
export function StyleFinder() {
  const [a, setA] = useState<Answers>({}), c = match(a), router = useRouter(), done = Object.keys(a).length;
  const tryIt = () => { useNailStore.getState().load(c.design, c.skin, c.id); router.push("/studio"); };
  return (
    <section aria-labelledby="sf-h" className="relative z-20 bg-shell pad-y">
      <div className="gutter grid gap-12 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-24">
        <div>
          <p data-reveal="text" className="eyebrow mb-5 text-burgundy">Style finder · {done}/3</p>
          <h2 id="sf-h" data-reveal="text" className="text-[length:var(--text-title)] text-burgundy">Find your<br /><span className="italic">signature.</span></h2>
          <div className="mt-12 space-y-9">
            {Q.map((q, k) => (
              <fieldset key={q.id} data-reveal="text" style={{ "--d": `${k * 0.08}s` } as React.CSSProperties}>
                <legend className="mb-3 flex items-baseline gap-3"><span className="eyebrow text-mute">0{k + 1}</span><span className="text-[1.15rem] font-bold tracking-[-0.03em]">{q.q}</span></legend>
                <div className="flex flex-wrap gap-2">{q.a.map(([v, label]) => <button key={v} aria-pressed={a[q.id] === v} onClick={() => setA({ ...a, [q.id]: v })} className="min-h-11 rounded-full px-5 text-[0.92rem] font-semibold shadow-[inset_0_0_0_1px_rgba(89,13,36,.22)] transition-all duration-300 hover:shadow-[inset_0_0_0_1px_rgba(89,13,36,.6)] aria-pressed:bg-burgundy aria-pressed:text-ivory aria-pressed:shadow-none">{label}</button>)}</div>
              </fieldset>
            ))}
          </div>
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start" aria-live="polite">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] shadow-[0_50px_90px_-50px_rgba(89,13,36,.6)]" style={{ background: c.backdrop }}>
            <AnimatePresence initial={false}><motion.div key={c.id} initial={{ clipPath: "inset(0 0 0 100%)" }} animate={{ clipPath: "inset(0 0 0 0%)" }} exit={{ opacity: 0.999 }} transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }} className="absolute inset-0"><Image src={c.image} alt={`${c.name} manicure`} fill sizes="(max-width:1024px) 92vw, 30rem" className="object-cover" /></motion.div></AnimatePresence>
            <span className="eyebrow absolute left-4 top-4 rounded-full bg-ivory/85 px-3 py-1.5 text-burgundy backdrop-blur">{done ? "Your match" : "Our signature"}</span>
          </div>
          <AnimatePresence mode="wait" initial={false}><motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="mt-5">
            <p className="flex items-baseline justify-between gap-4"><span className="serif text-[2.3rem] italic leading-none text-burgundy">{c.name}</span><span className="text-[0.85rem] tabular-nums text-mute">from {inr(estimate(c.design).total)}</span></p>
            <p className="mt-2 text-mute">{c.note}</p>
          </motion.div></AnimatePresence>
          <div className="mt-5 flex flex-wrap gap-2.5"><button onClick={tryIt} className="btn">Try it on the hand <span className="arrow" aria-hidden>↗</span></button><a href={whatsappHref({ look: c.id })} target="_blank" rel="noopener noreferrer" className="btn line text-burgundy"><WhatsAppIcon size={17} />Book this look</a></div>
        </div>
      </div>
    </section>
  );
}
