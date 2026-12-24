"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COLLECTIONS, type Collection } from "@/data/collections";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { useNailStore } from "@/store/nailStore";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
function useTry() { const r = useRouter(); return (c: Collection, to = "/studio") => { useNailStore.getState().load(c.design, c.skin); r.push(to); }; }
const price = (c: Collection) => `About ${inr(estimate(c.design).total)} at sample prices`;

/** Homepage: a lookbook strip you swipe through, plates alternating height like a printed editorial. */
export function CollectionStrip() {
  const go = useTry();
  return (
    <section aria-labelledby="col-h" className="relative z-20 bg-ivory pt-[clamp(5rem,11vw,11rem)]">
      <div className="gutter mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-16"><h2 id="col-h" className="text-[length:var(--text-title)]">Signature <span className="italic">collections</span></h2><Link href="/gallery" className="link">See all twelve</Link></div>
      <ul className="no-bar gutter flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-4 overflow-x-auto pb-4 md:gap-7">
        {COLLECTIONS.map((c, i) => <li key={c.id} className={`w-[76vw] shrink-0 snap-start sm:w-[24rem] ${i % 2 ? "md:mt-24 md:w-[21rem]" : "md:w-[27rem]"}`}>
          <button onClick={() => go(c)} aria-label={`Try ${c.name}`} className="group block w-full overflow-hidden" style={{ background: c.backdrop }}><Image src={c.image} alt={`${c.name} manicure`} width={960} height={1200} sizes="(max-width: 640px) 76vw, 27rem" className="aspect-[4/5] w-full object-cover transition-transform duration-[1.4s] ease-silk group-hover:scale-[1.04]" /></button>
          <h3 className="mt-4 text-[1.9rem]">{c.name}</h3><p className="mt-1.5 text-mute">{c.note}</p><div className="flex flex-wrap gap-x-6"><button className="link" onClick={() => go(c)}>Try This Look</button><a className="link gap-2" href={whatsappHref({ look: c.id })} target="_blank" rel="noopener noreferrer" aria-label={`Book ${c.name} on WhatsApp`}><WhatsAppIcon size={17} />Book This Look</a></div></li>)}
      </ul>
    </section>
  );
}
/** Gallery page: full spreads, each plate placed differently on a twelve-column sheet. */
const SPREAD = ["md:col-span-7", "md:col-span-4 md:col-start-9 md:mt-56", "md:col-span-5", "md:col-span-6 md:col-start-7 md:mt-32", "md:col-span-5 md:col-start-2", "md:col-span-5 md:col-start-8 md:mt-40", "md:col-span-4", "md:col-span-7 md:col-start-6 md:mt-24"];
export function CollectionGallery() {
  const go = useTry();
  return (
    <ul className="gutter grid gap-x-6 gap-y-20 md:grid-cols-12 md:gap-y-32">
      {COLLECTIONS.map((c, i) => <li key={c.id} className={SPREAD[i % SPREAD.length]}><div className="overflow-hidden" style={{ background: c.backdrop }}><Image src={c.image} priority={i < 2} alt={`${c.name} manicure`} width={960} height={1200} sizes="(max-width: 768px) 92vw, 55vw" className="aspect-[4/5] w-full object-cover" /></div>
        <h2 className="mt-5 text-[clamp(2rem,3.4vw,3.4rem)]">{c.name}</h2><p className="mt-2 max-w-[26rem] text-[1.05rem]">{c.note}</p><p className="mt-1 text-[0.92rem] text-mute">{price(c)}</p><div className="mt-4 flex flex-wrap items-center gap-6"><button className="btn small" onClick={() => go(c)}>Try This Look</button><a className="link gap-2" href={whatsappHref({ look: c.id })} target="_blank" rel="noopener noreferrer" aria-label={`Book ${c.name} on WhatsApp`}><WhatsAppIcon size={17} />Book This Look</a></div></li>)}
    </ul>
  );
}
