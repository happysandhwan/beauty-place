"use client";
import { useEffect, useState } from "react";
import { ACCESSORIES, ACCESSORY_LABEL, ARTS, ART_LABEL, FINGER_LABEL, FINISHES, FINISH_LABEL, LENGTHS, LENGTH_LABEL, PALETTES, SHAPES, SHAPE_LABEL, SKIN_TONES, colourName } from "@/data/nailOptions";
import { PRICING, inr } from "@/data/pricing";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useNailStore } from "@/store/nailStore";
export const TABS = [{ id: "shape", label: "Shape" }, { id: "length", label: "Length" }, { id: "colour", label: "Colour" }, { id: "finish", label: "Finish" }, { id: "art", label: "Nail art" }, { id: "extras", label: "Accessories" }, { id: "skin", label: "Skin tone" }] as const;
export type Tab = (typeof TABS)[number]["id"];

const Row = ({ on, label, price, onClick }: { on: boolean; label: string; price?: string; onClick: () => void }) => (
  <button aria-pressed={on} onClick={onClick} className="group flex min-h-12 w-full items-center gap-3 border-b border-ink/10 text-left text-[1rem]"><i className="h-5 w-[3px] origin-center scale-y-0 bg-burgundy transition-transform duration-300 group-aria-pressed:scale-y-100" /><span className="flex-1 transition-transform duration-300 group-aria-pressed:font-semibold max-lg:-ml-3 max-lg:group-aria-pressed:ml-0">{label}</span>{price && <span className="text-[0.85rem] tabular-nums text-mute">{price}</span>}</button>
);
function Swatches({ value, onPick, title }: { value: string; onPick: (h: string) => void; title: string }) {
  const [hex, setHex] = useState(value); useEffect(() => setHex(value), [value]);
  const type = (v: string) => { setHex(v); const h = v.startsWith("#") ? v : `#${v}`; if (/^#[0-9a-f]{6}$/i.test(h)) onPick(h.toUpperCase()); };
  return (
    <div><p className="mb-3 text-[0.95rem]"><span className="text-mute">{title}: </span><span className="font-semibold">{colourName(value)}</span></p>
      {PALETTES.map((p) => <div key={p.name} className="mb-4"><p className="mb-1 text-[0.85rem] text-mute">{p.name}</p><div className="-mx-1 flex flex-wrap">{p.colours.map((c) => <button key={c.hex} aria-label={c.name} title={c.name} aria-pressed={value.toLowerCase() === c.hex.toLowerCase()} onClick={() => onPick(c.hex)} className="group px-1.5 pb-1 pt-2"><NailGlyph fill={c.hex} gloss shape="almond" length="medium" className="h-14 w-8 origin-bottom transition-transform duration-300 group-aria-pressed:-translate-y-1.5" /><i className="mx-auto block h-0.5 w-5 bg-burgundy opacity-0 group-aria-pressed:opacity-100" /></button>)}</div></div>)}
      <label className="flex items-center gap-3 text-[0.95rem]"><span>Your own colour</span><input type="color" value={value} onChange={(e) => onPick(e.target.value.toUpperCase())} aria-label="Colour picker" className="size-11 cursor-pointer bg-transparent" /><input value={hex} onChange={(e) => type(e.target.value)} aria-label="HEX value" maxLength={7} spellCheck={false} className="w-24 border-b border-ink/40 bg-transparent py-2 text-base uppercase tabular-nums" /></label></div>
  );
}
export function OptionPanel({ tab }: { tab: Tab }) {
  const s = useNailStore(), n = s.design[s.selected === "all" ? "index" : s.selected], p = s.patch;
  const mixed = (k: "shape" | "length" | "color" | "finish" | "art" | "accessory") => s.selected === "all" && new Set(Object.values(s.design).map((d) => d[k])).size > 1, is = (k: "shape" | "length" | "finish" | "art" | "accessory", v: string) => !mixed(k) && n[k] === v;
  return (
    <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)!.label}>
      {tab === "shape" && <div className="grid grid-cols-4 gap-y-3">{SHAPES.map((v) => <button key={v} aria-pressed={is("shape", v)} onClick={() => p({ shape: v })} className="group flex flex-col items-center gap-1.5 py-1 text-[0.86rem] font-medium"><NailGlyph shape={v} length="long" box={50} fill={is("shape", v) ? "#541d32" : "none"} className="h-[4.4rem] w-9" /><span className="group-aria-pressed:font-bold">{SHAPE_LABEL[v]}</span></button>)}</div>}
      {tab === "length" && <div className="flex items-end justify-between">{LENGTHS.map((v) => <button key={v} aria-pressed={is("length", v)} onClick={() => p({ length: v })} className="group flex flex-col items-center gap-2 text-[0.86rem] font-medium"><NailGlyph shape={n.shape} length={v} box={63} fill={is("length", v) ? "#541d32" : "none"} className="h-24 w-9" /><span className="group-aria-pressed:font-bold">{v === "xl" ? "XL" : LENGTH_LABEL[v]}</span></button>)}</div>}
      {tab === "colour" && <Swatches title="Base colour" value={n.color} onPick={(h) => p(n.finish === "natural" ? { color: h, finish: "glossy" } : { color: h })} />}
      {tab === "finish" && FINISHES.map((v) => <Row key={v} on={is("finish", v)} label={FINISH_LABEL[v]} price={PRICING.finish[v] ? `+${inr(PRICING.finish[v]!)}` : undefined} onClick={() => p({ finish: v })} />)}
      {tab === "art" && <>{ARTS.map((v) => <Row key={v} on={is("art", v)} label={ART_LABEL[v]} price={v === "none" ? undefined : v === "french" ? `+${inr(PRICING.frenchTips)}` : `+${inr(PRICING.nailArt)} a nail`} onClick={() => p({ art: v, ...(v !== "none" && n.finish === "natural" ? { finish: "glossy" as const } : {}) })} />)}{n.art !== "none" && n.art !== "minimal" && <div className="mt-6"><Swatches title="Art colour" value={n.artColor} onPick={(h) => p({ artColor: h })} /></div>}</>}
      {tab === "extras" && ACCESSORIES.map((v) => <Row key={v} on={is("accessory", v)} label={ACCESSORY_LABEL[v]} price={PRICING.accessory[v] ? `+${inr(PRICING.accessory[v]!)} a nail` : undefined} onClick={() => p({ accessory: v })} />)}
      {tab === "skin" && <div className="grid grid-cols-3 gap-3">{SKIN_TONES.map((t) => <button key={t.id} aria-pressed={s.skin === t.id} onClick={() => s.setSkin(t.id)} className="group text-left text-[0.9rem] font-medium"><i className="mb-1.5 block h-14 rounded-[3px] outline-2 outline-offset-2 outline-transparent group-aria-pressed:outline-burgundy" style={{ background: t.base }} />{t.name}</button>)}</div>}
      {tab !== "skin" && s.selected !== "all" && <button onClick={s.applyToAll} className="link mt-4">Copy {FINGER_LABEL[s.selected].toLowerCase()} nail to all</button>}
    </div>
  );
}
