"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, RotateCw, X } from "lucide-react";
import { FINGERS, FINGER_LABEL } from "@/data/nailOptions";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { describeNail } from "@/lib/describe";
import { niceDate, niceTime, slotsFor, upcomingDays } from "@/lib/booking";
import { cleanPhone, isValidName, isValidPhone } from "@/lib/whatsapp";
import type { OrderRequest } from "@/lib/order";
import { downloadBlob, renderOrderPreview } from "@/lib/preview";
import { useMedia } from "@/lib/hooks";
import { useNailStore } from "@/store/nailStore";
import { useBookingStore } from "@/store/bookingStore";
import { lockScroll } from "@/components/layout/SmoothScroll";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

/** capturing → uploading → linked; `local` = picture kept on this device (no storage configured); `none` = no WebGL picture */
type Picture = "capturing" | "uploading" | "linked" | "failed" | "local" | "none";
type Done = { ref: string; url: string; stored: boolean; opened: boolean };
const MESSAGES: Record<string, string> = {
  "whatsapp-unavailable": "Ordering on WhatsApp isn’t set up yet. Your design is saved on this device, so nothing is lost.",
  "order-not-saved": "We couldn’t save your order just now, so WhatsApp wasn’t opened. Your design and details are still here. Please try again.",
  "too-many-orders": "Several orders were sent from this connection in a short time. Please wait a few minutes and try again.",
  network: "The connection dropped before your order was saved. Your design and details are still here. Please try again.",
  "invalid-request": "Something in the order didn’t look right. Please check your details and try again.",
  design: "Your design couldn’t be read. Please go back to the studio, check it, and try again.",
};
const FIELD: Record<string, string> = { name: "Enter your full name (at least 2 letters).", phone: "Enter a 10-digit Indian WhatsApp number.", date: "Choose a day the salon is open.", time: "Choose a time for that day.", notes: "Notes can be up to 600 characters." };
const wait = <T,>(ms: number, v: T) => new Promise<T>((r) => setTimeout(() => r(v), ms));
/** The last order sent in this tab. Sending the same design and details again (say after closing and reopening) reuses its
 *  request id, so the server answers with the order it already saved instead of creating a duplicate. */
let lastSent: { key: string; id: string } | null = null;

export function OrderModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <Order onClose={onClose} />}</AnimatePresence>;
}

