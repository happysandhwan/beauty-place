"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowDown } from "lucide-react";
import { COLOURS, LENGTHS, LENGTH_CM, LENGTH_LABEL, SHAPES, SHAPE_LABEL } from "@/data/nailOptions";
import { SIGNATURE } from "@/data/nailPresets";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useMedia } from "@/lib/hooks";
import { stage } from "@/lib/stage";
import { ART_STEPS } from "@/lib/storyNails";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";
import { SCENES, STOP, buildStory, goTo } from "./timeline";
import { MeasureLine } from "./MeasureLine";

const Scene = ({ h, id, label, children }: { h: number; id?: string; label: string; children: React.ReactNode }) => (
  <section id={id} aria-label={label} style={{ height: `${h}lvh` }} className="relative"><div className="sticky top-0 z-20 h-svh overflow-clip">{children}</div></section>
);

export function Story() {
  const root = useRef<HTMLDivElement>(null), tall = useMedia("(max-width: 820px), (max-aspect-ratio: 1/1)"), router = useRouter(), [go, setGo] = useState(false);
  const { shape, length, art, painted, colour, ready, webgl, set } = useStoryStore();

  useLayoutEffect(() => {
    stage.mode = "story"; const kill = buildStory(root.current!, tall); stage.snap = true;
    return kill;
  }, [tall]);
  // entrance: type rises, the hand swings in, light crosses the nails. The copy never waits longer than 1.2s for the model.
  useEffect(() => { stage.intro = useStoryStore.getState().ready ? 0.25 : 1; const t = setTimeout(() => setGo(true), 1200); return () => clearTimeout(t); }, []);
  useEffect(() => { if (!ready) return; setGo(true); const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; const t = gsap.to(stage, { intro: 0, duration: calm ? 0 : 2.4, ease: "expo.out" }); return () => { t.kill(); }; }, [ready]);

  const startStudio = () => { useNailStore.getState().load(SIGNATURE); router.push("/studio"); };
  const big = "display text-[length:var(--text-scene)]";
  return (
    <div id="story" ref={root} className={go ? "go" : ""}>
      <div id="stage-bg" className="fixed inset-0 z-0 h-lvh" style={{ background: "#1A0409" }} />
      {!webgl && <img src="/images/looks/cherry-chrome-waves-on-blush.webp" alt="Cherry red almond nails with silver chrome waves" className="fixed bottom-0 right-0 z-[1] h-[60lvh] w-full object-cover object-right md:h-lvh md:w-2/3" />}

      {/* line one is fixed beneath the 3D canvas so the fingers cross in front of it; line two sits above */}
      <span aria-hidden data-hero="behind" className="gutter display fixed inset-x-0 top-[max(5.4rem,12svh)] z-[1] block text-[length:var(--text-hero)] text-burgundy whitespace-nowrap"><span className="rise"><span>Your nails.</span></span></span>
      <Scene h={SCENES.hero} label="Introduction">
        <h1 className="sr-only">Your Nails. Your Canvas.</h1><div aria-hidden className="contents">
          <span data-hero="front" className="gutter display absolute inset-x-0 top-[calc(max(5.4rem,12svh)+0.94*var(--text-hero))] z-20 block text-[length:var(--text-hero)] text-burgundy whitespace-nowrap"><span className="rise two"><span>Your <span className="italic">canvas.</span></span></span></span>
        </div>
        <div data-hero="meta" className="gutter absolute inset-x-0 bottom-0 z-20 pb-[max(1.6rem,env(safe-area-inset-bottom))] md:pb-10">
          <div className="late flex items-end justify-between gap-8">
            <div className="max-md:w-full"><p className="mb-5 max-w-[19rem] text-[length:var(--text-lede)] leading-snug max-md:max-w-[13rem]">Discover nail artistry designed around you.</p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-1"><Link href="/studio" className="btn">Design your nails <span aria-hidden>↗</span></Link><Link href="/gallery" className="link">Explore Collections</Link></div></div>
            <button onClick={() => goTo(STOP.shape(0), 2)} className="flex min-h-11 items-center gap-2 text-[0.92rem] font-medium max-md:hidden">Scroll to begin <ArrowDown size={17} strokeWidth={1.5} /></button>
          </div>
        </div>
      </Scene>

      <Scene h={SCENES.shape} label="Find your shape">
        <h2 data-panel="shape" className={`${big} gutter absolute top-[13svh] z-20 text-burgundy md:top-auto md:bottom-[11svh]`}>Every detail<br /><span className="italic">begins with shape.</span></h2>
        <ul data-panel="shape" className="no-bar gutter absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 flex gap-1 overflow-x-auto md:inset-x-auto md:bottom-auto md:right-0 md:top-1/2 md:-translate-y-1/2 md:flex-col">
          {SHAPES.map((s, i) => <li key={s}><button aria-pressed={shape === i} onClick={() => { set({ pickShape: s }); goTo(STOP.shape(i)); }} className="group flex min-h-[3.4rem] items-center gap-4 opacity-55 transition-opacity duration-300 hover:opacity-100 aria-pressed:opacity-100 max-md:w-[4.6rem] max-md:flex-col max-md:gap-1 md:justify-end md:w-full"><span className="display hidden text-[1.7rem] md:block group-aria-pressed:italic">{SHAPE_LABEL[s]}</span><NailGlyph shape={s} length="long" box={50} fill={shape === i ? "#f4c6cd" : "none"} className="h-14 w-7" /><span className="text-[0.8rem] font-medium md:hidden">{SHAPE_LABEL[s]}</span></button></li>)}
        </ul>
      </Scene>

      <Scene h={SCENES.length} label="The perfect length">
        <h2 data-panel="length" className={`${big} gutter absolute top-[13svh] z-20 max-w-[8.5em] text-burgundy`}>Made to <span className="italic">your measure.</span></h2>
        <MeasureLine />
        <ul data-panel="length" className="gutter absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-0 z-20 w-full md:bottom-[10svh] md:w-[27rem]">
          {[...LENGTHS].reverse().map((l) => { const i = LENGTHS.indexOf(l), on = length === i; return (
            <li key={l}><button aria-pressed={on} onClick={() => { set({ pickLength: l }); goTo(STOP.length(i)); }} className="group flex min-h-11 w-full items-center gap-4 text-left"><span className={`w-24 text-[0.98rem] transition-all duration-300 ${on ? "font-bold" : "opacity-65 group-hover:opacity-100"}`}>{LENGTH_LABEL[l]}</span><span className="h-px flex-1"><span className={`block transition-all duration-500 ${on ? "h-[3px] -translate-y-px bg-burgundy" : "h-px bg-ink/45"}`} style={{ width: `${18 + (LENGTH_CM[l] / LENGTH_CM.xl) * 82}%` }} /></span></button></li>); })}
        </ul>
      </Scene>

      <Scene h={SCENES.colour} label="Colour story">
        <h2 data-panel="colour" className={`${big} gutter absolute top-[13svh] z-20 text-burgundy`}>Colour<br /><span className="italic">your mood.</span></h2>
        <div data-panel="colour" className="absolute inset-x-0 bottom-[max(1.4rem,env(safe-area-inset-bottom))] z-20 md:bottom-[6svh]">
          <p className="gutter display mb-3 text-[1.7rem] italic md:text-[2.2rem]" aria-live="polite">{COLOURS.find((c) => c.hex === colour)?.name}</p>
          <ul className="no-bar gutter flex gap-1 overflow-x-auto md:grid md:w-fit md:grid-cols-5 md:gap-x-3 md:gap-y-1">
            {COLOURS.map((c) => <li key={c.hex}><button aria-label={c.name} aria-pressed={colour === c.hex} onClick={() => { set({ colour: c.hex }); if (painted < 5) goTo(STOP.painted); }} className="group block px-1.5 pt-3"><NailGlyph shape="almond" length="long" fill={c.hex} gloss className="h-[4.6rem] w-10 origin-bottom transition-transform duration-500 ease-silk group-hover:-translate-y-1.5 group-aria-pressed:-translate-y-3 md:h-[5.4rem] md:w-12" /></button></li>)}
          </ul>
        </div>
      </Scene>

      <Scene h={SCENES.art} label="Art in the details">
        <h2 data-panel="art" className="gutter display absolute top-[12svh] z-20 text-[clamp(2rem,3.6vw,3.9rem)] text-burgundy">The little things<br /><span className="italic">make it yours.</span></h2>
        <ol data-panel="art" className="no-bar gutter absolute inset-x-0 bottom-[max(1.6rem,env(safe-area-inset-bottom))] z-20 flex items-baseline gap-6 overflow-x-auto md:inset-x-auto md:bottom-[7svh] md:left-0 md:block" ref={(el) => { const c = el?.children[art - 1] as HTMLElement | undefined; if (el && c && el.scrollWidth > el.clientWidth) el.scrollTo({ left: c.offsetLeft - 18, behavior: "smooth" }); }}>
          {ART_STEPS.map((a, i) => { const on = art === i + 1; return <li key={a} className="shrink-0"><button aria-pressed={on} onClick={() => goTo(STOP.art(i))} className={`display min-h-11 whitespace-nowrap text-left text-burgundy transition-all duration-500 ease-silk md:min-h-0 ${on ? "py-1 text-[2.3rem] italic md:text-[3.6rem]" : "py-1.5 text-[1.35rem] opacity-60 hover:opacity-100 md:text-[1.45rem]"}`}>{a}</button></li>; })}
        </ol>
      </Scene>

      <Scene h={SCENES.final} label="Final reveal">
        <div className="gutter absolute inset-x-0 top-[12svh] z-20 text-center text-ink"><h2 data-panel="final" className={big}>Beautifully <span className="italic">yours.</span></h2></div>
        <div className="gutter absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 bg-gradient-to-t from-wine via-wine/85 to-transparent pb-[max(2rem,env(safe-area-inset-bottom))] pt-24 md:pb-12 text-ink">
          <p data-panel="final" className="text-[length:var(--text-lede)]">Your signature look starts here.</p><div data-panel="final"><button onClick={startStudio} className="btn">Create Your Own Design</button></div>
        </div>
      </Scene>
    </div>
  );
}
