import Image from "next/image";
import Link from "next/link";
import { ACTIVE_DESIGNS } from "@/lib/nailArt/catalog";
import { ACCESSORIES, COLOURS, LENGTHS, SHAPES } from "@/data/nailOptions";
import { ArchFrame, Flourish } from "./Motifs";
import { Tilt } from "./Tilt";

/**
 * The atelier: how the studio works, in three steps, and the page's main invitation. Counts are read from the catalogue itself.
 * Server-rendered; only the hand's lean toward the pointer runs in the browser.
 */
export function StudioInvite() {
  const STEPS = [
    { h: "Design it on the 3D hand", p: `${SHAPES.length} shapes, ${LENGTHS.length} lengths, ${COLOURS.length} house colours and any shade you like, ${ACTIVE_DESIGNS.length} nail art designs and ${ACCESSORIES.length - 1} adornments, nail by nail.` },
    { h: "See your price as you go", p: "An estimate for both hands updates with every choice, before you commit to anything." },
    { h: "Send it to us on WhatsApp", p: "Your design and details arrive written out. You press send, and we confirm your appointment with you there." },
  ];
  return (
    <section aria-labelledby="at-h" className="grain relative z-20 overflow-hidden bg-gradient-to-b from-wine via-maroon to-night pad-y text-cream">
      <div className="gutter relative grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="relative order-2 lg:order-1 lg:col-span-6">
          <p data-reveal="text" className="mb-5 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-champagne"><i className="h-px w-8 bg-champagne/60" />The atelier</p>
          <h2 id="at-h" data-reveal="text" className="text-[clamp(3.2rem,7vw,7.6rem)] leading-[0.86]">Your design.<br /><span className="italic text-champagne">Our hands.</span></h2>
          <ol className="mt-12 space-y-7">
            {STEPS.map((s, i) => (
              <li key={s.h} data-reveal="text" style={{ "--d": `${0.08 * i}s` } as React.CSSProperties} className="grid grid-cols-[3.2rem_1fr] items-baseline gap-2 border-t border-cream/12 pt-5">
                <span className="serif text-[2.4rem] italic leading-none text-champagne">{["I", "II", "III"][i]}</span>
                <span><span className="block text-[1.25rem] font-bold tracking-[-0.03em]">{s.h}</span><span className="mt-1.5 block max-w-[30rem] leading-snug text-cream/70">{s.p}</span></span>
              </li>
            ))}
          </ol>
          <div data-reveal="text" className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href="/studio" className="btn gold">Open the studio <span className="arrow" aria-hidden>↗</span></Link><Link href="/book" className="link text-champagne">Or book a visit</Link></div>
        </div>
        <div className="relative order-1 mx-auto w-full max-w-[30rem] lg:order-2 lg:col-span-5 lg:col-start-8">
          <div className="relative aspect-[4/5]">
            <ArchFrame className="inset-0 h-full w-full text-champagne/45" />
            <ArchFrame className="inset-[18px] h-[calc(100%-36px)] w-[calc(100%-36px)] text-champagne/20" />
            <div aria-hidden className="arch absolute inset-[18px]" style={{ background: "radial-gradient(70% 55% at 50% 45%, rgba(163,20,47,.55), rgba(58,8,23,.3) 60%, transparent 85%)" }} />
            <Tilt className="absolute inset-0">
              <div className="absolute inset-[-6%_-10%_4%]" style={{ animation: "float 7s ease-in-out infinite", ["--r" as string]: "-4deg" }}>
                <Image src="/images/signature.webp" alt="The studio's 3D hand wearing a finished design" fill sizes="(max-width: 1024px) 80vw, 34vw" className="object-contain drop-shadow-[0_50px_60px_rgba(10,0,4,.6)]" />
              </div>
            </Tilt>
            <Flourish className="absolute -bottom-6 left-1/2 w-44 -translate-x-1/2 text-champagne/80" />
          </div>
        </div>
      </div>
    </section>
  );
}
