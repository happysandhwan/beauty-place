"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { FINGER_LABEL, FINGERS, SHAPE_LABEL } from "@/data/nailOptions";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useMedia } from "@/lib/hooks";
import { stage } from "@/lib/stage";
import { ART_STEPS, JEWELS, PAINT_ORDER, PALETTE, SHADES, STORY_SHAPES } from "@/lib/storyNails";
import { ART_BY_ID } from "@/lib/nailArt/catalog";
import { useStoryStore } from "@/store/storyStore";
import { CH, GROUND, STOP, TOTAL, buildStory, goTo } from "./timeline";
import { YourTurn } from "./YourTurn";
import { scrollToY } from "@/components/layout/SmoothScroll";
import { Flourish, roman } from "@/components/home/Motifs";

/** a chapter mark set above each story heading: "II · The shape" */
const Mark = ({ n, children }: { n: number; children: React.ReactNode }) => <span className="mb-5 flex items-center gap-3 font-sans text-[0.74rem] font-semibold uppercase not-italic tracking-[0.2em] text-champagne"><span className="serif text-[1.05rem] normal-case italic tracking-normal">{roman(n)}</span><i className="h-px w-8 bg-champagne/60" />{children}</span>;
/** every chapter is a layer of one sticky stage; the master timeline alone decides which is showing, so nothing slides off mid-chapter */
const Scene = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => <section id={id} aria-label={label} className="pointer-events-none absolute inset-0 [&_h2]:[text-shadow:0_2px_28px_rgba(19,3,10,.55)] [&_[data-hero]]:pointer-events-auto [&_[data-panel]]:pointer-events-auto">{children}</section>;
const CHAPTERS = [
  { label: "The canvas", at: 0 }, { label: "The shape", at: STOP.journey }, { label: "The colour", at: STOP.painted - 30 }, { label: "The art", at: CH.art + 60 },
  { label: "The jewels", at: STOP.jewels - 30 }, { label: "The reveal", at: STOP.reveal }, { label: "Your turn", at: STOP.yours },
];
/** fingers in the order the brush reaches them */
const BY_TURN = FINGERS.map((_, turn) => PAINT_ORDER.indexOf(turn));

/** a slim index of the chapters at the right edge: where you are, and a way to jump ahead or leave the story at any point */
function Rail({ active }: { active: number }) {
  return (
    <nav aria-label="Story chapters" className={`fixed right-[max(0.9rem,calc(var(--gutter)*0.5))] top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-0.5 transition-opacity duration-500 lg:flex ${active < 0 ? "pointer-events-none invisible opacity-0" : "opacity-100"}`}>
      {CHAPTERS.map((c, i) => <button key={c.label} onClick={() => goTo(c.at, 1.8)} aria-current={active === i ? "step" : undefined} aria-label={`Chapter ${i + 1}: ${c.label}`} className="group flex min-h-8 items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-cream/45 transition-colors hover:text-cream aria-[current=step]:text-champagne">
        <span className="translate-x-1 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100 group-aria-[current=step]:translate-x-0 group-aria-[current=step]:opacity-100">{c.label}</span>
        <i className={`block h-px bg-current transition-all duration-500 ${active === i ? "w-9" : "w-4 group-hover:w-6"}`} /><span className="serif w-5 text-right text-[0.95rem] normal-case italic tracking-normal">{roman(i + 1)}</span></button>)}
      <button onClick={() => { const b = document.getElementById("bridal"); if (b) scrollToY(b.offsetTop, 2); }} className="mt-3 min-h-8 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-cream/45 hover:text-cream">Skip the story ↓</button>
    </nav>
  );
}

