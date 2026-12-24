"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { whatsappHref } from "@/lib/whatsappLinks";
import { WhatsAppIcon } from "./WhatsAppIcon";
/** Pages with their own WhatsApp action at the bottom of the screen. */
const HIDDEN = ["/studio", "/book", "/lab"];
/**
 * Small chat button, bottom right. On the homepage it waits until the story is over, like the mobile booking bar,
 * and on phones it sits above that bar (StickyBook sets data-sticky on <html>) so the two never overlap.
 */
export function WhatsAppFloat() {
  const path = usePathname(), [shown, setShown] = useState(false), hidden = HIDDEN.some((p) => path.startsWith(p));
  useEffect(() => {
    const f = () => { const s = document.getElementById("story"); setShown(!s || scrollY > s.offsetTop + s.offsetHeight - innerHeight * 0.4); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [path]);
  if (hidden) return null;
  return (
    <a href={whatsappHref({ topic: "chat" })} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" inert={!shown}
      className={`wa-float group fixed right-[max(1rem,env(safe-area-inset-right))] z-[35] grid size-12 place-items-center rounded-full bg-burgundy text-ivory shadow-[0_14px_30px_-10px_rgba(89,13,36,.55)] transition-[transform,opacity,bottom] duration-500 ease-silk hover:scale-[1.06] focus-visible:scale-[1.06] md:size-[3.25rem] ${shown ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
      <WhatsAppIcon size={22} strokeWidth={1.5} />
      <span role="tooltip" className="pointer-events-none absolute right-[calc(100%+0.65rem)] top-1/2 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-[0.82rem] font-semibold text-ivory opacity-0 transition-all duration-300 ease-silk group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">Chat with us</span>
    </a>
  );
}
