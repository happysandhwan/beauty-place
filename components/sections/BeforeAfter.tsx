"use client";
import Image from "next/image";
import { useState } from "react";
import { PHOTOS } from "@/data/salonConfig";
/** The range input is the control, so dragging, tapping, arrow keys and screen readers all work. */
export function BeforeAfter() {
  const [x, setX] = useState(52), real = PHOTOS.before && PHOTOS.after, before = PHOTOS.before ?? "/images/before.webp", after = PHOTOS.after ?? "/images/after.webp";
  return (
    <section aria-labelledby="ba" className="relative z-20 bg-shell">
      <div className="relative aspect-[4/5] w-full select-none overflow-hidden md:aspect-auto md:h-[min(100svh,56rem)]">
        <Image src={after} alt="After: almond extensions in burgundy, French and crystal" fill sizes="100vw" className="object-cover object-[50%_30%]" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><Image src={before} alt="Before: short natural nails" fill sizes="100vw" className="object-cover object-[50%_30%]" /></div>
        <h2 id="ba" className="gutter pointer-events-none absolute inset-x-0 top-[clamp(1.5rem,5vw,4.5rem)] flex justify-between text-[clamp(2.4rem,7vw,7.5rem)] text-burgundy"><span style={{ opacity: x > 24 ? 1 : 0 }} className="transition-opacity duration-300">Before</span><span style={{ opacity: x < 80 ? 1 : 0 }} className="italic transition-opacity duration-300">After</span></h2>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-ivory" style={{ left: `${x}%` }}><i className="absolute left-1/2 top-1/2 grid h-16 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center bg-ivory" style={{ borderRadius: "50% 50% 42% 42% / 68% 68% 32% 32%" }}><b className="h-5 w-[5px] border-x border-burgundy" /></i></div>
        <input type="range" min={2} max={98} step={0.5} value={x} onChange={(e) => setX(+e.target.value)} aria-label="Compare natural nails with finished extensions" className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-webkit-slider-thumb]:h-[100svh] [&::-webkit-slider-thumb]:w-16 [&::-webkit-slider-thumb]:appearance-none" />
        {!real && <p className="gutter pointer-events-none absolute bottom-5 text-[0.88rem]">3D demonstration. Salon photographs will replace it.</p>}
      </div>
    </section>
  );
}