function Order({ onClose }: { onClose: () => void }) {
  const design = useNailStore((s) => s.design), skin = useNailStore((s) => s.skin), origin = useNailStore((s) => s.origin), b = useBookingStore(), mobile = useMedia("(max-width: 1023px)");
  const { lines, total } = estimate(design);
  const [blob, setBlob] = useState<Blob | null>(null), [src, setSrc] = useState(""), [pic, setPic] = useState<Picture>("capturing"), [link, setLink] = useState<string | null>(null), pending = useRef<Promise<string | null> | null>(null);
  const [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState<Done | null>(null), [priceNote, setPriceNote] = useState("");
  const requestId = useRef(""), dialog = useRef<HTMLDivElement>(null), opener = useRef<Element | null>(null);
  const [days] = useState(() => upcomingDays().filter((d) => d.open && slotsFor(d.iso).length > 0)), slots = useMemo(() => (b.date ? slotsFor(b.date) : []), [b.date]);
  const okName = isValidName(b.name), okPhone = isValidPhone(b.phone), okDate = days.some((d) => d.iso === b.date), okTime = slots.includes(b.time), valid = okName && okPhone && okDate && okTime;

  // the picture is uploaded while the customer types, so sending stays one tap
  const upload = (img: Blob) => {
    setPic("uploading");
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15_000);
    const p = fetch("/api/preview", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: img, signal: ctl.signal })
      .then(async (r) => { if (r.status === 501) { setPic("local"); return null; } const j = r.ok ? ((await r.json()) as { url?: string }) : null; if (j?.url) { setLink(j.url); setPic("linked"); return j.url; } setPic("failed"); return null; })
      .catch(() => { setPic("failed"); return null; }).finally(() => clearTimeout(t));
    pending.current = p; return p;
  };

  useEffect(() => {
    requestId.current = crypto.randomUUID(); opener.current = document.activeElement; lockScroll(true);
    useNailStore.getState().save(); // the design is on this device whatever happens next
    let gone = false, url = "";
    const id = requestAnimationFrame(async () => {
      const img = await renderOrderPreview().catch(() => null); if (gone) return;
      if (!img) return setPic("none");
      url = URL.createObjectURL(img); setBlob(img); setSrc(url); upload(img);
    });
    setTimeout(() => dialog.current?.querySelector<HTMLElement>("input,select,button")?.focus(), 60);
    return () => { gone = true; cancelAnimationFrame(id); if (url) URL.revokeObjectURL(url); lockScroll(false); (opener.current as HTMLElement | null)?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [busy, onClose]);

  /** a change after an order was prepared starts a new order, so the message always matches what is on screen */
  const edit = (p: Parameters<typeof b.set>[0]) => { b.set(p); setError(""); if (done) setDone(null); };

  const send = async () => {
    if (busy) return;
    if (!valid) { setTouched(true); dialog.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); return; }
    setBusy(true); setError(""); setPriceNote("");
    // The tab is opened inside the tap (browsers block windows opened later), then pointed at WhatsApp once the order is saved.
    const win = window.open("", "_blank");
    if (win) { try { win.opener = null; win.document.title = "Opening WhatsApp…"; win.document.body.innerHTML = '<p style="font:17px/1.5 system-ui,sans-serif;color:#590d24;padding:2rem">Saving your Beauty Place order and opening WhatsApp…</p>'; } catch { /* cross-origin guard in some browsers */ } }
    try {
      const previewUrl = link ?? (pending.current ? await Promise.race([pending.current, wait(12_000, null)]) : null);
      const fields = { name: b.name.trim(), phone: cleanPhone(b.phone), date: b.date, time: b.time, notes: b.notes.trim(), design, skin, collectionId: origin, clientTotal: total }, key = JSON.stringify(fields);
      const body: OrderRequest = { ...fields, requestId: lastSent?.key === key ? lastSent.id : requestId.current, previewUrl };
      const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = (await r.json().catch(() => ({}))) as { orderRef?: string; whatsappUrl?: string; stored?: boolean; error?: string; total?: number };
      if (!r.ok || !j.orderRef || !j.whatsappUrl) {
        win?.close();
        if (j.error === "price-changed" && typeof j.total === "number") return setPriceNote(`Prices were just updated: this design is now ${inr(j.total)}. Refresh the page to see the new price, then send again.`);
        if (j.error && FIELD[j.error]) { setTouched(true); return setError(FIELD[j.error]); }
        return setError(MESSAGES[j.error ?? ""] ?? MESSAGES.network);
      }
      // a later change to the design or details is a different order, with its own id
      lastSent = { key, id: body.requestId }; requestId.current = crypto.randomUUID();
      const opened = Boolean(win && !win.closed); if (opened) win!.location.href = j.whatsappUrl;
      setDone({ ref: j.orderRef, url: j.whatsappUrl, stored: Boolean(j.stored), opened });
    } catch { win?.close(); setError(MESSAGES.network); }
    finally { setBusy(false); }
  };

  const waiting = busy && (pic === "uploading" || pic === "capturing");
  const err = (ok: boolean, k: string) => (touched && !ok ? <span id={`oe-${k}`} className="mt-1.5 block text-[0.88rem] text-[#a3162a]">{FIELD[k]}</span> : null);
  const Preview = (
    <div className="flex gap-4 lg:block">
      <div className="relative aspect-[4/5] w-28 shrink-0 self-start overflow-hidden rounded-2xl bg-shell lg:w-full">
        {src ? <img src={src} alt="Your custom nail design on the 3D hand" className="size-full object-cover" />
          : <div className="grid size-full place-items-center"><div className="flex items-end gap-1">{FINGERS.map((f) => <NailGlyph key={f} shape={design[f].shape} length="medium" box={41} gloss fill={design[f].finish === "natural" ? "#EABDB0" : design[f].color} className={mobile ? "h-10 w-4" : "h-24 w-9"} />)}</div></div>}
        {pic === "capturing" && <span className="absolute inset-x-0 bottom-3 text-center text-[0.8rem] text-mute">Taking a picture…</span>}
      </div>
      <div className="min-w-0 flex-1 lg:mt-5">
        <p className="eyebrow text-mute">Estimated total</p>
        <p className="text-[2rem] font-bold tabular-nums leading-tight tracking-[-0.04em] text-burgundy">{inr(total)}</p>
        <p className="text-[0.78rem] leading-snug text-mute">For both hands. The salon confirms the final price.</p>
        <p className="mt-3 text-[0.84rem] leading-snug" aria-live="polite">
          {pic === "linked" ? "A link to this picture goes in your message." : pic === "uploading" ? "Adding a link to this picture…" : pic === "failed" ? "The picture couldn’t be uploaded. Your design is safe." : pic === "local" ? "Download the picture and attach it in WhatsApp after your message." : pic === "none" ? "Every finger of your design is written into the message." : ""}
        </p>
        <div className="mt-1 flex flex-wrap gap-x-4">
          {pic === "failed" && blob && <button className="link gap-1.5 text-[0.86rem]" onClick={() => upload(blob)}><RotateCw size={15} strokeWidth={1.6} />Try again</button>}
          {blob && <button className="link gap-1.5 text-[0.86rem]" onClick={() => downloadBlob(blob, "beauty-place-design.jpg")}><Download size={15} strokeWidth={1.6} />Download</button>}
        </div>
      </div>
    </div>
  );
  const Breakdown = (
    <details className="group mt-5 hidden text-[0.86rem] lg:block">
      <summary className="cursor-pointer list-none font-semibold">Price and design details <span className="text-mute group-open:hidden">+</span></summary>
      <ul className="mt-2 space-y-1 text-mute">{FINGERS.map((f) => <li key={f}><span className="font-medium text-ink">{FINGER_LABEL[f]}</span>: {describeNail(design[f]).toLowerCase()}</li>)}</ul>
      <dl className="mt-3">{lines.map((l) => <div key={l.id} className="flex justify-between border-t border-ink/8 py-1.5"><dt>{l.label}</dt><dd className="tabular-nums">{inr(l.amount)}</dd></div>)}</dl>
    </details>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center lg:items-center" data-lenis-prevent>
      <motion.button aria-label="Close" tabIndex={-1} onClick={() => !busy && onClose()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-wine/40 backdrop-blur-[3px]" />
      <motion.div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="order-title" initial={mobile ? { y: "100%" } : { opacity: 0, y: 24, scale: 0.98 }} animate={mobile ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }} exit={mobile ? { y: "100%" } : { opacity: 0, y: 16 }} transition={{ type: "tween", duration: 0.45, ease: [0.22, 0.8, 0.2, 1] }}
        className="relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-ivory shadow-[0_40px_90px_-40px_rgba(89,13,36,.55)] lg:max-h-[88svh] lg:max-w-[58rem] lg:rounded-[1.75rem]">
        <button onClick={onClose} disabled={busy} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full hover:bg-burgundy/8 disabled:opacity-30"><X size={19} strokeWidth={1.5} /></button>
        <div className="overflow-y-auto overscroll-contain px-5 pb-5 pt-6 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-10 lg:p-9">
          <aside className="mb-6 lg:mb-0">{Preview}{Breakdown}</aside>
          {!done ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); void send(); }} className="min-w-0">
              <p className="eyebrow mb-2 text-burgundy">Order on WhatsApp</p>
              <h2 id="order-title" className="mb-6 text-[clamp(2.1rem,4vw,2.8rem)] text-burgundy">Your <span className="italic">order</span></h2>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <label className="block sm:col-span-2"><span className="text-[0.9rem] font-medium">Full name</span><input className="field" autoComplete="name" value={b.name} onChange={(e) => edit({ name: e.target.value })} aria-invalid={touched && !okName} aria-describedby="oe-name" />{err(okName, "name")}</label>
                <label className="block sm:col-span-2"><span className="text-[0.9rem] font-medium">WhatsApp number</span><input className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={b.phone} onChange={(e) => edit({ phone: e.target.value })} aria-invalid={touched && !okPhone} aria-describedby="oe-phone" />{err(okPhone, "phone")}</label>
                <label className="block"><span className="text-[0.9rem] font-medium">Preferred date</span><select className="field" value={okDate ? b.date : ""} onChange={(e) => edit({ date: e.target.value, time: "" })} aria-invalid={touched && !okDate} aria-describedby="oe-date"><option value="" disabled>Choose a day</option>{days.map((d) => <option key={d.iso} value={d.iso}>{niceDate(d.iso)}</option>)}</select>{err(okDate, "date")}</label>
                <label className="block"><span className="text-[0.9rem] font-medium">Preferred time</span><select className="field" value={okTime ? b.time : ""} disabled={!okDate} onChange={(e) => edit({ time: e.target.value })} aria-invalid={touched && !okTime} aria-describedby="oe-time"><option value="" disabled>{okDate ? (slots.length ? "Choose a time" : "No times left that day") : "Pick a day first"}</option>{slots.map((t) => <option key={t} value={t}>{niceTime(t)}</option>)}</select>{err(okTime, "time")}</label>
                <label className="block sm:col-span-2"><span className="text-[0.9rem] font-medium">Additional notes <span className="font-normal text-mute">(optional)</span></span><textarea className="field resize-none" rows={2} maxLength={600} placeholder="The occasion, allergies, anything we should know" value={b.notes} onChange={(e) => edit({ notes: e.target.value })} /></label>
              </div>
              {(error || priceNote) && <p role="alert" className="mt-5 border-l-2 border-[#a3162a] bg-shell px-4 py-3 text-[0.92rem]">{priceNote || error}</p>}
              <div className="sticky bottom-0 -mx-5 mt-6 bg-ivory px-5 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mx-0 lg:p-0">
                <button type="submit" className="btn w-full" disabled={busy} aria-busy={busy}><WhatsAppIcon size={19} />{busy ? (waiting ? "Adding your design picture…" : "Saving your order…") : error ? "Try again" : "Send Order on WhatsApp"}</button>
                <p className="mt-2.5 text-center text-[0.8rem] text-mute">WhatsApp opens with your order written out. Your appointment will be confirmed by our team on WhatsApp.</p>
              </div>
            </form>
          ) : (
            <div className="min-w-0" aria-live="polite">
              <p className="eyebrow mb-2 text-burgundy">Order {done.ref}</p>
              <h2 id="order-title" className="mb-5 text-[clamp(2.1rem,4vw,2.8rem)] text-burgundy">{done.opened ? <>Now tap send <span className="italic">in WhatsApp.</span></> : <>Open <span className="italic">WhatsApp</span></>}</h2>
              <p className="text-[1rem]">{done.opened ? "Your order is written out in WhatsApp. It reaches us when you press Send there." : "Your browser didn’t open WhatsApp on its own. Tap below: your order is already written out."}</p>
              <p className="mt-4 border-l-2 border-burgundy pl-4 text-[0.95rem]">Nothing is confirmed yet. Your appointment will be confirmed by our team on WhatsApp.</p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                {/* a button rather than a link, so the WhatsApp address (and the business number in it) never shows on hover */}
                <button type="button" onClick={() => window.open(done.url, "_blank", "noopener,noreferrer")} className="btn"><WhatsAppIcon size={19} />{done.opened ? "Open WhatsApp again" : "Open WhatsApp"}</button>
                <button className="link" onClick={onClose}>Back to the studio</button>
              </div>
              <p className="mt-5 text-[0.84rem] text-mute">Keep your reference, {done.ref}, in case you need to ask about this order.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
