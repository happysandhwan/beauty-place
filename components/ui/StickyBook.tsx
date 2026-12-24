"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
/** Mobile only: appears once the story has been read, so it never covers the hand. */
export function StickyBook() {
  const [on, setOn] = useState(false);
  useEffect(() => { const f = () => { const s = document.getElementById("story"); setOn(scrollY > (s ? s.offsetTop + s.offsetHeight - innerHeight * 0.4 : 240)); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  // tells the floating WhatsApp button to sit above this bar
  useEffect(() => { document.documentElement.dataset.sticky = on ? "1" : ""; return () => { delete document.documentElement.dataset.sticky; }; }, [on]);
  return <div inert={!on} className={`fixed inset-x-0 bottom-0 z-40 flex gap-2 bg-ivory px-4 pt-2.5 shadow-[0_-1px_0_rgba(247,215,219,.15)] transition-transform duration-500 ease-silk lg:hidden ${on ? "" : "translate-y-full"}`} style={{ paddingBottom: "calc(.65rem + env(safe-area-inset-bottom))" }}><Link href="/studio" className="btn small line flex-1 text-burgundy">Design nails</Link><Link href="/book" className="btn small flex-1">Book Appointment</Link></div>;
}
