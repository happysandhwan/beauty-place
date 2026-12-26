import Image from "next/image";
import Link from "next/link";
import { LENGTHS, LENGTH_LABEL, SHAPES, SHAPE_LABEL } from "@/data/nailOptions";
import { ArchFrame, Flourish } from "./Motifs";

const list = (a: string[]) => `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`.toLowerCase();
/** every answer describes what the site and salon actually do (the ordering copy in the studio, the service menu, the options); nothing about hours, deposits or policies the salon has not confirmed */
const FAQ: { q: string; a: string }[] = [
  { q: "How does booking on WhatsApp work?", a: "Design your nails in the studio and choose Book this design. We save your order and open WhatsApp with it already written out. It reaches us only when you press Send, and our team confirms your appointment with you there." },
  { q: "Is the price in the studio final?", a: "It is an estimate for both hands, worked out from our price list as you design. The salon confirms the final price with you." },
  { q: "Can every nail be different?", a: "Yes. In the studio, pick one nail to give it its own shape, length, colour, finish, art and jewels, or apply a choice to all five at once." },
  { q: "Which shapes and lengths can I choose?", a: `Seven shapes (${list(SHAPES.map((s) => SHAPE_LABEL[s]))}) in five lengths, from ${LENGTH_LABEL[LENGTHS[0]].toLowerCase()} to ${LENGTH_LABEL[LENGTHS[LENGTHS.length - 1]].toLowerCase()}.` },
  { q: "Do you create bridal sets?", a: "Yes. Bridal nails are planned around your outfit and jewellery, ahead of the day. The price is given on consultation." },
  { q: "Will I lose my design if I leave?", a: "You can save your design on this device, and the studio brings it back the next time you open it." },
];

/** Questions and the way in: an editorial FAQ beside the booking invitation, framed in the arch like the rest of the page. */
export function Concierge() {
  return (
    <section aria-labelledby="faq-h" className="grain relative z-20 overflow-hidden bg-maroon pad-y text-cream">
      <div aria-hidden className="pointer-events-none absolute -left-[20%] top-0 h-[70%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgba(181,18,53,.22),transparent)]" />
      <div className="gutter relative grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="mb-5 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-champagne"><i className="h-px w-8 bg-champagne/60" />Before you book</p>
          <h2 id="faq-h" className="display mb-10 text-[length:var(--text-title)]">Questions, <span className="italic text-champagne">answered.</span></h2>
          <div className="border-t border-cream/12">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b border-cream/12">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[1.08rem] font-semibold tracking-[-0.01em] transition-colors hover:text-champagne md:text-[1.2rem] [&::-webkit-details-marker]:hidden">
                  {f.q}<span aria-hidden className="relative size-4 shrink-0"><i className="absolute inset-x-0 top-1/2 h-px bg-champagne" /><i className="absolute inset-y-0 left-1/2 w-px bg-champagne transition-transform duration-500 group-open:scale-y-0" /></span>
                </summary>
                <p className="max-w-[40rem] pb-6 text-[1rem] leading-relaxed text-cream/75">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
        <aside aria-label="Book a visit" className="lg:col-span-4 lg:col-start-9">
          <div className="lg:sticky lg:top-[calc(var(--bar)+2rem)]">
            <div className="relative mx-auto w-[min(17rem,70vw)] lg:mx-0">
              <ArchFrame className="-inset-[8px] h-[calc(100%+16px)] w-[calc(100%+16px)] text-champagne/50" />
              <div className="arch relative aspect-[4/5] overflow-hidden bg-night"><Image src="/images/looks/rose-gold-cat-eye-velvet-manicure.webp" alt="Rose gold cat eye manicure" fill sizes="17rem" className="object-cover" /></div>
            </div>
            <Flourish className="mb-5 mt-10 w-36 text-champagne/80" />
            <h3 className="display mb-4 text-[clamp(2rem,3vw,2.8rem)]">Book a <span className="italic text-champagne">visit.</span></h3>
            <p className="mb-7 max-w-[24rem] text-[1rem] leading-relaxed text-cream/75">Choose a service and a time that suits you, or bring a design from the studio. Our team confirms your appointment with you on WhatsApp.</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2"><Link href="/book" className="btn gold">Book a visit <span className="arrow" aria-hidden>↗</span></Link><Link href="/studio" className="link text-champagne">Design first</Link></div>
          </div>
        </aside>
      </div>
    </section>
  );
}
