"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ClipboardPaste, Copy, Eraser, Heart, LayoutGrid, Redo2, RotateCcw, Search, SlidersHorizontal, Sparkles, Undo2, X } from "lucide-react";
import { ART_PLACES, ART_RANGE, FINGERS, FINGER_LABEL, PALETTES, SHAPES, SHAPE_LABEL, colourName, type Finger, type NailDesign } from "@/data/nailOptions";
import { type ArtSet } from "@/data/artSets";
import { PRICING, inr } from "@/data/pricing";
import { ACTIVE_DESIGNS, ART_CATEGORIES, BROWSE_CATEGORIES, COMPLEXITY, LIBRARY_TABS, controlLabel, OCCASIONS, TONES, artOf, inTab, searchArt, type ArtControl, type ArtDesign, type Tone } from "@/lib/nailArt/catalog";
import { ACTIVE_SETS, artPatch, setPatch, surprise } from "@/lib/nailArt/apply";
import { requestThumb } from "@/lib/nailArt/thumbs";
import { lockScroll } from "@/components/layout/SmoothScroll";
import { useNailStore } from "@/store/nailStore";
import { useArtStore } from "@/store/artStore";

// ---------- shared bits
const amount = (d: ArtDesign) => { const r = PRICING.artTier[d.tier]; return d.tier === "french" ? PRICING.frenchTips : d.tier === "standard" ? PRICING.nailArt : r.amount; };
export const artPrice = (d: ArtDesign) => `+${inr(amount(d))} ${PRICING.artTier[d.tier].per === "set" ? "a set" : "a nail"}`;
const TONE_HEX: Record<Tone, string> = { pink: "#F2A7B8", red: "#B3122A", nude: "#D9B39F", white: "#FFFFFF", black: "#151216", gold: "#D9B26A", silver: "#C9CCD2", blue: "#5C8FC9", green: "#3E8A5E", purple: "#9B6AD6", orange: "#E8873A", multi: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" };
const ALT: Finger[] = ["thumb", "middle", "pinky"];
type Target = "selected" | "all" | "alternate";

/** the real rendered thumbnail, requested only once the card is on screen */
function Thumb({ id, className = "" }: { id: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null), el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current; if (!node) return; let stop = () => {};
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { stop = requestThumb(id, setUrl); io.disconnect(); } }, { rootMargin: "120px" });
    io.observe(node); return () => { io.disconnect(); stop(); };
  }, [id]);
  return (
    <div ref={el} className={`relative overflow-hidden ${className}`}>
      {url ? <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain transition-transform duration-500 ease-silk group-hover:scale-[1.06]" /> : <i className="absolute inset-[22%_30%] animate-pulse rounded-[45%_45%_30%_30%] bg-white/50" />}
    </div>
  );
}
function Card({ d, on, onPick, big = false }: { d: ArtDesign; on: boolean; onPick: () => void; big?: boolean }) {
  const fav = useArtStore((s) => s.fav.includes(d.id)), toggle = useArtStore((s) => s.toggleFav);
  return (
    <div className="relative">
      <button onClick={onPick} aria-pressed={on} title={`${d.name}: ${d.note}`} className={`group block w-full text-left`}>
        <span className={`relative block overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] transition-shadow duration-300 ${on ? "shadow-[inset_0_0_0_2px_var(--color-burgundy)]" : "group-hover:shadow-[inset_0_0_0_1px_rgba(89,13,36,.3)]"}`} style={{ background: "radial-gradient(90% 70% at 50% 40%, #FFFFFF 0%, #FBEFF0 60%, #F4DDE1 100%)" }}>
          <Thumb id={d.id} className="aspect-[3/4]" />
          {on && <span className="absolute bottom-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-burgundy text-ivory"><Check size={12} strokeWidth={2.5} /></span>}
          {d.tags.includes("new") && <span className="absolute left-1.5 top-1.5 rounded-full bg-burgundy px-1.5 py-px text-[0.58rem] font-semibold uppercase tracking-wide text-ivory">New</span>}
          {d.decor && <span className="absolute bottom-1.5 right-1.5 rounded-full bg-ink/75 px-1.5 py-px text-[0.6rem] font-semibold text-ivory">3D</span>}
        </span>
        <span className={`mt-1.5 block truncate font-semibold leading-tight ${big ? "text-[0.84rem]" : "text-[0.72rem]"}`}>{d.name}</span>
        <span className={`block truncate tabular-nums text-mute ${big ? "text-[0.74rem]" : "text-[0.64rem]"}`}>{d.code} · {artPrice(d)}</span>
      </button>
      <button onClick={() => toggle(d.id)} aria-pressed={fav} aria-label={fav ? `Remove ${d.name} from favourites` : `Add ${d.name} to favourites`} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-white/70 text-burgundy backdrop-blur transition-transform hover:scale-110">
        <Heart size={13} strokeWidth={2} fill={fav ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
function NoArt({ on, onPick }: { on: boolean; onPick: () => void }) {
  return <button onClick={onPick} aria-pressed={on} className="group text-left"><span className={`grid aspect-[3/4] place-items-center rounded-2xl bg-white/45 text-[0.7rem] font-semibold text-mute shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] ${on ? "shadow-[inset_0_0_0_2px_var(--color-burgundy)]" : ""}`}><Eraser size={18} strokeWidth={1.5} /></span><span className="mt-1.5 block text-[0.72rem] font-semibold">No art</span><span className="block text-[0.64rem] text-mute">Plain polish</span></button>;
}
const Tabs = ({ tab, set }: { tab: string; set: (t: string) => void }) => (
  <div role="tablist" aria-label="Art categories" className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1" data-lenis-prevent>
    {LIBRARY_TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={(e) => { set(t.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }} className="min-h-8 shrink-0 rounded-full px-3 text-[0.76rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.1)] transition-colors hover:bg-burgundy/8 aria-selected:bg-burgundy aria-selected:text-ivory aria-selected:shadow-none">{t.label}</button>)}
  </div>
);
const SearchBox = ({ q, set, autoFocus }: { q: string; set: (s: string) => void; autoFocus?: boolean }) => (
  <label className="flex items-center gap-2 rounded-full bg-white/60 px-3.5 shadow-[inset_0_0_0_1px_rgba(33,24,27,.08)] focus-within:shadow-[inset_0_0_0_1px_var(--color-burgundy)]">
    <Search size={15} strokeWidth={1.75} className="shrink-0 text-mute" /><input value={q} onChange={(e) => set(e.target.value)} autoFocus={autoFocus} placeholder={`Search ${ACTIVE_DESIGNS.length} designs: glass, cat eye, lace, MG-01…`} aria-label="Search nail art" style={{ outline: "none" }} className="min-h-10 w-full bg-transparent text-[0.86rem] outline-none placeholder:text-mute/70" />
    {q && <button onClick={() => set("")} aria-label="Clear search" className="text-mute hover:text-ink"><X size={14} /></button>}
  </label>
);

// ---------- the library panel (the Nail art tab)
export function ArtLibrary() {
  const s = useNailStore(), fav = useArtStore((x) => x.fav), recent = useArtStore((x) => x.recent), used = useArtStore((x) => x.used);
  useEffect(() => useArtStore.getState().load(), []);
  const [tab, setTab] = useState<string>("all"), [q, setQ] = useState(""), [target, setTarget] = useState<Target>("selected"), [keep, setKeep] = useState(false), [gallery, setGallery] = useState(false), [note, setNote] = useState("");
  const say = (t: string) => { setNote(t); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setNote(""), 2400); }, timer = useRef(0);

  // which nails a change goes to
  const fingers: Finger[] = target === "all" || s.selected === "all" ? (target === "alternate" ? ALT : [...FINGERS]) : target === "alternate" ? ALT : [s.selected];
  const ref = s.design[s.selected === "all" ? (fingers.find((f) => s.design[f].art !== "none") ?? fingers[0]) : s.selected], current = artOf(ref.art);
  const list = useMemo(() => filterList(searchArt(q), tab, fav, recent), [q, tab, fav, recent]);

  const pick = (d: ArtDesign | null) => {
    s.patchFingers(fingers, (cur) => artPatch(d, cur, keep), "art-pick"); if (d) used(d.id);
    say(d ? `${d.name} on ${fingers.length === 5 ? "all nails" : fingers.map((f) => FINGER_LABEL[f].toLowerCase()).join(", ")}` : "Art removed");
  };
  const applySet = (x: ArtSet) => { s.patchFingers(FINGERS, (cur, f) => setPatch(x, f, cur), "art-set"); s.select("all"); for (const f of FINGERS) used(x.fingers[f].art); say(`${x.name} applied. Every nail is still editable`); };
  const surpriseMe = () => { const r = surprise(); s.patchFingers(FINGERS, (cur, f) => r.patch(f, cur), "art-surprise"); say(r.name); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow text-mute">{ACTIVE_DESIGNS.length} designs</p>
        <button onClick={surpriseMe} className="flex min-h-9 items-center gap-1.5 rounded-full bg-burgundy/8 px-3.5 text-[0.8rem] font-semibold text-burgundy transition-colors hover:bg-burgundy hover:text-ivory"><Sparkles size={14} />Surprise me</button>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[0.74rem] font-semibold text-mute">Apply to</legend>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-white/45 p-1 shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)]">
          {([["selected", s.selected === "all" ? "All nails" : FINGER_LABEL[s.selected]], ["all", "All nails"], ["alternate", "Alternate"]] as const).map(([k, l]) => (k === "all" && s.selected === "all") ? null : <button key={k} aria-pressed={target === k} onClick={() => setTarget(k)} className={`min-h-8 rounded-full text-[0.76rem] font-semibold transition-colors aria-pressed:bg-ink aria-pressed:text-ivory ${s.selected === "all" && k === "selected" ? "col-span-2" : ""}`}>{l}</button>)}
        </div>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-[0.76rem] text-mute"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-burgundy" />Keep my base colour and finish</label>
      </fieldset>
      <SearchBox q={q} set={setQ} />
      <Tabs tab={tab} set={setTab} />
      {list.length ? (
        <div className="grid grid-cols-3 gap-x-2 gap-y-3">
          {!q && tab === "all" && <NoArt on={fingers.every((f) => s.design[f].art === "none")} onPick={() => pick(null)} />}
          {list.slice(0, q ? 60 : 17).map((d) => <Card key={d.id} d={d} on={fingers.every((f) => s.design[f].art === d.id)} onPick={() => pick(d)} />)}
        </div>
      ) : <p className="rounded-2xl bg-white/40 px-4 py-6 text-center text-[0.84rem] text-mute">{tab === "fav" ? "Tap the heart on any design to keep it here." : tab === "recent" ? "Designs you try appear here." : "No designs match that search."}</p>}
      <button onClick={() => setGallery(true)} className="btn line small w-full"><LayoutGrid size={15} />Explore all designs</button>
      <p role="status" aria-live="polite" className={`text-center text-[0.76rem] font-medium text-burgundy transition-opacity ${note ? "opacity-100" : "opacity-0"}`}>{note || "."}</p>

      {current && <ArtControls d={current} n={ref} fingers={fingers.filter((f) => s.design[f].art === current.id)} />}
      <FingerTools fingers={fingers} refFinger={s.selected === "all" ? "index" : s.selected} say={say} />
      <SetStrip onPick={applySet} />
      {typeof document !== "undefined" && createPortal(<AnimatePresence>{gallery && <ArtGallery initialTab={tab} initialQ={q} onClose={() => setGallery(false)} onPick={(d) => { pick(d); setGallery(false); }} isOn={(d) => fingers.every((f) => s.design[f].art === d.id)} targetLabel={fingers.length === 5 ? "all nails" : fingers.map((f) => FINGER_LABEL[f]).join(", ")} />}</AnimatePresence>, document.body)}
    </div>
  );
}
function filterList(base: ArtDesign[], tab: string, fav: string[], recent: string[]) {
  if (tab === "fav") return fav.map((id) => base.find((d) => d.id === id)).filter((d): d is ArtDesign => !!d);
  if (tab === "recent") return recent.map((id) => base.find((d) => d.id === id)).filter((d): d is ArtDesign => !!d);
  return base.filter((d) => inTab(d, tab));
}

// ---------- settings for the current design, only those it uses
function ArtControls({ d, n, fingers }: { d: ArtDesign; n: NailDesign; fingers: Finger[] }) {
  const s = useNailStore(), set = (p: Partial<NailDesign>, k: string) => s.patchFingers(fingers.length ? fingers : [s.selected === "all" ? "index" : s.selected], p, `art-${k}`);
  const has = (c: ArtControl) => d.controls.includes(c);
  const slider = (c: ArtControl, key: keyof typeof ART_RANGE, fmt: (v: number) => string, step = 0.01) => has(c) && (
    <label key={c} className="block"><span className="mb-1 flex justify-between text-[0.76rem] font-semibold"><span>{controlLabel(d, c)}</span><span className="tabular-nums text-mute">{fmt(n[key])}</span></span>
      <input type="range" min={ART_RANGE[key][0]} max={ART_RANGE[key][1]} step={step} value={n[key]} onChange={(e) => set({ [key]: Number(e.target.value) }, key)} className="w-full accent-burgundy" /></label>
  );
  return (
    <section aria-label={`${d.name} settings`} className="rounded-[1.4rem] bg-white/45 p-3.5 shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)]">
      <div className="mb-3 flex items-center gap-3">
        <span className="w-12 shrink-0 overflow-hidden rounded-xl" style={{ background: "radial-gradient(90% 70% at 50% 40%, #FFFFFF 0%, #FBEFF0 60%, #F4DDE1 100%)" }}><Thumb id={d.id} className="aspect-[3/4]" /></span>
        <span className="min-w-0"><span className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-mute"><SlidersHorizontal size={12} />{d.code} · {ART_CATEGORIES.find((c) => c.id === d.cat)!.label}</span><span className="block truncate text-[1.05rem] font-semibold leading-tight">{d.name}</span><span className="block text-[0.72rem] text-mute">{artPrice(d)} · {COMPLEXITY[d.tier]}{fingers.length > 1 ? ` · editing ${fingers.length} nails` : ""}</span></span>
      </div>
      <div className="space-y-3.5">
        {has("c1") && <ColourRow label={controlLabel(d, "c1")} value={n.artColor} onPick={(h) => set({ artColor: h }, "c1")} />}
        {has("c2") && <ColourRow label={controlLabel(d, "c2")} value={n.artColor2} onPick={(h) => set({ artColor2: h }, "c2")} />}
        {has("c3") && <ColourRow label={controlLabel(d, "c3")} value={n.artColor3} onPick={(h) => set({ artColor3: h }, "c3")} />}
        {has("finish") && <div><p className="mb-1 text-[0.76rem] font-semibold">{controlLabel(d, "finish")}</p><div className="grid grid-cols-2 gap-1">{(["glossy", "matte"] as const).map((f) => <button key={f} aria-pressed={n.finish === f} onClick={() => set({ finish: f }, "finish")} className="min-h-8 rounded-full text-[0.74rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.1)] aria-pressed:bg-ink aria-pressed:text-ivory">{f === "glossy" ? "Gel gloss" : "Matte"}</button>)}</div></div>}
        {slider("depth", "artDepth", (v) => `${v.toFixed(2)}×`)}
        {slider("line", "artLine", (v) => `${v.toFixed(2)}×`)}
        {slider("fade", "artFade", (v) => `${Math.round(v * 100)}%`)}
        {slider("size", "artSize", (v) => `${v.toFixed(2)}×`)}
        {slider("rotate", "artRotate", (v) => `${Math.round(v)}°`, 1)}
        {has("place") && <div><p className="mb-1 text-[0.76rem] font-semibold">{controlLabel(d, "place")}</p><div className="grid grid-cols-4 gap-1">{ART_PLACES.map((p) => <button key={p} aria-pressed={n.artPlace === p} onClick={() => set({ artPlace: p }, "place")} className="min-h-8 rounded-full text-[0.74rem] font-semibold capitalize shadow-[inset_0_0_0_1px_rgba(33,24,27,.1)] aria-pressed:bg-ink aria-pressed:text-ivory aria-pressed:shadow-none">{p}</button>)}</div></div>}
        {slider("density", "artDensity", (v) => `${Math.round(v * 100)}%`)}
        {slider("glitter", "glitter", (v) => `${Math.round(v * 100)}%`)}
        {slider("metal", "metal", (v) => `${Math.round(v * 100)}%`)}
        {slider("decoSize", "decoSize", (v) => `${v.toFixed(2)}×`)}
        {!d.controls.length && <p className="text-[0.76rem] text-mute">This design is finished as it is. Its colours come from the design.</p>}
      </div>
    </section>
  );
}
const QUICK = ["#FFFFFF", "#151216", "#D9B26A", "#D7DADF", "#C3122A", "#F4B6C3", "#E0559A", "#9B6AD6", "#2E7FA0", "#3E8A5E", "#F2B53A", "#7A3A1E"];
function ColourRow({ label, value, onPick }: { label: string; value: string; onPick: (h: string) => void }) {
  const named = colourName(value), all = [...new Set([...QUICK, ...PALETTES[0].colours.map((c) => c.hex)])].slice(0, 15);
  return (
    <div><p className="mb-1.5 flex justify-between text-[0.76rem] font-semibold"><span>{label}</span><span className="font-normal text-mute">{named.startsWith("#") ? named : `${named} ${value.toUpperCase()}`}</span></p>
      <div className="flex flex-wrap gap-1.5">
        {all.map((h) => <button key={h} aria-label={colourName(h)} title={colourName(h)} aria-pressed={value.toUpperCase() === h.toUpperCase()} onClick={() => onPick(h)} className={`size-6 rounded-full shadow-[inset_0_-2px_3px_rgba(0,0,0,.18),0_0_0_1px_rgba(33,24,27,.1)] transition-transform hover:scale-110 ${value.toUpperCase() === h.toUpperCase() ? "ring-2 ring-burgundy ring-offset-2 ring-offset-ivory" : ""}`} style={{ background: h }} />)}
        <label className="relative size-6 cursor-pointer overflow-hidden rounded-full" title="Any colour" style={{ background: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" }}><input type="color" value={value} onChange={(e) => onPick(e.target.value.toUpperCase())} aria-label={`${label}: any colour`} className="absolute inset-0 cursor-pointer opacity-0" /></label>
      </div></div>
  );
}

// ---------- per-finger tools
function FingerTools({ fingers, refFinger, say }: { fingers: Finger[]; refFinger: Finger; say: (t: string) => void }) {
  const s = useNailStore(), t = "flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.66rem] font-semibold transition-colors hover:bg-burgundy/8 disabled:opacity-30 disabled:hover:bg-transparent";
  const paste = () => { const c = s.clip; if (!c) return; const { shape: _s, length: _l, ...rest } = c; void _s; void _l; s.patchFingers(fingers, rest, "art-paste"); say(`Pasted onto ${fingers.length === 5 ? "all nails" : fingers.map((f) => FINGER_LABEL[f].toLowerCase()).join(", ")}`); };
  const reset = () => { s.patchFingers(fingers, (cur) => { const d = artOf(cur.art); return d ? artPatch(d, cur, true) : {}; }, "art-reset"); say("Art settings back to the design's own"); };
  return (
    <section aria-label="Nail tools"><p className="mb-1.5 text-[0.74rem] font-semibold text-mute">Nail tools</p>
      <div className="grid grid-cols-6 rounded-2xl bg-white/45 p-1 shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)]">
        <button className={t} onClick={() => { s.copy(refFinger); say(`${FINGER_LABEL[refFinger]} nail copied`); }} title={`Copy the ${FINGER_LABEL[refFinger].toLowerCase()} nail`}><Copy size={15} strokeWidth={1.6} />Copy</button>
        <button className={t} onClick={paste} disabled={!s.clip} title="Paste onto the chosen nails"><ClipboardPaste size={15} strokeWidth={1.6} />Paste</button>
        <button className={t} onClick={() => { s.patchFingers(fingers, { art: "none" }, "art-remove"); say("Art removed"); }} title="Remove the art from the chosen nails"><Eraser size={15} strokeWidth={1.6} />Remove</button>
        <button className={t} onClick={s.undo} disabled={!s.past.length}><Undo2 size={15} strokeWidth={1.6} />Undo</button>
        <button className={t} onClick={s.redo} disabled={!s.future.length}><Redo2 size={15} strokeWidth={1.6} />Redo</button>
        <button className={t} onClick={reset} title="Reset the art settings"><RotateCcw size={15} strokeWidth={1.6} />Reset</button>
      </div>
    </section>
  );
}

// ---------- ready-made sets
function SetStrip({ onPick }: { onPick: (s: ArtSet) => void }) {
  return (
    <section aria-label="Ready-made sets"><p className="mb-2 flex items-baseline justify-between"><span className="text-[0.74rem] font-semibold text-mute">Ready-made sets</span><span className="text-[0.7rem] text-mute">{ACTIVE_SETS.length} sets · one tap</span></p>
      <div className="no-bar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" data-lenis-prevent>
        {ACTIVE_SETS.map((x) => (
          <button key={x.id} onClick={() => onPick(x)} title={x.note} className="group w-[8.4rem] shrink-0 snap-start rounded-2xl bg-white/45 p-2 text-left shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] transition-colors hover:bg-white/80">
            <span className="flex h-[3.6rem] items-end justify-center gap-0.5 rounded-xl" style={{ background: "radial-gradient(90% 70% at 50% 40%, #FFFFFF 0%, #FBEFF0 70%, #F4DDE1 100%)" }}>
              {FINGERS.map((f, i) => <Thumb key={f} id={x.fingers[f].art} className={`w-[1.4rem] ${["h-[2.6rem]", "h-[3.1rem]", "h-[3.4rem]", "h-[3.1rem]", "h-[2.5rem]"][i]}`} />)}
            </span>
            <span className="mt-1.5 block truncate text-[0.76rem] font-semibold">{x.name}</span><span className="block truncate text-[0.66rem] text-mute">{x.note}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

// ---------- the full gallery
const PRICE_FILTERS = [{ id: "any", label: "Any price" }, { id: "set", label: "Priced per set" }, { id: "99", label: `${inr(99)} a nail` }, { id: "149", label: `${inr(149)} a nail` }, { id: "249", label: `${inr(249)} a nail` }] as const;
function ArtGallery({ initialTab, initialQ, onClose, onPick, isOn, targetLabel }: { initialTab: string; initialQ: string; onClose: () => void; onPick: (d: ArtDesign) => void; isOn: (d: ArtDesign) => boolean; targetLabel: string }) {
  const fav = useArtStore((x) => x.fav), recent = useArtStore((x) => x.recent);
  const [tab, setTab] = useState(initialTab), [q, setQ] = useState(initialQ), [tone, setTone] = useState<Tone | "">(""), [price, setPrice] = useState("any"), [occ, setOcc] = useState(""), [shape, setShape] = useState(""), [cx, setCx] = useState(""), [coll, setColl] = useState("");
  useEffect(() => { lockScroll(true); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => { lockScroll(false); removeEventListener("keydown", k); }; }, [onClose]);
  const list = useMemo(() => filterList(searchArt(q), tab, fav, recent).filter((d) => (!tone || d.tones.includes(tone)) && (price === "any" || (price === "set" ? PRICING.artTier[d.tier].per === "set" : PRICING.artTier[d.tier].per === "nail" && String(amount(d)) === price)) && (!occ || d.occasions.includes(occ as never)) && (!coll || d.cat === coll || d.collection === coll) && (!shape || d.shapes.includes(shape as never)) && (!cx || COMPLEXITY[d.tier] === cx)), [q, tab, fav, recent, tone, price, occ, shape, cx]);
  const sel = "min-h-9 rounded-full bg-white/70 px-3 text-[0.78rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.1)] outline-none focus:shadow-[inset_0_0_0_1px_var(--color-burgundy)]";
  const filtered = tone || price !== "any" || occ || shape || cx || coll;
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="All nail art designs" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="fixed inset-0 z-[80] flex flex-col bg-ivory/[0.97] backdrop-blur-md">
      <div className="gutter flex items-center justify-between gap-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
        <div><p className="eyebrow text-burgundy">Nail art library</p><h2 className="text-[clamp(1.7rem,3vw,2.6rem)] leading-none">Every <span className="italic">design</span></h2></div>
        <button onClick={onClose} aria-label="Close the library" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-ivory transition-transform hover:rotate-90"><X size={18} /></button>
      </div>
      <div className="gutter space-y-2.5 pb-3">
        <div className="max-w-xl"><SearchBox q={q} set={setQ} autoFocus={!matchMedia("(pointer: coarse)").matches} /></div>
        <Tabs tab={tab} set={setTab} />
        <div className="no-bar flex items-center gap-2 overflow-x-auto pb-1" data-lenis-prevent>
          <div role="group" aria-label="Colour" className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/60 px-2.5 py-1.5 shadow-[inset_0_0_0_1px_rgba(33,24,27,.08)]">
            {TONES.map((t) => <button key={t} aria-label={t} title={t[0].toUpperCase() + t.slice(1)} aria-pressed={tone === t} onClick={() => setTone(tone === t ? "" : t)} className={`size-5 shrink-0 rounded-full shadow-[inset_0_-2px_3px_rgba(0,0,0,.15),0_0_0_1px_rgba(33,24,27,.12)] ${tone === t ? "ring-2 ring-burgundy ring-offset-1 ring-offset-ivory" : ""}`} style={{ background: TONE_HEX[t] }} />)}
          </div>
          <select aria-label="Collection" value={coll} onChange={(e) => setColl(e.target.value)} className={sel}><option value="">All collections</option>{BROWSE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          <select aria-label="Price" value={price} onChange={(e) => setPrice(e.target.value)} className={sel}>{PRICE_FILTERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
          <select aria-label="Occasion" value={occ} onChange={(e) => setOcc(e.target.value)} className={sel}><option value="">Any occasion</option>{OCCASIONS.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}</select>
          <select aria-label="Nail shape" value={shape} onChange={(e) => setShape(e.target.value)} className={sel}><option value="">Any shape</option>{SHAPES.map((o) => <option key={o} value={o}>{SHAPE_LABEL[o]}</option>)}</select>
          <select aria-label="Complexity" value={cx} onChange={(e) => setCx(e.target.value)} className={sel}><option value="">Any complexity</option>{["Simple", "Detailed", "Premium"].map((o) => <option key={o}>{o}</option>)}</select>
          {filtered && <button onClick={() => { setTone(""); setPrice("any"); setOcc(""); setShape(""); setCx(""); setColl(""); }} className="shrink-0 px-2 text-[0.78rem] font-semibold text-burgundy underline underline-offset-2">Clear filters</button>}
        </div>
        <p className="text-[0.78rem] text-mute">{list.length} {list.length === 1 ? "design" : "designs"} · choosing one puts it on {targetLabel}</p>
      </div>
      <div className="gutter no-bar min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {list.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-5 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{list.map((d) => <Card key={d.id} d={d} big on={isOn(d)} onPick={() => onPick(d)} />)}</div>
          : <p className="py-16 text-center text-mute">{tab === "fav" ? "Tap the heart on any design to keep it here." : "Nothing matches those filters yet."}</p>}
      </div>
    </motion.div>
  );
}
