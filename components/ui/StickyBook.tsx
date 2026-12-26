"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
/** Mobile only: appears once the story has been read, so it never covers the hand. */
export function StickyBook() {
  const [on, setOn] = useState(false), home = usePathname() === "/";
  useEffect(() => { const f = () => { const s = document.getElementById("story"); setOn(scrollY > (s ? s.offsetTop + s.offsetHeight - innerHeight * 0.4 : 240)); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  // tells the floating WhatsApp button to sit above this bar
  useEffect(() => { document.documentElement.dataset.sticky = on ? "1" : ""; return () => { delete document.documentElement.dataset.sticky; }; }, [on]);
  // on the homepage's night ground the bar is smoked glass with champagne and ruby; elsewhere it keeps the light glass
  return <div inert={!on} className={`fixed inset-x-0 bottom-0 z-40 flex gap-2 px-3 pt-2.5 transition-transform duration-500 ease-silk lg:hidden ${home ? "border-t border-champagne/15 bg-night/80 backdrop-blur-xl" : "glass"} ${on ? "" : "translate-y-full"}`} style={{ paddingBottom: "calc(.65rem + env(safe-area-inset-bottom))" }}><Link href="/studio" className={`btn small flex-1 ${home ? "gold" : "line text-burgundy"}`}>Design nails</Link><Link href="/book" className={`btn small flex-1 ${home ? "ruby" : ""}`}>Book appointment</Link></div>;
}