export function Story() {
  const root = useRef<HTMLDivElement>(null), tall = useMedia("(max-width: 820px), (max-aspect-ratio: 1/1)");
  const { shape, art, painted, jewel, colour, ready, webgl, set } = useStoryStore();

  useLayoutEffect(() => { stage.mode = "story"; const kill = buildStory(root.current!, tall); stage.snap = true; return kill; }, [tall]);
  // entrance: the type rises by itself in CSS; the hand swings in once the model is ready (after the first-visit loader lifts)
  const shown = useStoryStore((s) => s.shown);
  useEffect(() => { stage.intro = useStoryStore.getState().ready ? 0.25 : 1; }, []);
  useEffect(() => { if (!ready || !shown) return; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; const t = gsap.to(stage, { intro: 0, duration: calm ? 0 : 2.4, ease: "expo.out" }); return () => { t.kill(); }; }, [ready, shown]);
  // which chapter holds the middle of the screen (none once the story has scrolled away)
  const [active, setActive] = useState(0);
  useEffect(() => {
    const starts = [0, CH.shape, CH.colour, CH.art, CH.jewels, CH.reveal, CH.yours];
    const track = () => { const s = root.current!, y = scrollY - s.offsetTop, span = s.offsetHeight - innerHeight, pos = (y / span) * TOTAL;
      setActive(y > span + innerHeight * 0.4 ? -1 : starts.reduce((b, c, i) => (pos + 24 >= c ? i : b), 0)); };
    track(); addEventListener("scroll", track, { passive: true });
    // cursor depth: the two headline lines drift against each other
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; root.current?.style.setProperty("--mx", String((e.clientX / innerWidth) * 2 - 1)); root.current?.style.setProperty("--my", String((e.clientY / innerHeight) * 2 - 1)); };
    addEventListener("pointermove", move, { passive: true }); return () => { removeEventListener("scroll", track); removeEventListener("pointermove", move); };
  }, []);

  /** a new shade washes over the nails from cuticle to tip (the story only; nothing of the visitor's own design changes here) */
  const pickColour = (c: string) => {
    if (c === colour) return; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.killTweensOf(stage.wash); Object.assign(stage.wash, { from: colour, t: 0 }); gsap.to(stage.wash, { t: 1, duration: calm ? 0 : 1.3, ease: "power2.inOut" }); set({ colour: c });
    if (painted < 5) goTo(STOP.painted);
  };
  const depth = (k: number) => ({ transform: `translate3d(calc(var(--mx, 0) * ${k}px), calc(var(--my, 0) * ${k * 0.5}px), 0)`, transition: "transform 1.4s cubic-bezier(.22,.8,.2,1)" });
  const big = "display text-[length:var(--text-scene)]", body = "max-w-[25rem] text-[length:var(--text-lede)] leading-snug text-cream/75";
  const shadeName = colour === PALETTE ? "Five shades, one per nail" : SHADES.find((s) => s.hex === colour)?.name;

  return (
    <div id="story" ref={root} style={{ height: `${TOTAL + 100}lvh` }}>
      <div id="stage-bg" className="grain fixed inset-0 z-0 h-lvh" style={{ background: GROUND.canvas }} />
      {/* velvet: a warm ruby key where the hand rests and a low champagne bounce, over the night ground */}
      <div id="hero-bg" className="fixed inset-0 z-0 h-lvh" style={{ backgroundColor: "#1d0609", backgroundImage: "radial-gradient(46% 56% at 66% 48%, rgba(181,18,53,.38), rgba(82,9,29,.18) 54%, transparent 76%), radial-gradient(60% 40% at 12% 100%, rgba(217,185,135,.08), transparent 70%)" }} />
      {!webgl && <img src="/images/looks/indian-bridal-pearl-nail-art.webp" alt="Bridal pearl nail art" className="fixed bottom-0 right-0 z-[1] h-[58lvh] w-full object-cover object-right opacity-80 md:h-lvh md:w-[62%]" />}
      <Rail active={active} />

      {/* line one is fixed beneath the 3D canvas so the fingers cross in front of it; line two sits above */}
      <span aria-hidden data-hero="behind" className="gutter display fixed inset-x-0 top-[max(6rem,13svh)] z-[1] block text-[length:var(--text-hero)] text-cream whitespace-nowrap"><span className="block" style={depth(-6)}><span className="rise"><span>Your nails.</span></span></span></span>
      <div className="sticky top-0 z-20 h-svh overflow-clip">
      <Scene id="ch-canvas" label="I. The canvas">
        <h1 className="sr-only">Your nails. Your canvas.</h1>
        <span aria-hidden data-hero="front" className="gutter display absolute inset-x-0 top-[calc(max(6rem,13svh)+0.9*var(--text-hero))] z-20 block text-[length:var(--text-hero)] text-cream whitespace-nowrap"><span className="block" style={depth(9)}><span className="rise two"><span>Your <span className="italic text-champagne">canvas.</span></span></span></span></span>
        <p data-hero="meta" className="late gutter absolute inset-x-0 top-[calc(max(6rem,13svh)-2.1rem)] z-20 flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-champagne"><i className="h-px w-8 bg-champagne/70" />Nail atelier · Bridal &amp; couture · Designed in 3D</p>
        <div data-hero="meta" className="gutter absolute inset-x-0 bottom-0 z-20 pb-[max(1.4rem,env(safe-area-inset-bottom))] md:pb-10">
          <div className="late text-cream">
            <Flourish draw={false} className="mb-4 w-40 text-champagne/80 max-md:hidden" />
            <p className={`${body} mb-6 max-md:mb-4 max-md:text-[0.98rem]`}>Watch a natural hand become a bridal set: shape, colour, art and jewels, one scroll at a time. Then design your own.</p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2"><Link href="/studio" className="btn gold max-md:w-full">Design your nails <span className="arrow" aria-hidden>↗</span></Link><button onClick={() => goTo(STOP.journey, 2.2)} className="link text-champagne">Explore the journey ↓</button></div>
          </div>
        </div>
      </Scene>

      <Scene id="ch-shape" label="II. The shape">
        <div data-panel="shape" className="gutter absolute top-[max(6rem,13svh)] z-20 text-cream"><h2 className={big}><Mark n={2}>The shape</Mark>It begins<br /><span className="italic text-champagne">with shape.</span></h2>
          <p className={`${body} mt-6 ${tall ? "hidden" : ""}`}>Clear extension tips are bonded to your natural nails, then filed to the shape you choose.</p></div>
        <ul data-panel="shape" aria-label="Nail shapes" className="no-bar gutter absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 flex gap-1 overflow-x-auto md:bottom-[9svh]">
          {STORY_SHAPES.map((s, i) => <li key={s}><button aria-pressed={shape === i} onClick={() => { set({ pickShape: s }); goTo(STOP.shape(i)); }} className="group flex min-w-[4.6rem] flex-col items-center gap-1.5 px-1 py-1 text-cream opacity-55 transition-opacity duration-300 hover:opacity-100 aria-pressed:text-champagne aria-pressed:opacity-100 md:min-w-[5.6rem]"><NailGlyph shape={s} length="long" box={50} fill={shape === i ? "#d9b987" : "none"} className="h-14 w-7" /><span className="text-[0.82rem] font-medium md:text-[0.95rem]">{SHAPE_LABEL[s]}</span></button></li>)}
        </ul>
      </Scene>

      <Scene id="ch-colour" label="III. The colour">
        <div data-panel="colour" className="gutter absolute top-[max(6rem,13svh)] z-20 text-cream"><h2 className={big}><Mark n={3}>The colour</Mark>Find<br /><span className="italic text-champagne">your shade.</span></h2></div>
        <div data-panel="colour" className="absolute inset-x-0 bottom-[max(1.4rem,env(safe-area-inset-bottom))] z-20 md:bottom-[7svh]">
          <p className="gutter serif mb-3 text-[1.5rem] italic text-champagne md:text-[2rem]" aria-live="polite">{shadeName}</p>
          <ul aria-label="Shades" className="no-bar gutter flex items-end gap-1 overflow-x-auto">
            {BY_TURN.map((f) => { const c = SHADES[f]; return <li key={c.hex}><button aria-label={c.name} title={c.name} aria-pressed={colour === c.hex} onClick={() => pickColour(c.hex)} className="group block px-1.5 pt-3"><NailGlyph shape="almond" length="long" fill={c.hex} gloss className="h-[4.4rem] w-10 origin-bottom transition-transform duration-500 ease-silk group-hover:-translate-y-1.5 group-aria-pressed:-translate-y-3 md:h-[5.2rem] md:w-12" /></button></li>; })}
            <li className="shrink-0 pl-2"><button aria-pressed={colour === PALETTE} onClick={() => pickColour(PALETTE)} className="min-h-11 whitespace-nowrap rounded-full px-4 text-[0.82rem] font-semibold text-cream shadow-[inset_0_0_0_1px_rgba(217,185,135,.35)] aria-pressed:bg-champagne aria-pressed:text-night">All five</button></li>
          </ul>
        </div>
      </Scene>

      <Scene id="ch-art" label="IV. The art">
        <div data-panel="art" className="gutter absolute top-[max(6rem,12svh)] z-20 text-cream"><h2 className="display text-[clamp(2.2rem,4.2vw,4.6rem)]"><Mark n={4}>The art</Mark>The art is<br /><span className="italic text-champagne">in the details.</span></h2></div>
        <ol data-panel="art" className="no-bar gutter absolute inset-x-0 bottom-[max(1.6rem,env(safe-area-inset-bottom))] z-20 flex items-baseline gap-6 overflow-x-auto md:inset-x-auto md:bottom-[7svh] md:left-0 md:block" ref={(el) => { const c = el?.children[art - 1] as HTMLElement | undefined; if (el && c && el.scrollWidth > el.clientWidth) el.scrollTo({ left: c.offsetLeft - 18, behavior: "smooth" }); }}>
          {ART_STEPS.map((a, i) => { const on = art === i + 1; return <li key={a.design} className="shrink-0"><button aria-pressed={on} onClick={() => goTo(STOP.art(i))} className={`min-h-11 whitespace-nowrap text-left transition-all duration-500 ease-silk md:min-h-0 ${on ? "py-1 text-champagne" : "py-1.5 text-cream opacity-55 hover:opacity-100"}`}><span className={`display block ${on ? "text-[2.1rem] italic md:text-[3.2rem]" : "text-[1.3rem] md:text-[1.4rem]"}`}>{a.label}</span>{on && <span className="block text-[0.74rem] font-semibold uppercase tracking-[0.16em] text-cream/70">{ART_BY_ID[a.design].name} · {FINGER_LABEL[FINGERS[a.finger]]}</span>}</button></li>; })}
        </ol>
      </Scene>

      <Scene id="ch-jewels" label="V. The jewels">
        <div data-panel="jewels" className="gutter absolute top-[max(6rem,13svh)] z-20 text-cream"><h2 className={big}><Mark n={5}>The jewels</Mark>A little more<br /><span className="italic text-champagne">extraordinary.</span></h2></div>
        <ul data-panel="jewels" aria-label="Jewels" className="no-bar gutter absolute inset-x-0 bottom-[max(1.6rem,env(safe-area-inset-bottom))] z-20 flex gap-x-5 overflow-x-auto md:bottom-[8svh] md:gap-x-7">
          {JEWELS.map((j, i) => <li key={j.accessory} className={`shrink-0 transition-opacity duration-500 ${jewel > i ? "opacity-100" : "opacity-40"}`}><span className="serif block text-[1.05rem] italic text-champagne">{roman(i + 1)}</span><span className="display block text-[1.2rem] text-cream md:text-[1.9rem]">{j.label}</span><span className="text-[0.74rem] font-semibold uppercase tracking-[0.16em] text-cream/60">{FINGER_LABEL[FINGERS[j.finger]]} nail</span></li>)}
        </ul>
      </Scene>

      <Scene id="ch-reveal" label="VI. The bridal reveal">
        <div data-panel="reveal" className="gutter absolute top-[max(6rem,13svh)] z-20 text-cream"><h2 className={big}><Mark n={6}>The bridal reveal</Mark>Made for<br /><span className="italic text-champagne">your moment.</span></h2></div>
        <div className="gutter absolute inset-x-0 bottom-0 z-20 pb-[max(1.6rem,env(safe-area-inset-bottom))] text-cream md:pb-10">
          <div data-panel="reveal"><Flourish draw={false} className="mb-3 w-36 text-champagne/80" /></div>
          <ul data-panel="reveal" aria-label="The set" className="max-w-[17rem] text-[0.86rem] leading-relaxed text-cream/80 max-md:max-w-none max-md:columns-2 max-md:text-[0.78rem]">{ART_STEPS.map((a) => <li key={a.design}><span className="text-champagne/80">{FINGER_LABEL[FINGERS[a.finger]]}</span> · {ART_BY_ID[a.design].name}</li>)}</ul>
          <p data-panel="reveal" className="mt-2 max-w-[17rem] text-[0.8rem] text-cream/55 max-md:max-w-none">With crystals, pearls, gold charms and a bow. Every piece is in the studio.</p>
        </div>
      </Scene>

      <Scene id="ch-yours" label="VII. Your turn">
        {/* tall screens: a card along the bottom under the hand; wide screens: a column beside it */}
        <div className={`gutter absolute inset-0 z-20 flex flex-col pt-[calc(var(--bar)+1rem)] ${tall ? "justify-end pb-[max(1rem,env(safe-area-inset-bottom))]" : "justify-center"}`}>
          <div data-panel="yours" className={tall ? "-mx-[var(--gutter)] rounded-t-[1.6rem] bg-night/85 px-[var(--gutter)] pb-1 pt-5 backdrop-blur-md" : ""}>
            <h2 className={`display text-[clamp(2.2rem,4.6vw,4.8rem)] text-cream ${tall ? "mb-3" : "mb-5"}`}><Mark n={7}>Your turn</Mark>Now make it <span className="italic text-champagne">yours.</span></h2>
            <YourTurn />
          </div>
        </div>
      </Scene>
      </div>
    </div>
  );
}
