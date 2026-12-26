"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ACCESSORIES, ACCESSORY_LABEL, FINGERS, FINISHES, FINISH_LABEL, LENGTHS, LENGTH_LABEL, PALETTES, SHAPES, SHAPE_LABEL, SKIN_TONES, type NailDesign } from "@/data/nailOptions";
import { PRICES_ARE_PLACEHOLDERS, inr } from "@/data/pricing";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { estimate } from "@/lib/estimate";
import { ART_BY_ID } from "@/lib/nailArt/catalog";
import { artPatch } from "@/lib/nailArt/apply";
import { ART_STEPS, adoptHome, bridalLook, homeDesign, pristine, savedDesign } from "@/lib/storyNails";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";

const TABS = ["Shape", "Length", "Colour", "Finish", "Art", "Jewels", "Skin"] as const;
type Tab = (typeof TABS)[number];
const SWATCHES = [...PALETTES[0].colours, ...PALETTES[1].colours.slice(-2), PALETTES[1].colours[0]];
const ARTS = ["none", ...ART_STEPS.map((s) => s.design)];

/**
 * "Now make it yours": the story's last chapter. The hand on screen is the visitor's own design (or, if they have none yet,
 * the set the story just built); every choice here is a real edit to the same design the studio opens, applied to all five
 * nails, and "Start customizing" carries it there untouched.
 */
export function YourTurn() {
  const router = useRouter(), [tab, setTab] = useState<Tab>("Shape");
  const { colour, pickShape } = useStoryStore(), mine = useNailStore((s) => s.design), skin = useNailStore((s) => s.skin);
  void mine; // re-render when the design changes
  // the server cannot see this device's saved design, so the first render shows the story's set and the visitor's own follows
  const [hydrated, setHydrated] = useState(false); useEffect(() => setHydrated(true), []);
  const shown = hydrated ? homeDesign(colour, pickShape) : bridalLook(colour, pickShape), n = shown.index, { total } = estimate(shown);
  const edit = (p: Partial<NailDesign> | ((d: NailDesign) => Partial<NailDesign>)) => { adoptHome(colour, pickShape); useNailStore.getState().patchFingers(FINGERS, typeof p === "function" ? (d) => p(d) : p, "home"); };
  const start = () => { if (pristine() && !savedDesign()) useNailStore.getState().load(bridalLook(colour, pickShape)); router.push("/studio"); };
  const chip = "min-h-11 shrink-0 rounded-full px-4 text-[0.85rem] font-semibold shadow-[inset_0_0_0_1px_rgba(217,190,146,.28)] transition-colors hover:bg-cream/[0.06] aria-pressed:bg-champagne aria-pressed:text-night";

  return (
    <div className="w-full max-w-[31rem] text-cream">
      <div role="tablist" aria-label="Design options" className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1 pb-3">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="relative min-h-10 shrink-0 px-2.5 text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-cream/55 transition-colors hover:text-cream aria-selected:text-champagne">{t}<i className={`absolute inset-x-2.5 bottom-1 h-px bg-champagne transition-transform duration-500 ${tab === t ? "scale-x-100" : "scale-x-0"}`} /></button>)}
      </div>
      <div role="tabpanel" aria-label={tab} className="no-bar -mx-1 flex min-h-[4.6rem] items-center gap-1.5 overflow-x-auto px-1">
        {tab === "Shape" && SHAPES.map((s) => <button key={s} aria-pressed={n.shape === s} onClick={() => edit({ shape: s })} className="group flex w-[3.6rem] shrink-0 flex-col items-center gap-1 rounded-xl py-1.5 text-[0.72rem] font-medium text-cream/70 aria-pressed:text-champagne"><NailGlyph shape={s} length="long" box={50} fill={n.shape === s ? "#d9b987" : "none"} className="h-11 w-6" />{SHAPE_LABEL[s]}</button>)}
        {tab === "Length" && LENGTHS.map((l) => <button key={l} aria-pressed={n.length === l} onClick={() => edit({ length: l })} className={chip}>{LENGTH_LABEL[l]}</button>)}
        {tab === "Colour" && SWATCHES.map((c) => <button key={c.hex} aria-label={c.name} title={c.name} aria-pressed={n.color.toLowerCase() === c.hex.toLowerCase()} onClick={() => edit({ color: c.hex })} className="grid size-11 shrink-0 place-items-center rounded-full aria-pressed:shadow-[0_0_0_1.5px_#d9b987]"><i className="size-8 rounded-full shadow-[inset_0_-6px_10px_rgba(0,0,0,.25),inset_0_0_0_1px_rgba(255,255,255,.12)]" style={{ background: c.hex }} /></button>)}
        {tab === "Finish" && FINISHES.map((f) => <button key={f} aria-pressed={n.finish === f} onClick={() => edit({ finish: f })} className={chip}>{FINISH_LABEL[f]}</button>)}
        {tab === "Art" && ARTS.map((id) => { const d = ART_BY_ID[id]; return <button key={id} aria-pressed={n.art === id} onClick={() => edit((cur) => artPatch(d ?? null, cur, true))} className={chip}>{d?.name ?? "No art"}</button>; })}
        {tab === "Jewels" && ACCESSORIES.map((a) => <button key={a} aria-pressed={n.accessory === a} onClick={() => edit({ accessory: a })} className={chip}>{ACCESSORY_LABEL[a]}</button>)}
        {tab === "Skin" && SKIN_TONES.map((t) => <button key={t.id} aria-label={t.name} title={t.name} aria-pressed={skin === t.id} onClick={() => { adoptHome(colour, pickShape); useNailStore.getState().setSkin(t.id); }} className="grid size-11 shrink-0 place-items-center rounded-full aria-pressed:shadow-[0_0_0_1.5px_#d9b987]"><i className="size-8 rounded-full" style={{ background: t.base }} /></button>)}
      </div>
      <p className="mt-3 text-[0.82rem] text-cream/60">Applies to all five nails. Each nail can be set on its own in the studio.</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-cream/10 pt-5">
        <p className="mr-auto"><span className="block text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-champagne/80">Estimate{PRICES_ARE_PLACEHOLDERS ? " · sample prices" : ""}</span><span className="display text-[2rem] tracking-[-0.03em]">{inr(total)}</span></p>
        <button onClick={start} className="btn gold">Start customizing <span className="arrow" aria-hidden>↗</span></button>
        <Link href="/gallery" className="link text-champagne">Explore designs</Link>
      </div>
    </div>
  );
}
