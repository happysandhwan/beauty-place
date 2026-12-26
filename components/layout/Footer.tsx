"use client";
import Image from "next/image";
import Link from "next/link";
import { NAV, SALON } from "@/data/salonConfig";
import { scrollToY } from "./SmoothScroll";
import { niceTime } from "@/lib/booking";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ArchFrame, Flourish } from "@/components/home/Motifs";
const hours = () => { const h = SALON.hours[1]; return h ? `Mon to Sat, ${niceTime(`${h[0]}:00`)} to ${niceTime(`${h[1]}:00`)}` : ""; };

/** The night ending on every page: the invitation beside a photograph in the jharokha arch, the house details, and the wordmark set huge. */
export function Footer() {
  const muted = (t: string) => <span className="text-cream/40">{t}</span>;
  const link = "self-start py-1 text-cream/85 underline-offset-4 transition-colors hover:text-champagne hover:underline";
  return (
    <footer className="grain relative z-20 overflow-hidden bg-night text-cream">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(50% 55% at 78% 35%, rgba(163,20,47,.32), transparent 70%)" }} />
      <div className="gutter relative grid items-center gap-14 pb-[clamp(4rem,8vw,7rem)] pt-[clamp(6rem,12vw,10rem)] md:grid-cols-12 md:gap-6">
        <div className="relative z-10 md:col-span-7">
          <p data-reveal="text" className="mb-6 flex items-center gap-3 text-[0.74rem] font-semibold uppercase tracking-[0.2em] text-champagne"><i className="h-px w-8 bg-champagne/60" />Your appointment</p>
          <h2 data-reveal="text" className="text-[clamp(3.2rem,8.6vw,9.8rem)] leading-[0.86]">Let’s make<br /><span className="italic text-champagne">something beautiful.</span></h2>
          <div data-reveal="text" style={{ "--d": ".15s" } as React.CSSProperties} className="mt-10 flex flex-wrap gap-3"><Link href="/book" className="btn gold">Book appointment <span className="arrow" aria-hidden>↗</span></Link><a href={whatsappHref({ topic: "book" })} target="_blank" rel="noopener noreferrer" className="btn line text-cream"><WhatsAppIcon size={18} />WhatsApp us</a></div>
        </div>
        <div className="relative mx-auto w-full max-w-[22rem] md:col-span-4 md:col-start-9">
          <ArchFrame className="-inset-[14px] h-[calc(100%+28px)] w-[calc(100%+28px)] text-champagne/45" />
          <div className="arch relative aspect-[4/5] overflow-hidden bg-maroon">
            <Image src="/images/looks/milky-french-pearl-elegance.webp" alt="Milky French manicure, a hand holding a single pearl" fill sizes="(max-width: 768px) 80vw, 24rem" className="object-cover motion-safe:animate-[drift_14s_ease-in-out_infinite_alternate]" />
          </div>
        </div>
      </div>
      <Flourish className="gutter mx-auto block w-full max-w-[56rem] text-champagne/45" />
      <div className="gutter relative grid gap-10 py-12 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5"><p className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-champagne">Visit</p><p className="text-cream/85">{SALON.address ?? muted("Salon address to be added")}</p><p className="text-cream/85">{hours()}{!SALON.hoursConfirmed && muted(" · sample hours")}</p></div>
        <nav aria-label="Footer" className="flex flex-col"><p className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-champagne">Explore</p>{NAV.map((n) => <Link key={n.href} href={n.href} className={link}>{n.label}</Link>)}</nav>
        <div className="flex flex-col items-start"><p className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-champagne">Talk to us</p><a className={`${link} inline-flex items-center gap-2`} href={whatsappHref({ topic: "chat" })} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} />Chat on WhatsApp</a><a className={link} href={whatsappHref({ topic: "contact" })} target="_blank" rel="noopener noreferrer">Contact us</a>{SALON.instagram ? <a className={link} href={SALON.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> : <span className="py-1">{muted("Instagram coming soon")}</span>}</div>
        <div className="flex flex-col items-start"><p className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-champagne">The small print</p><Link href="/privacy" className={link}>Privacy policy</Link><button onClick={() => scrollToY(0, 1.6)} className={link}>Back to top ↑</button></div>
      </div>
      <p aria-hidden className="display relative -mb-[0.2em] select-none whitespace-nowrap text-center text-[15.5vw] leading-[0.9] text-cream/[0.06]">Beauty <span className="italic text-champagne/[0.14]">Place</span></p>
      <div style={{ height: "calc(4.6rem + env(safe-area-inset-bottom))" }} className="lg:hidden" />
    </footer>
  );
}
