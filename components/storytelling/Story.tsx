"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { HERO_LOOKS } from "@/data/heroLooks";
import { COLOURS, LENGTHS, LENGTH_CM, LENGTH_LABEL, SHAPES, SHAPE_LABEL } from "@/data/nailOptions";
import { SIGNATURE } from "@/data/nailPresets";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useMedia } from "@/lib/hooks";
import { stage } from "@/lib/stage";
import { ART_STEPS } from "@/lib/storyNails";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";
import { GROUND, SCENES, STOP, buildStory, goTo } from "./timeline";
import { MeasureLine } from "./MeasureLine";
import { scrollToY } from "@/components/layout/SmoothScroll";
import { ArchFrame, Flourish, roman } from "@/components/home/Motifs";

/** a chapter mark set above each story heading: "Chapter I · Shape" */
const Mark = ({ n, children }: { n: number; children: React.ReactNode }) => <span className="mb-5 flex items-center gap-3 font-sans text-[0.74rem] font-semibold uppercase not-italic tracking-[0.2em] text-champagne"><span className="serif text-[1.05rem] normal-case italic tracking-normal">{roman(n)}</span><i className="h-px w-8 bg-champagne/60" />{children}</span>;
const Scene = ({ h, id, label, children }: { h: number; id?: string; label: string; children: React.ReactNode }) => (
  <section id={id} aria-label={label} style={{ height: `${h}lvh` }} className="relative"><div className="sticky top-0 z-20 h-svh overflow-clip">{children}</div></section>
);

