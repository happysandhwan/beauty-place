"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, ChevronDown, Download, Redo2, RotateCcw, ScanSearch, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import gsap from "gsap";
import { FINGERS, FINGER_LABEL, colourName, type Finger } from "@/data/nailOptions";
import { inr, PRICES_ARE_PLACEHOLDERS } from "@/data/pricing";
import { describeForm, describeNail } from "@/lib/describe";
import { estimate } from "@/lib/estimate";
import { useMedia } from "@/lib/hooks";
import { bridge, stage } from "@/lib/stage";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";
import { useBookingStore } from "@/store/bookingStore";
import { downloadBlob, renderPreview } from "@/lib/preview";
import { OptionPanel, TABS, type Tab } from "./OptionPanel";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { OrderModal } from "@/components/order/OrderModal";

export const VIEWS = [{ id: "front", label: "Front", theta: 0, phi: 18 }, { id: "nails", label: "Nails", theta: 0, phi: 42 }, { id: "side", label: "Side", theta: 52, phi: 20 }, { id: "thumb", label: "Thumb", theta: 40, phi: 34 }] as const;
type View = (typeof VIEWS)[number]["id"];
/** close-up targets when one finger is being edited */
const CLOSE: Record<Finger, [number, number, number]> = { thumb: [6.6, 1.4, -3.4], index: [2.2, 8.6, -2], middle: [-0.8, 9.2, -2], ring: [-3.3, 7.8, -1.8], pinky: [-5.2, 5, -1.4] };

