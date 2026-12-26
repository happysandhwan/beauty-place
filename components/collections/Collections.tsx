"use client";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { COLLECTIONS, type Collection } from "@/data/collections";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { useNailStore } from "@/store/nailStore";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Lightbox } from "./Lightbox";
gsap.registerPlugin(ScrollTrigger);

function useTry() { const r = useRouter(); return (c: Collection, to = "/studio") => { useNailStore.getState().load(c.design, c.skin, c.id); r.push(to); }; }
const n2 = (i: number) => String(i + 1).padStart(2, "0");

/**
 * One plate of the lookbook. The photograph opens the fullscreen viewer; on devices that hover,
 * a veil rises from the bottom with the name and both actions.
 */
function Plate({ c, i, aspect, sizes, onOpen, onTry, priority = false, reveal = true, dark = false, arch = false }: { c: Collection; i: number; aspect: string; sizes: string; onOpen: () => void; onTry: () => void; priority?: boolean; reveal?: boolean; dark?: boolean; arch?: boolean }) {
  return (
    <figure className="group relative">
      <div data-reveal={reveal && !arch ? "mask" : undefined} className={`relative overflow-hidden ${arch ? "arch" : "rounded-[2px]"} ${aspect}`} style={{ background: c.backdrop }}>
        <button onClick={onOpen} data-cursor="View" aria-label={`View ${c.name} full screen`} className="absolute inset-0 block">
          <Image src={c.image} alt={`${c.name} manicure`} fill preload={priority} fetchPriority={priority ? "high" : undefined} sizes={sizes} className="object-cover transition-transform duration-[1.6s] ease-silk group-hover:scale-[1.06]" />
        </button>
        {/* hover veil (pointer devices) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-4 bg-gradient-to-t from-ink/80 via-ink/35 to-transparent p-5 pt-24 text-ivory opacity-0 transition-all duration-700 ease-silk group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:hover)]:block">
          <p className="eyebrow opacity-70">{c.ref}</p><p className="serif mt-1 text-[2rem] italic leading-none">{c.name}</p>
          <div className="mt-4 flex flex-wrap gap-2"><button onClick={onTry} className="btn small light">Try this look</button><a href={whatsappHref({ look: c.id })} target="_blank" rel="noopener noreferrer" className="btn small glass !text-ink"><WhatsAppIcon size={15} />Book</a></div>
        </div>
      </div>
      <figcaption className="mt-3 flex items-baseline justify-between gap-3"><span className="flex items-baseline gap-3"><span className={`eyebrow ${dark ? "text-champagne/70" : "text-mute"}`}>{n2(i)}</span><span className={dark ? "serif text-[1.45rem] italic leading-none" : "text-[1.05rem] font-bold tracking-[-0.03em]"}>{c.name}</span></span><span className={`text-[0.8rem] tabular-nums max-sm:hidden ${dark ? "text-cream/50" : "text-mute"}`}>from {inr(estimate(c.design).total)}</span></figcaption>
    </figure>
  );
}

/** how many looks the homepage strip carries (the gallery has them all) */
const STRIP = 9;
/** Homepage: an oversized horizontal showcase. Pinned and driven by scroll on desktop, a swipeable strip on touch. */
export function CollectionStrip() {
  const go = useTry(), [open, setOpen] = useState<number | null>(null), section = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null), word = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const dist = () => Math.max(0, track.current!.scrollWidth - innerWidth);
      const st = { trigger: section.current, start: "top top", end: () => `+=${dist()}`, scrub: 0.8, invalidateOnRefresh: true };
      gsap.to(track.current, { x: () => -dist(), ease: "none", scrollTrigger: { ...st, pin: true, anticipatePin: 1 } });
      gsap.fromTo(word.current, { x: 0 }, { x: () => -dist() * 0.32, ease: "none", scrollTrigger: st });
    });
    return () => mm.revert();
  }, []);
  // plates step up and down the page like a printed spread
  // widths in svh so each plate (4:5) keeps its height in step with the pinned screen
  const SIZE = ["md:w-[50svh] md:self-end", "md:w-[37svh] md:self-start md:mt-[6svh]", "md:w-[44svh] md:self-center", "md:w-[54svh] md:self-end", "md:w-[34svh] md:self-start md:mt-[9svh]", "md:w-[46svh] md:self-center"];
  return (
    <section ref={section} aria-labelledby="col-h" className="grain relative z-20 overflow-hidden bg-night text-cream md:h-svh">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(50% 70% at 30% 60%, rgba(163,20,47,.18), transparent 70%)" }} />
      <span ref={word} aria-hidden className="serif outline-text pointer-events-none absolute left-[18vw] top-1/2 z-0 -translate-y-1/2 whitespace-nowrap text-[clamp(10rem,30vw,32rem)] italic leading-none max-md:hidden">now trending</span>
      <div ref={track} className="no-bar relative z-10 flex h-full items-stretch gap-6 overflow-x-auto px-[var(--gutter)] py-[clamp(4.5rem,9vw,6rem)] max-md:snap-x max-md:snap-mandatory max-md:scroll-px-[var(--gutter)] md:gap-[4vw] md:overflow-visible md:pb-[6svh] md:pt-[calc(var(--bar)+3svh)]">
        <div className="flex w-[78vw] shrink-0 flex-col justify-end max-md:snap-start sm:w-[24rem] md:w-[30vw] md:max-w-[30rem]">
          <p className="mb-5 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-champagne"><i className="h-px w-8 bg-champagne/60" />The lookbook · {COLLECTIONS.length} looks</p>
          <h2 id="col-h" className="text-[length:var(--text-title)]">Now<br /><span className="italic text-champagne">trending.</span></h2>
          <p className="mt-6 max-w-[22rem] text-[length:var(--text-lede)] leading-snug text-cream/75">Photographed in the studio. Try any of them on the 3D hand, or send it to us as it is.</p>
          <Link href="/gallery" className="link mt-4 self-start text-champagne">Open the full gallery</Link>
        </div>
        {COLLECTIONS.slice(0, STRIP).map((c, i) => (
          <div key={c.id} className={`flex w-[74vw] shrink-0 flex-col max-md:snap-start sm:w-[22rem] ${SIZE[i % SIZE.length]}`}>
            <Plate c={c} i={i} dark arch={i % 3 === 1} aspect="aspect-[4/5] w-full" sizes="(max-width: 900px) 76vw, 32vw" reveal={false} onOpen={() => setOpen(i)} onTry={() => go(c)} />
          </div>
        ))}
        <div className="flex w-[60vw] shrink-0 flex-col items-start justify-center max-md:snap-start md:w-[24vw]"><p className="serif text-[clamp(2.2rem,3.6vw,3.6rem)] italic leading-[1.02] text-champagne">Or start from a blank canvas.</p><Link href="/studio" className="btn gold mt-6">Open the studio <span className="arrow" aria-hidden>↗</span></Link></div>
      </div>
      <Lightbox list={COLLECTIONS} index={open} onIndex={setOpen} onTry={(c) => go(c)} />
    </section>
  );
}

