import Image from "next/image";
import Link from "next/link";
import { PHOTOS } from "@/data/salonConfig";
/** Copy describes how the salon works in general terms. No credentials, years or numbers are claimed. */
export const STORY = [
  { h: "Our story", p: "Beauty Place is a nail studio built around one idea: the design should start with you. You choose the shape, the length and every detail, and we make it by hand." },
  { h: "Meet the artist", p: "Your artist’s name, portrait and approach go here. Tell clients what you love making and how you like to work with them." },
  { h: "Hygiene and care", p: "Describe how tools are cleaned between clients, what is single-use, and how you look after natural nails before and after extensions." },
  { h: "Products we use", p: "List the gels, tips and removers on your shelf, and why you chose them. Mention anything clients with sensitivities should ask about." },
  { h: "Our studio", p: "Say what a visit feels like: where to sit, how long to allow, parking, and whether a friend can come along." },
];
export function AboutTeaser() {
  return (
    <section aria-labelledby="ab" className="relative z-20 overflow-hidden bg-ivory pad-y"><div className="gutter grid items-end gap-10 md:grid-cols-12">
      <div data-reveal="mask" className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-blush md:col-span-5"><Image src={PHOTOS.artist ?? "/images/bottle.webp"} alt="Cherry red polish being brushed onto a nail" fill sizes="(max-width:768px) 92vw, 40vw" className="object-cover" /></div>
      <div className="md:col-span-6 md:col-start-7"><p data-reveal="text" className="eyebrow mb-5 text-burgundy">The studio</p><h2 id="ab" data-reveal="text" className="text-[length:var(--text-title)] text-burgundy">Beauty in <span className="italic">every detail.</span></h2><p className="mt-7 max-w-[33rem] text-[length:var(--text-lede)]">{STORY[0].p}</p><Link href="/about" className="link mt-4">About Beauty Place</Link></div>
    </div></section>
  );
}