export function Studio() {
  const mobile = useMedia("(max-width: 1023px)"), s = useNailStore(), webgl = useStoryStore((x) => x.webgl), ready = useStoryStore((x) => x.ready);
  const [tab, setTab] = useState<Tab>("shape"), [view, setView] = useState<View>("front"), [near, setNear] = useState(false), [note, setNote] = useState(""), [sheet, setSheet] = useState(false), { lines, total } = estimate(s.design);
  const say = (t: string) => { setNote(t); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setNote(""), 2600); }, timer = useRef(0);

  useEffect(() => {
    stage.mode = "studio"; stage.intro = 0; Object.assign(stage.bottle, { show: 0, open: 0 });
    Object.assign(stage.light, { env: 1, key: 2.1, rot: 0.35, shadow: 0.12 }); Object.assign(stage.pose, { fan: 0.35, drape: 0, close: 0.65 }); Object.assign(stage.hand, { rx: 0, ry: 0, rz: 3 });
    // stored design comes back on the first visit; a design carried in from the story or a collection wins
    if (!useNailStore.getState().past.length && useNailStore.getState().restore()) say("Your saved design is back");
  }, []);
  const close = near && s.selected !== "all";
  useEffect(() => {
    const v = VIEWS.find((x) => x.id === view)!, f = close ? CLOSE[s.selected as Finger] : null;
    gsap.to(stage.orbit, { theta: 0, phi: 0, zoom: 1, duration: 0.6 });
    Object.assign(stage.shot, f ? { theta: s.selected === "thumb" ? 40 : v.theta, phi: Math.max(v.phi, 32), dist: mobile ? 38 : 20, tx: f[0], ty: f[1], tz: f[2], sx: 0, sy: mobile ? 0.24 : -0.02, roll: 0 }
      : view === "nails" ? { theta: 0, phi: 40, dist: mobile ? 82 : 42, tx: -0.8, ty: mobile ? 6 : 5.4, tz: -2, sx: 0, sy: mobile ? 0.19 : -0.05, roll: 0 } : { theta: v.theta, phi: v.phi, dist: mobile ? 112 : 63, tx: 0, ty: mobile ? 3 : 2.4, tz: -1, sx: 0, sy: mobile ? 0.17 : -0.02, roll: 0 });
  }, [view, close, s.selected, mobile]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).tagName === "INPUT") return; e.preventDefault(); const st = useNailStore.getState(); if (e.shiftKey) st.redo(); else st.undo(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);

  // --- drag to orbit, wheel or pinch to zoom, tap a nail to pick it
  const ptr = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), pinch = useRef(0);
  const zoom = (k: number) => { stage.orbit.zoom = Math.min(2.8, Math.max(0.7, stage.orbit.zoom * k)); };
  const down = (e: React.PointerEvent) => { gsap.killTweensOf(stage.orbit); e.currentTarget.setPointerCapture(e.pointerId); ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = 0; };
  const moveP = (e: React.PointerEvent) => {
    const p = ptr.current.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current += Math.abs(dx) + Math.abs(dy);
    if (ptr.current.size === 2) { const [a, b] = [...ptr.current.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch.current) zoom(d / pinch.current); pinch.current = d; return; }
    stage.orbit.theta -= dx * 0.35; stage.orbit.phi = Math.min(70, Math.max(-70, stage.orbit.phi + dy * 0.28));
  };
  const up = (e: React.PointerEvent) => { const tap = ptr.current.size === 1 && moved.current < 6; ptr.current.delete(e.pointerId); pinch.current = 0; if (tap) { const f = bridge.pick?.((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)); if (f) s.select(f as Finger); } };
  const resetCamera = () => { setNear(false); setView("front"); gsap.to(stage.orbit, { theta: 0, phi: 0, zoom: 1, duration: 0.6 }); };

  const download = async () => { const b = await renderPreview("image/png", 1600, 2000); if (!b) return say("The preview needs WebGL to export"); downloadBlob(b, "beauty-place-design.png"); say("Preview downloaded"); };
  // Book This Design: keep the design on this device, take a picture of it for WhatsApp, then pick a time
  const router = useRouter(), [leaving, setLeaving] = useState(false), [ordering, setOrdering] = useState(false);
  // Order on WhatsApp: details, a picture of the design and the order are handled in the modal without leaving the studio
  const order = () => { setSheet(false); setOrdering(true); };
  const book = async () => {
    if (leaving) return; setLeaving(true); s.save();
    const preview = await renderPreview("image/jpeg", 1080, 1350).catch(() => null);
    useBookingStore.getState().set({ service: "custom", step: 1, preview, previewUrl: null }); router.push("/book");
  };
  const tool = "grid size-10 place-items-center rounded-full transition-colors hover:bg-burgundy/10 disabled:opacity-30 disabled:hover:bg-transparent", I = { size: 18, strokeWidth: 1.5 };
  const nailFill = (f: Finger) => (s.design[f].finish === "natural" ? "#EABDB0" : s.design[f].color);
  const Tools = (
    <div className="flex items-center" role="toolbar" aria-label="Design tools">
      <button className={tool} aria-label="Undo" title="Undo" disabled={!s.past.length} onClick={s.undo}><Undo2 {...I} /></button><button className={tool} aria-label="Redo" title="Redo" disabled={!s.future.length} onClick={s.redo}><Redo2 {...I} /></button>
      <button className={tool} aria-label="Reset design" title="Reset design" onClick={() => { s.reset(); say("Design reset. Undo brings it back"); }}><RotateCcw {...I} /></button>
      <button className={tool} aria-label="Save design" title="Save design" onClick={() => say(s.save() ? "Design saved on this device" : "This browser blocked saving")}><Bookmark {...I} /></button><button className={tool} aria-label="Download preview" title="Download preview" onClick={download}><Download {...I} /></button>
    </div>
  );
  // fingers: little lacquered nails that rise when chosen
  const Fingers = (
    <div className="flex items-end justify-center gap-0.5" role="group" aria-label="Choose which nails to edit">
      <button aria-pressed={s.selected === "all"} onClick={() => s.select("all")} className="mr-1 min-h-10 rounded-full px-3.5 text-[0.8rem] font-semibold transition-colors aria-pressed:bg-burgundy aria-pressed:text-ivory">All</button>
      {FINGERS.map((f) => <button key={f} aria-pressed={s.selected === f} onClick={() => s.select(f)} className="group flex min-h-11 w-[2.9rem] flex-col items-center gap-0.5 pt-1 text-[0.72rem] font-semibold"><NailGlyph shape={s.design[f].shape} length="medium" box={41} gloss fill={nailFill(f)} className="h-8 w-[1.15rem] transition-transform duration-500 ease-silk group-hover:-translate-y-0.5 group-aria-pressed:-translate-y-1.5" /><span className="opacity-60 transition-opacity group-aria-pressed:opacity-100">{FINGER_LABEL[f]}</span><i className="h-[3px] w-[3px] rounded-full bg-burgundy opacity-0 transition-opacity group-aria-pressed:opacity-100" /></button>)}
    </div>
  );
  const Tabs = (
    <div role="tablist" aria-label="Customisation" className="no-bar relative flex gap-1 overflow-x-auto lg:flex-wrap">
      {TABS.map((t, i) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={(e) => { setTab(t.id); e.currentTarget.parentElement!.scrollTo({ left: e.currentTarget.offsetLeft - 90, behavior: "smooth" }); }} className="relative min-h-10 shrink-0 rounded-full px-3.5 text-[0.84rem] font-semibold transition-colors duration-300 hover:bg-burgundy/8 aria-selected:text-ivory">
        {tab === t.id && <motion.i layoutId="studio-tab" className="absolute inset-0 rounded-full bg-burgundy" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span className="relative"><span className="mr-1.5 text-[0.68rem] opacity-50">0{i + 1}</span>{t.label}</span></button>)}
    </div>
  );
  const Lines = <dl className="text-[0.9rem]">{lines.map((l) => <div key={l.id} className="flex justify-between gap-4 border-b border-ink/8 py-2"><dt>{l.label}{l.detail && <span className="text-mute"> · {l.detail.toLowerCase()}</span>}</dt><dd className="tabular-nums">{inr(l.amount)}</dd></div>)}</dl>;
  const Total = <><p className="flex items-baseline justify-between pt-4"><span className="eyebrow text-mute">Estimated total</span><motion.span key={total} initial={{ opacity: 0.3, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-[2rem] font-bold tabular-nums tracking-[-0.04em] text-burgundy">{inr(total)}</motion.span></p>{PRICES_ARE_PLACEHOLDERS && <p className="mt-1 text-[0.78rem] leading-snug text-mute">Sample prices for both hands. The salon confirms the final amount.</p>}<button onClick={order} className="btn mt-4 w-full"><WhatsAppIcon size={18} />Order on WhatsApp</button><p className="mt-1 text-center text-[0.76rem] text-mute">or <button onClick={book} disabled={leaving} className="underline underline-offset-2 hover:text-burgundy">plan your visit step by step</button></p></>;

  return (
    <div className="relative h-svh overflow-clip">
      <div className="fixed inset-0 z-0" style={{ background: "radial-gradient(120% 80% at 50% 38%, #FFF8F7 0%, #F9E4E7 52%, #F0CFD6 100%)" }} /><h1 className="sr-only">Nail Studio</h1>
      <span aria-hidden className="display pointer-events-none fixed inset-x-0 top-[44%] z-[1] -translate-y-1/2 text-center text-[clamp(6rem,21vw,22rem)] leading-none text-burgundy/[0.045]">Atelier</span>
      {!webgl && <div className="fixed inset-x-0 top-24 z-[1] text-center"><img src="/images/signature.webp" alt="" className="mx-auto h-[40svh]" /><p className="px-6 text-[0.95rem]">This device can’t show the live 3D hand. Your choices and price still update below.</p></div>}
      {webgl && !ready && <p className="eyebrow fixed left-1/2 top-[30svh] z-[1] -translate-x-1/2 text-mute lg:top-1/2">Preparing your hand</p>}
      <div data-cursor="Drag" className="absolute inset-0 z-20 cursor-grab touch-none active:cursor-grabbing" role="img" aria-label="Interactive 3D hand. Drag to turn, pinch or scroll to zoom, tap a nail to select it." onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={(e) => ptr.current.delete(e.pointerId)} onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.0012))} />
      <p role="status" className={`pointer-events-none absolute left-1/2 top-[5.4rem] z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-burgundy px-4 py-2 text-[0.85rem] font-medium text-ivory shadow-lg transition-all duration-500 ease-silk ${note ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"}`}>{note}</p>

      {!mobile ? (
        <>
          <aside data-lenis-prevent className="glass no-bar absolute bottom-5 left-[var(--gutter)] top-[calc(var(--bar)+0.25rem)] z-30 flex w-[22.5rem] flex-col overflow-hidden rounded-[1.75rem]">
            <div className="px-5 pt-5"><p className="eyebrow mb-3 text-burgundy">The atelier</p>{Tabs}</div>
            <div className="no-bar mt-3 min-h-0 flex-1 overflow-y-auto border-t border-ink/8 px-5 pb-6 pt-5"><AnimatePresence mode="wait" initial={false}><motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28 }}><OptionPanel tab={tab} /></motion.div></AnimatePresence></div>
          </aside>
          <div className="pointer-events-none absolute inset-x-[25rem] bottom-5 z-30 flex flex-col items-center gap-2.5 [&>*]:pointer-events-auto">
            <div className="glass flex items-center gap-0.5 rounded-full p-1 text-[0.8rem] font-semibold">{VIEWS.map((v) => <button key={v.id} aria-pressed={view === v.id && !close} onClick={() => { setView(v.id); setNear(false); }} className="min-h-9 rounded-full px-3 transition-colors aria-pressed:bg-ink aria-pressed:text-ivory">{v.label}</button>)}
              <i className="mx-1 h-4 w-px bg-ink/15" /><button className={tool} aria-label="Zoom out" onClick={() => zoom(0.8)}><ZoomOut {...I} /></button><button className={tool} aria-label="Zoom in" onClick={() => zoom(1.25)}><ZoomIn {...I} /></button><button onClick={resetCamera} className="min-h-9 rounded-full px-3 hover:bg-burgundy/8">Reset</button>
              <button aria-pressed={close} disabled={s.selected === "all"} onClick={() => setNear(!near)} className="flex min-h-9 items-center gap-1.5 rounded-full px-3 disabled:opacity-35 aria-pressed:bg-ink aria-pressed:text-ivory"><ScanSearch size={16} strokeWidth={1.5} />Close-up</button></div>
            <div className="glass rounded-full px-2 py-1">{Fingers}</div>
          </div>
          <aside data-lenis-prevent className="glass no-bar absolute bottom-5 right-[var(--gutter)] top-[calc(var(--bar)+0.25rem)] z-30 flex w-[21rem] flex-col rounded-[1.75rem] px-5 pb-5 pt-3">
            <div className="-mr-2 mb-2 flex justify-end">{Tools}</div><div className="no-bar min-h-0 flex-1 overflow-y-auto"><h2 className="mb-4 text-[2.2rem]">Your <span className="italic">design</span></h2>
            <ul className="mb-5 space-y-0.5">{FINGERS.map((f) => <li key={f}><button onClick={() => s.select(f)} aria-pressed={s.selected === f} className="flex w-full items-start gap-3 rounded-xl px-2 py-1.5 text-left text-[0.86rem] leading-snug transition-colors hover:bg-burgundy/5 aria-pressed:bg-burgundy/8"><i className="mt-[2px] size-4 shrink-0 rounded-full shadow-[inset_0_-2px_3px_rgba(0,0,0,.18),inset_0_2px_2px_rgba(255,255,255,.5)]" style={{ background: nailFill(f) }} /><span><span className="block font-semibold">{FINGER_LABEL[f]} <span className="font-normal text-mute">· {describeForm(s.design[f]).toLowerCase()}</span></span><span className="text-mute">{describeNail(s.design[f])}</span></span></button></li>)}</ul>
            {Lines}</div>{Total}
          </aside>
        </>
      ) : (
        <>
          <div className="absolute inset-x-0 top-[calc(var(--bar)+env(safe-area-inset-top)-0.4rem)] z-30 flex justify-between px-3"><div className="glass rounded-full">{Tools}</div><button aria-pressed={close} disabled={s.selected === "all"} onClick={() => setNear(!near)} aria-label="Close-up of the selected nail" className={`${tool} glass aria-pressed:bg-burgundy aria-pressed:text-ivory`}><ScanSearch {...I} /></button></div>
          <section aria-label="Customise" className="absolute inset-x-0 bottom-0 z-30 flex h-[52svh] flex-col rounded-t-[1.75rem] bg-ivory shadow-[0_-20px_50px_-30px_rgba(89,13,36,.35)]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
            <i className="mx-auto mt-2 block h-1 w-9 rounded-full bg-ink/15" />
            <div className="border-b border-ink/8 px-2 pb-1 pt-1">{Fingers}</div><div className="px-3 pt-2.5">{Tabs}</div>
            <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-4"><OptionPanel tab={tab} /></div>
            <div className="flex items-center justify-between gap-3 border-t border-ink/8 px-5 py-2.5"><button onClick={() => setSheet(true)} className="flex min-h-11 items-center gap-1.5 text-left"><span className="text-[1.45rem] font-bold tabular-nums tracking-[-0.04em] text-burgundy">{inr(total)}</span><span className="text-[0.8rem] text-mute">estimate</span><ChevronDown size={16} className="rotate-180" /></button><button onClick={order} className="btn small"><WhatsAppIcon size={16} />Order on WhatsApp</button></div>
          </section>
          <AnimatePresence>{sheet && <><motion.button aria-label="Close estimate" onClick={() => setSheet(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[55] bg-wine/35 backdrop-blur-[2px]" />
            <motion.div role="dialog" aria-label="Estimate" data-lenis-prevent drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} onDragEnd={(_, i) => i.offset.y > 90 && setSheet(false)} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "tween", duration: 0.5, ease: [0.22, 0.8, 0.2, 1] }} className="absolute inset-x-0 bottom-0 z-[60] max-h-[84svh] overflow-y-auto rounded-t-[1.75rem] bg-ivory px-5 pt-3" style={{ paddingBottom: "calc(1.4rem + env(safe-area-inset-bottom))" }}><i className="mx-auto mb-4 block h-1 w-9 rounded-full bg-ink/15" /><h2 className="mb-3 text-[2.2rem]">Your <span className="italic">estimate</span></h2>{Lines}{Total}</motion.div></>}</AnimatePresence>
        </>
      )}
      <OrderModal open={ordering} onClose={() => setOrdering(false)} />
      <span className="sr-only" aria-live="polite">Estimated total {inr(total)}. {s.selected === "all" ? "Editing all nails" : `Editing ${FINGER_LABEL[s.selected]}, ${colourName(s.design[s.selected].color)}`}</span>
    </div>
  );
}