/** Gallery page: an editorial sheet, each plate placed differently, with a fullscreen viewer. */
const SPREAD: [string, string][] = [
  ["md:col-span-7", "md:aspect-[4/5]"], ["md:col-span-4 md:col-start-9 md:mt-48", "md:aspect-[3/4]"],
  ["md:col-span-5 md:col-start-2", "md:aspect-[4/5]"], ["md:col-span-5 md:col-start-8 md:mt-28", "md:aspect-[4/5]"],
  ["md:col-span-4", "md:aspect-[3/4]"], ["md:col-span-4 md:mt-36", "md:aspect-[3/4]"], ["md:col-span-4 md:mt-14", "md:aspect-[3/4]"],
  ["md:col-span-7 md:col-start-6", "md:aspect-[5/4]"], ["md:col-span-5", "md:aspect-[4/5]"], ["md:col-span-6 md:col-start-7 md:mt-40", "md:aspect-[4/5]"],
  ["md:col-span-4 md:col-start-2", "md:aspect-[3/4]"], ["md:col-span-6 md:col-start-7 md:mt-24", "md:aspect-[4/5]"],
];
export function CollectionGallery() {
  const go = useTry(), [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="gutter grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-12 md:gap-x-6 md:gap-y-24">
        {COLLECTIONS.map((c, i) => { const [place, aspect] = SPREAD[i % SPREAD.length], wide = i % 3 === 0; return (
          <li key={c.id} className={`${wide ? "col-span-2" : "col-span-1"} ${place}`}>
            <Plate c={c} i={i} aspect={`${wide ? "aspect-[4/5]" : "aspect-[3/4]"} ${aspect}`} priority={i < 2} sizes="(max-width: 768px) 92vw, 55vw" onOpen={() => setOpen(i)} onTry={() => go(c)} />
          </li>
        ); }).flatMap((el, i) => (i === 3 ? [el, <li key="quote" aria-hidden className="col-span-2 py-6 md:col-span-12 md:py-16"><p className="text-center text-[clamp(2.6rem,8vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.06em] text-burgundy">Wear your <span className="serif italic font-normal">mood.</span></p></li>] : [el]))}
      </ul>
      <Lightbox list={COLLECTIONS} index={open} onIndex={setOpen} onTry={(c) => go(c)} />
    </>
  );
}
