"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { FINGERS, FINGER_LABEL, LENGTHS, type Length } from "@/data/nailOptions";
import { SERVICES } from "@/data/services";
import { inr } from "@/data/pricing";
import { BOOKING_IS_LIVE, niceDate, niceTime, saveAppointment, slotsFor, takenSlots, upcomingDays } from "@/lib/booking";
import { cleanPhone, isValidName, isValidPhone, type BookingRequest } from "@/lib/whatsapp";
import { downloadBlob } from "@/lib/preview";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { describeForm, describeNail } from "@/lib/describe";
import { estimate } from "@/lib/estimate";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useBookingStore } from "@/store/bookingStore";
import { useNailStore } from "@/store/nailStore";
const BOX: Record<Length, number> = { natural: 28, short: 33, medium: 41, long: 51, xl: 63 };
const STEPS = [["Choose your", "service"], ["Pick a", "time"], ["Your", "details"], ["Check", "everything"], ["Send on", "WhatsApp"]];

/** `whatsappReady` comes from the server: false while WHATSAPP_NUMBER is not configured. */
export function BookingFlow({ whatsappReady }: { whatsappReady: boolean }) {
  const b = useBookingStore(), design = useNailStore((s) => s.design), est = estimate(design), svc = SERVICES.find((s) => s.id === b.service), custom = b.service === "custom";
  const [days, setDays] = useState<ReturnType<typeof upcomingDays>>([]), [taken, setTaken] = useState<string[] | null>([]), [touched, setTouched] = useState(false);
  const [upload, setUpload] = useState<"idle" | "uploading" | "failed">("idle"), [sent, setSent] = useState(false), [cooling, setCooling] = useState(false), lastSend = useRef(0), recorded = useRef(""), [previewSrc, setPreviewSrc] = useState("");
  useEffect(() => setDays(upcomingDays()), []);
  // a reload on this page brings back the design saved in the studio
  useEffect(() => { const n = useNailStore.getState(); if (!n.past.length) n.restore(); }, []);
  useEffect(() => { if (!b.preview) return setPreviewSrc(""); const u = URL.createObjectURL(b.preview); setPreviewSrc(u); return () => URL.revokeObjectURL(u); }, [b.preview]);
  useEffect(() => { let live = true; if (b.date) takenSlots(b.date).then((t) => live && setTaken(t)); return () => { live = false; }; }, [b.date]);
  const slots = useMemo(() => (b.date ? slotsFor(b.date) : []), [b.date]), phone = cleanPhone(b.phone), okPhone = isValidPhone(b.phone), okName = isValidName(b.name);
  const total = custom ? est.total : svc?.price ?? null, title = custom ? "My custom nail design" : svc?.name ?? "", can = [true, Boolean(b.date && b.time), okName && okPhone, true][b.step] ?? false;
  const go = (n: number) => { b.set({ step: n }); setTouched(false); setSent(false); window.scrollTo({ top: 0 }); }, next = () => { if (b.step === 2 && !can) return setTouched(true); if (can) go(b.step + 1); };
  // the preview link is prepared while the customer reviews, so sending stays a single tap
  useEffect(() => {
    if (b.step < 3 || !custom || !b.preview || b.previewUrl || upload !== "idle") return;
    setUpload("uploading"); const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15_000);
    fetch("/api/preview", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: b.preview, signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null)).then((j: { url?: string } | null) => { if (j?.url) { b.set({ previewUrl: j.url }); setUpload("idle"); } else setUpload("failed"); })
      .catch(() => setUpload("failed")).finally(() => clearTimeout(t));
  }, [b, custom, upload]);
  const ready = Boolean(b.date && b.time && okName && okPhone), preparing = upload === "uploading" && !b.previewUrl;
  const payload = useMemo(() => JSON.stringify({ kind: "booking", name: b.name.trim(), phone, date: b.date, time: b.time, notes: b.notes.trim(), service: b.service, design: custom ? design : null, previewUrl: custom ? b.previewUrl : null } satisfies BookingRequest), [b.name, phone, b.date, b.time, b.notes, b.service, custom, design, b.previewUrl]);
  /** The form posts to /api/whatsapp in a new tab, which redirects to WhatsApp. A second tap within a few seconds is ignored. */
  const send = (e: React.FormEvent) => {
    if (!ready || !whatsappReady || Date.now() - lastSend.current < 4000) return e.preventDefault();
    lastSend.current = Date.now(); setSent(true); setCooling(true); setTimeout(() => setCooling(false), 4000);
    // with Supabase configured the request is also kept on record, once per distinct booking
    if (BOOKING_IS_LIVE && recorded.current !== payload) { recorded.current = payload; void saveAppointment({ name: b.name.trim(), phone, service: title, date: b.date, time: b.time, notes: b.notes.trim(), estimate: total, design: custom ? design : null }); }
  };
  const Glyphs = () => <div className="flex items-end gap-1">{FINGERS.map((f) => <NailGlyph key={f} shape={design[f].shape} length={design[f].length} box={BOX[FINGERS.reduce((m, x) => (LENGTHS.indexOf(design[x].length) > LENGTHS.indexOf(m) ? design[x].length : m), "natural" as Length)]} gloss fill={design[f].finish === "natural" ? "#EABDB0" : design[f].color} className="h-24 w-9" />)}</div>;
  const [t1, t2] = STEPS[b.step];
  return (
    <div className="relative z-20 min-h-svh bg-ivory pb-36 pt-[calc(var(--bar)+env(safe-area-inset-top)+1.5rem)]">
      <div className="gutter mx-auto max-w-[78rem]">
        {!whatsappReady && <p className="mb-6 border-l-2 border-burgundy bg-shell px-4 py-3 text-[0.95rem]"><strong>WhatsApp booking is being set up.</strong> You can plan every step now; sending opens once the salon connects its WhatsApp. Your design is saved on this device.</p>}
        <div className="mb-6 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={b.step + 1} aria-label="Booking progress">{STEPS.map((_, i) => <i key={i} className={`h-[3px] flex-1 transition-colors duration-500 ${i <= b.step ? "bg-burgundy" : "bg-ink/15"}`} />)}</div>
        <AnimatePresence mode="wait" initial={false}><motion.div key={b.step} initial={{ opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.32 }}>
          <h1 className="mb-9 text-[clamp(2.7rem,7vw,6.4rem)] text-burgundy">{t1} <span className="italic">{t2}</span></h1>
          {b.step === 0 && <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            <div><button aria-pressed={custom} onClick={() => b.set({ service: "custom" })} className="w-full bg-shell p-5 text-left outline-2 outline-offset-[-2px] outline-transparent aria-pressed:outline-burgundy md:p-7"><Glyphs /><span className="display mt-5 block text-[1.9rem]">My custom nail design</span><span className="mt-1 block text-mute">{describeForm(design.index)} nails, about {inr(est.total)}</span></button><Link href="/studio" className="link mt-2">Change the design</Link></div>
            <fieldset><legend className="mb-2 text-[1.02rem]">Or choose a service</legend>{SERVICES.map((s) => <button key={s.id} type="button" aria-pressed={b.service === s.id} onClick={() => b.set({ service: s.id })} className="group flex min-h-14 w-full items-center gap-3 border-b border-ink/15 text-left"><i className="size-3 rounded-full border border-ink/50 group-aria-pressed:border-burgundy group-aria-pressed:bg-burgundy" /><span className="flex-1 text-[1.05rem] group-aria-pressed:font-semibold">{s.name}</span><span className="text-[0.92rem] tabular-nums text-mute">{s.price ? `${inr(s.price)}${s.unit ? ` ${s.unit}` : ""}` : "On consultation"}</span></button>)}</fieldset></div>}
          {b.step === 1 && <div><div className="no-bar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-2 lg:mx-0 lg:grid lg:grid-cols-7 lg:px-0">{days.map((d) => <button key={d.iso} disabled={!d.open} aria-pressed={b.date === d.iso} aria-label={`${niceDate(d.iso)}${d.open ? "" : ", closed"}`} onClick={() => b.set({ date: d.iso, time: "" })} className="flex w-[4.6rem] shrink-0 flex-col items-center gap-1 bg-shell py-3 transition-colors disabled:bg-transparent disabled:opacity-40 aria-pressed:bg-burgundy aria-pressed:text-ivory lg:w-auto"><span className="text-[0.85rem]">{d.date.toLocaleDateString("en-IN", { weekday: "short" })}</span><span className="text-[1.6rem] font-medium leading-none tabular-nums">{d.date.getDate()}</span><span className="text-[0.85rem]">{d.open ? d.date.toLocaleDateString("en-IN", { month: "short" }) : "Closed"}</span></button>)}</div>
            <div className="mt-9">{!b.date ? <p className="text-mute">Choose a day to see its times.</p> : <><p className="mb-3 text-[1.05rem] font-medium">{niceDate(b.date)}</p>{taken === null && <p className="mb-3 text-burgundy">We couldn’t check which times are free. The salon will confirm yours.</p>}<div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:max-w-[40rem]">{slots.map((t) => <button key={t} disabled={taken?.includes(t)} aria-pressed={b.time === t} onClick={() => b.set({ time: t })} className="min-h-12 border border-ink/30 tabular-nums disabled:border-ink/10 disabled:text-ink/35 disabled:line-through aria-pressed:border-burgundy aria-pressed:bg-burgundy aria-pressed:text-ivory">{niceTime(t)}</button>)}</div>{!slots.length && <p>No times left on this day. Please pick another.</p>}</>}</div></div>}
          {b.step === 2 && <form id="details" noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="max-w-[38rem] space-y-8">
            <label className="block"><span className="font-medium">Full name</span><input className="field" autoComplete="name" value={b.name} onChange={(e) => b.set({ name: e.target.value })} aria-invalid={touched && !okName} aria-describedby="e-name" />{touched && !okName && <span id="e-name" className="mt-1.5 block text-[0.92rem] text-[#ff8f9f]">Enter your name so the salon knows who to expect.</span>}</label>
            <label className="block"><span className="font-medium">Phone number</span><input className="field" type="tel" inputMode="tel" autoComplete="tel" value={b.phone} onChange={(e) => b.set({ phone: e.target.value })} aria-invalid={touched && !okPhone} aria-describedby="e-phone" />{touched && !okPhone && <span id="e-phone" className="mt-1.5 block text-[0.92rem] text-[#ff8f9f]">Enter a 10-digit Indian mobile number.</span>}</label>
            <label className="block"><span className="font-medium">Notes <span className="font-normal text-mute">(optional)</span></span><textarea className="field resize-none" rows={3} maxLength={600} placeholder="Allergies, the occasion, or anything else" value={b.notes} onChange={(e) => b.set({ notes: e.target.value })} /></label></form>}
          {b.step === 3 && <div className="grid gap-12 lg:grid-cols-2 lg:gap-20"><dl className="text-[1.05rem]">{[["Service", title, 0], ["When", `${niceDate(b.date)}, ${niceTime(b.time)}`, 1], ["Name", b.name, 2], ["Phone", b.phone, 2], ...(b.notes ? [["Notes", b.notes, 2] as const] : [])].map(([k, v, n]) => <div key={k as string} className="flex items-baseline gap-4 border-b border-ink/15 py-3.5"><dt className="w-20 shrink-0 text-mute">{k}</dt><dd className="flex-1 break-words font-medium">{v}</dd><button className="min-h-11 text-[0.92rem] underline underline-offset-4" aria-label={`Change ${String(k).toLowerCase()}`} onClick={() => go(n as number)}>Change</button></div>)}</dl>
            <div className="bg-shell p-5 md:p-7">{custom ? <><Glyphs /><ul className="mb-5 mt-5 space-y-1 text-[0.95rem]">{FINGERS.map((f) => <li key={f}><span className="font-medium">{FINGER_LABEL[f]}</span>: {describeNail(design[f]).toLowerCase()}</li>)}</ul>{est.lines.map((l) => <p key={l.id} className="flex justify-between border-t border-ink/12 py-2 text-[0.97rem]"><span>{l.label}</span><span className="tabular-nums">{inr(l.amount)}</span></p>)}</> : <p className="mb-4">{svc?.description}</p>}<p className="flex items-baseline justify-between border-t border-ink/40 pt-3"><span className="font-semibold">Estimated total</span><span className="text-[1.8rem] font-medium tabular-nums">{total !== null ? inr(total) : "On consultation"}</span></p><p className="text-[0.88rem] text-mute">Sample prices. The salon confirms the final amount.</p></div></div>}
          {b.step === 4 && <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
            <div aria-live="polite">
              {!sent ? <p className="text-[length:var(--text-lede)]">{title} on {niceDate(b.date)} at {niceTime(b.time)}. WhatsApp opens with your booking written out. Check it, then tap send.</p>
                : <p className="display text-[clamp(2rem,4vw,2.8rem)] text-burgundy">Now tap send <span className="italic">in WhatsApp.</span></p>}
              <p className="mt-5 border-l-2 border-burgundy pl-4 text-[1.05rem]">Your appointment will be confirmed by our team on WhatsApp.</p>
              <form method="post" action="/api/whatsapp" target="_blank" onSubmit={send} className="mt-8 flex flex-wrap items-center gap-4">
                <input type="hidden" name="payload" value={payload} />
                <button className="btn" disabled={!whatsappReady || !ready || preparing || cooling}><WhatsAppIcon size={19} />{preparing ? "Preparing your preview" : sent ? "Open WhatsApp again" : "Send Booking on WhatsApp"}</button>
                {sent && <Link href="/" onClick={b.clear} className="link">Back to the homepage</Link>}
              </form>
              {sent && <p className="mt-4 text-[0.95rem] text-mute">Nothing is booked until our team replies. If WhatsApp didn’t open, use the button again.</p>}
              {!ready && <p className="mt-4 text-[0.95rem]">Some details are missing. <button className="underline underline-offset-4" onClick={() => go(b.date && b.time ? 2 : 1)}>Add them</button></p>}
            </div>
            {custom && <div className="bg-shell p-5 md:p-7">
              {previewSrc ? <img src={previewSrc} alt="Your nail design on the 3D hand" className="aspect-[4/5] w-full object-cover" /> : <Glyphs />}
              <p className="mt-4 text-[0.95rem]">{b.previewUrl ? "A link to this picture is included in your message." : preparing ? "Adding a link to this picture…" : previewSrc ? "Download your design, then attach it in WhatsApp after your message." : "Every finger of your design is written into the message."}</p>
              {b.preview && <button className="link mt-1 gap-2" onClick={() => downloadBlob(b.preview!, "beauty-place-design.jpg")}><Download size={17} strokeWidth={1.5} />Download Design</button>}
            </div>}
          </div>}
        </motion.div></AnimatePresence>
      </div>
      {!sent && <div className="fixed inset-x-0 bottom-0 z-30 bg-ivory shadow-[0_-1px_0_rgba(247,215,219,.15)]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}><div className="gutter mx-auto flex max-w-[78rem] items-center justify-between py-3">{b.step > 0 ? <button className="link" onClick={() => go(b.step - 1)}>Back</button> : <span className="text-mute">{total !== null ? `Estimate ${inr(total)}` : "Price on consultation"}</span>}{b.step < 4 && <button className="btn small" disabled={b.step === 1 && !can} onClick={next}>{["Choose a time", "Add your details", "Review booking", "Looks right"][b.step]}</button>}</div></div>}
    </div>
  );
}