export function Story() {
  const root = useRef<HTMLDivElement>(null), tall = useMedia("(max-width: 820px), (max-aspect-ratio: 1/1)"), router = useRouter();
  const { shape, length, art, painted, colour, ready, webgl, set } = useStoryStore();

  useLayoutEffect(() => {
    stage.mode = "story"; const kill = buildStory(root.current!, tall); stage.snap = true;
    return kill;
  }, [tall]);
  // entrance: the type rises by itself in CSS (.rise / .late in globals.css); the hand swings in once the model is ready,
  // and on the first visit only after the page loader lifts, so the entrance is seen rather than played behind it
  const shown = useStoryStore((s) => s.shown);
  useEffect(() => { stage.intro = useStoryStore.getState().ready ? 0.25 : 1; }, []);
  useEffect(() => { if (!ready || !shown) return; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; const t = gsap.to(stage, { intro: 0, duration: calm ? 0 : 2.4, ease: "expo.out" }); return () => { t.kill(); }; }, [ready, shown]);

  const startStudio = () => { useNailStore.getState().load(SIGNATURE); router.push("/studio"); };

  // hero collections: materials crossfade on the hand, the stage tint follows, and the plate and caption change with them
  const [look, setLook] = useState(0), lookRef = useRef(0), auto = useRef(true);
  const pick = (i: number, byUser = true) => {
    if (byUser) auto.current = false; if (i === lookRef.current) return;
    const h = stage.hero, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; gsap.killTweensOf(h, "t");
    Object.assign(h, { from: lookRef.current, to: i, t: 0 }); gsap.to(h, { t: 1, duration: calm ? 0 : 1.5, ease: "power2.inOut" });
    gsap.to("#hero-bg", { backgroundColor: HERO_LOOKS[i].tint, duration: calm ? 0 : 1.4, ease: "power2.inOut" }); lookRef.current = i; setLook(i);
  };
  useEffect(() => {
    Object.assign(stage.hero, { from: 0, to: 0, t: 1 });
    // while the visitor rests at the top, the collections turn over on their own; any choice of theirs stops it
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, id = setInterval(() => { if (auto.current && !calm && !document.hidden && scrollY < 40) pick((lookRef.current + 1) % HERO_LOOKS.length, false); }, 6500);
    // cursor depth: the two headline lines drift against each other, the hand drifts with the camera
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; root.current?.style.setProperty("--mx", String((e.clientX / innerWidth) * 2 - 1)); root.current?.style.setProperty("--my", String((e.clientY / innerHeight) * 2 - 1)); };
    addEventListener("pointermove", move, { passive: true }); return () => { clearInterval(id); removeEventListener("pointermove", move); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const L = HERO_LOOKS[look], depth = (k: number) => ({ transform: `translate3d(calc(var(--mx, 0) * ${k}px), calc(var(--my, 0) * ${k * 0.5}px), 0)`, transition: "transform 1.4s cubic-bezier(.22,.8,.2,1)" });
  const big = "display text-[length:var(--text-scene)]";
  return (
    <div id="story" ref={root}>
      <div id="stage-bg" className="grain fixed inset-0 z-0 h-lvh" style={{ background: GROUND.story }} />
      {/* the look's night tint, warmed by a ruby glow where the hand rests */}
      <div id="hero-bg" className="fixed inset-0 z-0 h-lvh" style={{ backgroundColor: HERO_LOOKS[0].tint, backgroundImage: "radial-gradient(48% 58% at 66% 46%, rgba(163,20,47,.42), rgba(89,13,36,.16) 52%, transparent 74%), radial-gradient(60% 40% at 12% 100%, rgba(217,190,146,.08), transparent 70%)" }} />
      {!webgl && <img src={L.image} alt={`${L.name} nails`} className="fixed bottom-0 right-0 z-[1] h-[58lvh] w-full object-cover object-right md:h-lvh md:w-[62%]" />}

      {/* line one is fixed beneath the 3D canvas so the fingers cross in front of it; line two sits above */}
      <span aria-hidden data-hero="behind" className="gutter display fixed inset-x-0 top-[max(6rem,13svh)] z-[1] block text-[length:var(--text-hero)] text-cream whitespace-nowrap"><span className="block" style={depth(-6)}><span className="rise"><span>Your nails.</span></span></span></span>
      <Scene h={SCENES.hero} label="Introduction">
        <h1 className="sr-only">Your Nails. Your Canvas.</h1><div aria-hidden className="contents">
          <span data-hero="front" className="gutter display absolute inset-x-0 top-[calc(max(6rem,13svh)+0.9*var(--text-hero))] z-20 block text-[length:var(--text-hero)] text-cream whitespace-nowrap"><span className="block" style={depth(9)}><span className="rise two"><span>Your <span className="italic text-champagne">canvas.</span></span></span></span></span>
        </div>
        <p data-hero="meta" className="late gutter absolute inset-x-0 top-[calc(max(6rem,13svh)-2.1rem)] z-20 flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-champagne"><i className="h-px w-8 bg-champagne/70" />Nail atelier · Bridal &amp; couture · Designed in 3D</p>
        {/* wide screens: the look being worn, framed in the arch, with the three looks beneath it (top right, clear of the hand) */}
        <div data-hero="meta" className="late absolute right-[var(--gutter)] top-[calc(var(--bar)+1.6rem)] z-20 hidden w-[15rem] flex-col items-end text-right text-cream lg:flex">
          <div className="relative w-[7.5rem] xl:w-[8.5rem]">
            <ArchFrame className="-inset-[7px] h-[calc(100%+14px)] w-[calc(100%+14px)] text-champagne/55" />
            <div className="arch relative aspect-[4/5] w-full overflow-hidden bg-maroon">
              <AnimatePresence initial={false}><motion.div key={L.id} initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 0.999 }} transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }} className="absolute inset-0"><Image src={L.image} alt={`${L.name} manicure`} fill sizes="140px" className="object-cover" /></motion.div></AnimatePresence>
            </div>
          </div>
          <p className="mb-1 mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-champagne/80">Now wearing</p>
          <ol aria-label="Hero collections" className="w-full">
            {HERO_LOOKS.map((h, i) => <li key={h.id}><button aria-pressed={look === i} onClick={() => pick(i)} className="group flex w-full items-baseline justify-end gap-3 py-1 opacity-45 transition-opacity duration-500 hover:opacity-100 aria-pressed:opacity-100">
              <span className="text-[0.98rem] font-semibold tracking-[-0.01em]">{h.name}</span><span className="relative h-px w-5 self-center bg-current transition-[width] duration-700 ease-silk group-aria-pressed:w-10" /><span className="eyebrow">0{i + 1}</span></button></li>)}
          </ol>
          <p className="serif mt-2 min-h-[2.6em] text-[1.15rem] italic leading-tight text-champagne" aria-live="polite">{L.line}</p>
        </div>
        <div data-hero="meta" className="gutter absolute inset-x-0 bottom-0 z-20 pb-[max(1.4rem,env(safe-area-inset-bottom))] md:pb-9">
          <div className="late flex items-end justify-between gap-8 text-cream max-md:flex-col max-md:items-stretch max-md:gap-5">
            <div className="max-md:order-2"><Flourish draw={false} className="mb-4 w-40 text-champagne/80 max-md:hidden" /><p className="mb-6 max-w-[22rem] text-[length:var(--text-lede)] leading-snug text-cream/80 max-md:hidden">Shape, colour, art and adornment, chosen by you on a living hand. Then made by ours.</p>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-1"><Link href="/studio" className="btn gold max-md:w-full">Design your nails <span className="arrow" aria-hidden>↗</span></Link><button onClick={() => { const b = document.getElementById("bridal"); if (b) scrollToY(b.offsetTop, 2.2); }} className="link text-champagne max-md:hidden">The bridal edit ↓</button></div></div>
            {/* phones: the three looks as chips above the button */}
            <ol className="grid grid-cols-3 gap-1.5 max-md:order-1 md:w-[26rem] lg:hidden" aria-label="Hero collections">
              {HERO_LOOKS.map((h, i) => <li key={h.id}><button aria-pressed={look === i} onClick={() => pick(i)} className="w-full rounded-full px-3 py-2 text-[0.78rem] font-semibold leading-tight shadow-[inset_0_0_0_1px_rgba(217,190,146,.3)] transition-colors aria-pressed:bg-champagne aria-pressed:text-night">{h.name}</button></li>)}
            </ol>
          </div>
        </div>
      </Scene>

      <Scene h={SCENES.shape} label="Find your shape">
        <h2 data-panel="shape" className={`${big} gutter absolute top-[13svh] z-20 text-cream md:top-auto md:bottom-[11svh]`}><Mark n={1}>The shape</Mark>Every detail<br /><span className="italic text-champagne">begins with shape.</span></h2>
        <ul data-panel="shape" className="no-bar gutter absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 flex gap-1 overflow-x-auto md:inset-x-auto md:bottom-auto md:right-0 md:top-1/2 md:-translate-y-1/2 md:flex-col">
          {SHAPES.map((s, i) => <li key={s}><button aria-pressed={shape === i} onClick={() => { set({ pickShape: s }); goTo(STOP.shape(i)); }} className="group flex min-h-[3.4rem] items-center gap-4 text-cream opacity-50 transition-opacity duration-300 hover:opacity-100 aria-pressed:text-champagne aria-pressed:opacity-100 max-md:w-[4.6rem] max-md:flex-col max-md:gap-1 md:justify-end md:w-full"><span className="display hidden text-[1.7rem] md:block group-aria-pressed:italic">{SHAPE_LABEL[s]}</span><NailGlyph shape={s} length="long" box={50} fill={shape === i ? "#d9be92" : "none"} className="h-14 w-7" /><span className="text-[0.8rem] font-medium md:hidden">{SHAPE_LABEL[s]}</span></button></li>)}
        </ul>
      </Scene>

      <Scene h={SCENES.length} label="The perfect length">
        <h2 data-panel="length" className={`${big} gutter absolute top-[13svh] z-20 max-w-[8.5em] text-cream`}><Mark n={2}>The length</Mark>Made to <span className="italic text-champagne">your measure.</span></h2>
        <MeasureLine />
        <ul data-panel="length" className="gutter absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-0 z-20 w-full text-cream md:bottom-[10svh] md:w-[27rem]">
          {[...LENGTHS].reverse().map((l) => { const i = LENGTHS.indexOf(l), on = length === i; return (
            <li key={l}><button aria-pressed={on} onClick={() => { set({ pickLength: l }); goTo(STOP.length(i)); }} className="group flex min-h-11 w-full items-center gap-4 text-left"><span className={`w-24 text-[0.98rem] transition-all duration-300 ${on ? "font-bold" : "opacity-65 group-hover:opacity-100"}`}>{LENGTH_LABEL[l]}</span><span className="h-px flex-1"><span className={`block transition-all duration-500 ${on ? "h-[3px] -translate-y-px bg-champagne" : "h-px bg-cream/35"}`} style={{ width: `${18 + (LENGTH_CM[l] / LENGTH_CM.xl) * 82}%` }} /></span></button></li>); })}
        </ul>
      </Scene>

      <Scene h={SCENES.colour} label="Colour story">
        <h2 data-panel="colour" className={`${big} gutter absolute top-[13svh] z-20 text-cream`}><Mark n={3}>The colour</Mark>Colour<br /><span className="italic text-champagne">your mood.</span></h2>
        <div data-panel="colour" className="absolute inset-x-0 bottom-[max(1.4rem,env(safe-area-inset-bottom))] z-20 md:bottom-[6svh]">
          <p className="gutter display mb-3 text-[1.7rem] italic text-champagne md:text-[2.2rem]" aria-live="polite">{COLOURS.find((c) => c.hex === colour)?.name}</p>
          <ul className="no-bar gutter flex gap-1 overflow-x-auto md:grid md:w-fit md:grid-cols-5 md:gap-x-3 md:gap-y-1">
            {COLOURS.map((c) => <li key={c.hex}><button aria-label={c.name} aria-pressed={colour === c.hex} onClick={() => { set({ colour: c.hex }); if (painted < 5) goTo(STOP.painted); }} className="group block px-1.5 pt-3"><NailGlyph shape="almond" length="long" fill={c.hex} gloss className="h-[4.6rem] w-10 origin-bottom transition-transform duration-500 ease-silk group-hover:-translate-y-1.5 group-aria-pressed:-translate-y-3 md:h-[5.4rem] md:w-12" /></button></li>)}
          </ul>
        </div>
      </Scene>

      <Scene h={SCENES.art} label="Art in the details">
        <h2 data-panel="art" className="gutter display absolute top-[12svh] z-20 text-[clamp(2rem,3.6vw,3.9rem)] text-cream"><Mark n={4}>The art</Mark>The little things<br /><span className="italic text-champagne">make it yours.</span></h2>
        <ol data-panel="art" className="no-bar gutter absolute inset-x-0 bottom-[max(1.6rem,env(safe-area-inset-bottom))] z-20 flex items-baseline gap-6 overflow-x-auto md:inset-x-auto md:bottom-[7svh] md:left-0 md:block" ref={(el) => { const c = el?.children[art - 1] as HTMLElement | undefined; if (el && c && el.scrollWidth > el.clientWidth) el.scrollTo({ left: c.offsetLeft - 18, behavior: "smooth" }); }}>
          {ART_STEPS.map((a, i) => { const on = art === i + 1; return <li key={a} className="shrink-0"><button aria-pressed={on} onClick={() => goTo(STOP.art(i))} className={`display min-h-11 whitespace-nowrap text-left transition-all duration-500 ease-silk md:min-h-0 ${on ? "py-1 text-[2.3rem] italic text-champagne md:text-[3.6rem]" : "py-1.5 text-[1.35rem] text-cream opacity-55 hover:opacity-100 md:text-[1.45rem]"}`}>{a}</button></li>; })}
        </ol>
      </Scene>

      <Scene h={SCENES.final} label="Final reveal">
        <div className="gutter absolute inset-x-0 top-[12svh] z-20 text-center text-cream"><h2 data-panel="final" className={big}><span className="flex justify-center"><Mark n={5}>The reveal</Mark></span>Beautifully <span className="italic text-champagne">yours.</span></h2></div>
        <div className="gutter absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 bg-gradient-to-t from-night via-night/75 to-transparent pb-[max(2rem,env(safe-area-inset-bottom))] pt-28 text-cream md:pb-12">
          <div data-panel="final"><Flourish draw={false} className="w-44 text-champagne/80" /></div>
          <p data-panel="final" className="text-[length:var(--text-lede)] text-cream/85">Your signature look starts here.</p><div data-panel="final"><div className="flex flex-wrap items-center justify-center gap-x-7"><button onClick={startStudio} className="btn gold">Create your own design <span className="arrow" aria-hidden>↗</span></button><Link href="/gallery" className="link text-champagne">Browse the lookbook</Link></div></div>
        </div>
      </Scene>
    </div>
  );
}
