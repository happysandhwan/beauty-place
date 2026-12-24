"use client";
import Image from "next/image";
import Link from "next/link";
import { NAV, SALON } from "@/data/salonConfig";
import { scrollToY } from "./SmoothScroll";
import { whatsappLink, niceTime } from "@/lib/booking";
const hours = () => { const h = SALON.hours[1]; return h ? `Monday to Saturday, ${niceTime(`${h[0]}:00`)} to ${niceTime(`${h[1]}:00`)}` : ""; };
export function Footer() {
  const later = (t: string) => <span className="text-ivory/65">{t}</span>;
  return (
    <footer className="relative z-20 overflow-hidden bg-burgundy text-ivory">
      <div className="gutter relative min-h-[88svh] pt-[clamp(5rem,10vw,10rem)]"><Image src="/images/signature.webp" alt="" width={1200} height={1500} className="pointer-events-none absolute -bottom-2 right-[-12%] h-[50%] w-auto max-w-none sm:right-[2%] sm:h-[94%]" /><h2 className="relative text-[clamp(3.1rem,10.5vw,11rem)] leading-[0.9]">Let’s create<br /><span className="italic">something beautiful.</span></h2><Link href="/book" className="btn light relative mt-10">Book Appointment <span aria-hidden>↗</span></Link></div>
      <div className="gutter relative grid gap-10 border-t border-ivory/25 bg-burgundy py-12 text-[0.98rem] sm:grid-cols-2 lg:grid-cols-4">
        <div><p className="display text-[2rem]">Beauty <span className="italic">Place</span></p><p className="mt-2">{SALON.tagline}</p></div>
        <div className="space-y-1.5"><p>{SALON.address ?? later("Salon address to be added")}</p><p>{SALON.phone ? <a href={`tel:${SALON.phone}`}>{SALON.phone}</a> : later("Phone number to be added")}</p><p>{hours()}{!SALON.hoursConfirmed && later(" (sample hours)")}</p></div>
        <nav aria-label="Footer" className="flex flex-col">{NAV.map((n) => <Link key={n.href} href={n.href} className="py-1.5 underline-offset-4 hover:underline">{n.label}</Link>)}</nav>
        <div className="flex flex-col items-start"><a className="py-1.5 underline-offset-4 hover:underline" target="_blank" rel="noreferrer" href={whatsappLink("Hello Beauty Place, I would like to book an appointment.")}>WhatsApp</a>{SALON.instagram ? <a className="py-1.5" href={SALON.instagram}>Instagram</a> : <span className="py-1.5">{later("Instagram to be added")}</span>}<Link href="/privacy" className="py-1.5 underline-offset-4 hover:underline">Privacy Policy</Link><button onClick={() => scrollToY(0, 1.6)} className="py-1.5 underline-offset-4 hover:underline">Back to top</button></div>
      </div><div style={{ height: "calc(4.75rem + env(safe-area-inset-bottom))" }} className="lg:hidden" />
    </footer>
  );
}
