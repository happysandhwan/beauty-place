"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { NAV, SALON } from "@/data/salonConfig";
import { scrollToY } from "./SmoothScroll";
import { niceTime } from "@/lib/booking";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
const hours = () => { const h = SALON.hours[1]; return h ? `Mon to Sat, ${niceTime(`${h[0]}:00`)} to ${niceTime(`${h[1]}:00`)}` : ""; };

/** The deep cherry ending: an editorial line, a floating hand that leans toward the cursor, and the wordmark set huge. */
export function Footer() {
  const root = useRef<HTMLElement>(null), float = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current; if (!el || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; if (float.current) float.current.style.transform = `perspective(1200px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg) translate3d(${x * 30}px, ${y * 20}px, 0)`; };
    el.addEventListener("pointermove", move); return () => el.removeEventListener("pointermove", move);
  }, []);
  const muted = (t: string) => <span className="text-ivory/45">{t}</span>;
  return (
    <footer ref={root} className="relative z-20 overflow-hidden bg-burgundy text-ivory">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(70% 60% at 78% 30%, rgba(232,184,192,.18), transparent 70%)" }} />
      <div className="gutter relative grid min-h-[86svh] items-center gap-6 pt-[clamp(6rem,12vw,10rem)] md:grid-cols-12">
        <div className="relative z-10 md:col-span-7">
          <p data-reveal="text" className="eyebrow mb-6 text-blush">Your appointment</p>
          <h2 data-reveal="text" className="text-[clamp(3.2rem,9.2vw,10.5rem)] leading-[0.86]">Let’s make<br /><span className="italic text-blush">something beautiful.</span></h2>
          <div data-reveal="text" style={{ "--d": ".15s" } as React.CSSProperties} className="mt-10 flex flex-wrap gap-3"><Link href="/book" className="btn light">Book appointment <span className="arrow" aria-hidden>↗</span></Link><a href={whatsappHref({ topic: "book" })} target="_blank" rel="noopener noreferrer" className="btn line"><WhatsAppIcon size={18} />WhatsApp</a></div>
        </div>
        <div className="relative md:col-span-5 max-md:-mt-6 max-md:h-[46svh]">
          <div ref={float} className="relative mx-auto h-full w-full transition-transform duration-[1.2s] ease-silk will-change-transform md:h-[72svh]">
            <div className="absolute inset-0" style={{ animation: "float 7s ease-in-out infinite", ["--r" as string]: "-4deg" }}>
              <Image src="/images/signature.webp" alt="" fill sizes="(max-width:768px) 90vw, 40vw" className="object-contain drop-shadow-[0_50px_60px_rgba(20,0,8,.55)]" />
            </div>
          </div>
        </div>
      </div>
      <div className="gutter relative grid gap-10 border-t border-ivory/15 py-12 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5"><p className="eyebrow mb-3 text-blush">Visit</p><p>{SALON.address ?? muted("Salon address to be added")}</p><p>{hours()}{!SALON.hoursConfirmed && muted(" · sample hours")}</p></div>
        <nav aria-label="Footer" className="flex flex-col"><p className="eyebrow mb-3 text-blush">Explore</p>{NAV.map((n) => <Link key={n.href} href={n.href} className="self-start py-1 underline-offset-4 hover:underline">{n.label}</Link>)}</nav>
        <div className="flex flex-col items-start"><p className="eyebrow mb-3 text-blush">Talk to us</p><a className="inline-flex items-center gap-2 py-1 underline-offset-4 hover:underline" href={whatsappHref({ topic: "chat" })} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} />Chat on WhatsApp</a><a className="py-1 underline-offset-4 hover:underline" href={whatsappHref({ topic: "contact" })} target="_blank" rel="noopener noreferrer">Contact us</a>{SALON.instagram ? <a className="py-1 underline-offset-4 hover:underline" href={SALON.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> : <span className="py-1">{muted("Instagram coming soon")}</span>}</div>
        <div className="flex flex-col items-start"><p className="eyebrow mb-3 text-blush">The small print</p><Link href="/privacy" className="py-1 underline-offset-4 hover:underline">Privacy policy</Link><button onClick={() => scrollToY(0, 1.6)} className="py-1 underline-offset-4 hover:underline">Back to top ↑</button></div>
      </div>
      <p aria-hidden className="display relative -mb-[0.2em] select-none whitespace-nowrap text-center text-[15.5vw] leading-[0.9] text-ivory/[0.08]">Beauty <span className="italic">Place</span></p>
      <div style={{ height: "calc(4.6rem + env(safe-area-inset-bottom))" }} className="lg:hidden" />
    </footer>
  );
}
