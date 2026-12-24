"use client";
import { useEffect, useState } from "react";
import { ACCESSORIES, ACCESSORY_LABEL, ARTS, ART_LABEL, FINGER_LABEL, FINISHES, FINISH_LABEL, LENGTHS, LENGTH_LABEL, PALETTES, SHAPES, SHAPE_LABEL, SKIN_TONES, colourName, type Finish } from "@/data/nailOptions";
import { PRICING, inr } from "@/data/pricing";
import { NailGlyph } from "@/components/ui/NailGlyph";
import { useNailStore } from "@/store/nailStore";
export const TABS = [{ id: "shape", label: "Shape" }, { id: "length", label: "Length" }, { id: "colour", label: "Colour" }, { id: "finish", label: "Finish" }, { id: "art", label: "Nail art" }, { id: "extras", label: "Accessories" }, { id: "skin", label: "Skin tone" }] as const;
export type Tab = (typeof TABS)[number]["id"];

/** a pill tile for finishes, art and accessories; `sample` is an optional little material swatch */
const Tile = ({ on, label, price, sample, onClick }: { on: boolean; label: string; price?: string; sample?: React.CSSProperties; onClick: () => void }) => (
  <button aria-pressed={on} onClick={onClick} className="group flex min-h-[3.1rem] items-center gap-2.5 rounded-2xl bg-white/45 px-3 text-left text-[0.86rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] transition-all duration-300 hover:bg-white/80 aria-pressed:bg-burgundy aria-pressed:text-ivory aria-pressed:shadow-none">
    {sample && <i className="size-7 shrink-0 rounded-full shadow-[inset_0_-2px_4px_rgba(0,0,0,.18),0_0_0_1px_rgba(33,24,27,.08)]" style={sample} />}
    <span className="flex-1 leading-tight">{label}{price && <span className="block text-[0.72rem] font-medium tabular-nums opacity-60">{price}</span>}</span>
  </button>
);
/** a small painted disc that shows what each finish does to the chosen colour */
const finishSample = (f: Finish, c: string): React.CSSProperties => {
  const shine = "radial-gradient(circle at 32% 28%, rgba(255,255,255,.85) 0 7%, transparent 26%)";
  switch (f) {
    case "natural": return { background: "#EABDB0" };
    case "matte": return { background: c };
    case "chrome": return { background: `linear-gradient(135deg, rgba(255,255,255,.95), transparent 38%, rgba(255,255,255,.7) 55%, transparent 78%), ${c}` };
    case "glitter": return { background: `radial-gradient(rgba(255,255,255,.95) .7px, transparent 1.3px) 0 0 / 4px 4px, radial-gradient(rgba(255,230,180,.8) .6px, transparent 1.2px) 2px 2px / 5px 5px, ${c}` };
    case "pearl": return { background: `linear-gradient(rgba(255,255,255,.4), rgba(255,255,255,.4)), conic-gradient(from 210deg, #fff3f6, #e9e3ff, #fff8e6, #ffe4ec, #fff3f6), ${c}`, backgroundBlendMode: "normal, soft-light, normal" };
    case "cateye": return { background: `linear-gradient(115deg, transparent 36%, rgba(255,255,255,.9) 50%, transparent 64%), ${c}` };
    case "jelly": return { background: `${shine}, ${c}`, opacity: 0.78 };
    default: return { background: `${shine}, ${c}` };
  }
};
const dot = "rounded-full shadow-[inset_0_-3px_5px_rgba(0,0,0,.2),inset_0_2px_3px_rgba(255,255,255,.45),0_0_0_1px_rgba(33,24,27,.08)] transition-transform duration-300 ease-silk hover:scale-110";
function Swatches({ value, onPick, title }: { value: string; onPick: (h: string) => void; title: string }) {
  const [hex, setHex] = useState(value); useEffect(() => setHex(value), [value]);
  const type = (v: string) => { setHex(v); const h = v.startsWith("#") ? v : `#${v}`; if (/^#[0-9a-f]{6}$/i.test(h)) onPick(h.toUpperCase()); };
  return (
    <div><p className="mb-4 flex items-baseline justify-between gap-3"><span className="eyebrow text-mute">{title}</span><span className="serif text-[1.35rem] italic text-burgundy">{colourName(value)}</span></p>
      {PALETTES.map((p) => <div key={p.name} className="mb-4"><p className="mb-2 text-[0.75rem] font-semibold text-mute">{p.name}</p><div className="flex flex-wrap gap-2.5">{p.colours.map((c) => { const on = value.toLowerCase() === c.hex.toLowerCase(); return <button key={c.hex} aria-label={c.name} title={c.name} aria-pressed={on} onClick={() => onPick(c.hex)} className={`size-9 ${dot} ${on ? "ring-2 ring-burgundy ring-offset-[3px] ring-offset-ivory" : ""}`} style={{ background: c.hex }} />; })}</div></div>)}
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/45 p-2.5 shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)]"><label className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-full" style={{ background: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" }}><input type="color" value={value} onChange={(e) => onPick(e.target.value.toUpperCase())} aria-label="Colour picker" className="absolute inset-0 cursor-pointer opacity-0" /></label><span className="flex-1 text-[0.84rem] font-semibold">Your own colour</span><input value={hex} onChange={(e) => type(e.target.value)} aria-label="HEX value" maxLength={7} spellCheck={false} className="w-[5.5rem] rounded-full bg-white/70 px-3 py-1.5 text-[0.85rem] uppercase tabular-nums outline-none focus:ring-1 focus:ring-burgundy" /></div></div>
  );
}
export function OptionPanel({ tab }: { tab: Tab }) {
  const s = useNailStore(), n = s.design[s.selected === "all" ? "index" : s.selected], p = s.patch;
  const mixed = (k: "shape" | "length" | "color" | "finish" | "art" | "accessory") => s.selected === "all" && new Set(Object.values(s.design).map((d) => d[k])).size > 1, is = (k: "shape" | "length" | "finish" | "art" | "accessory", v: string) => !mixed(k) && n[k] === v;
  return (
    <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)!.label}>
      {tab === "shape" && <div className="grid grid-cols-4 gap-2">{SHAPES.map((v) => <button key={v} aria-pressed={is("shape", v)} onClick={() => p({ shape: v })} className="group flex flex-col items-center gap-1.5 rounded-2xl bg-white/45 pb-2 pt-3 text-[0.74rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] transition-all duration-300 hover:bg-white/80 aria-pressed:bg-burgundy aria-pressed:text-ivory"><NailGlyph shape={v} length="long" box={50} fill={is("shape", v) ? "#FAF7F2" : "none"} className="h-[3.6rem] w-8 transition-transform duration-500 ease-silk group-hover:-translate-y-0.5" /><span>{SHAPE_LABEL[v]}</span></button>)}</div>}
      {tab === "length" && <div className="grid grid-cols-5 gap-1.5">{LENGTHS.map((v) => <button key={v} aria-pressed={is("length", v)} onClick={() => p({ length: v })} className="group flex flex-col items-center justify-end gap-1.5 rounded-2xl bg-white/45 pb-2 pt-3 text-[0.72rem] font-semibold shadow-[inset_0_0_0_1px_rgba(33,24,27,.07)] transition-all duration-300 hover:bg-white/80 aria-pressed:bg-burgundy aria-pressed:text-ivory"><NailGlyph shape={n.shape} length={v} box={63} fill={is("length", v) ? "#FAF7F2" : "none"} className="h-20 w-7" /><span>{v === "xl" ? "XL" : LENGTH_LABEL[v]}</span></button>)}</div>}
      {tab === "colour" && <Swatches title="Base colour" value={n.color} onPick={(h) => p(n.finish === "natural" ? { color: h, finish: "glossy" } : { color: h })} />}
      {tab === "finish" && <div className="grid grid-cols-2 gap-2">{FINISHES.map((v) => <Tile key={v} on={is("finish", v)} label={FINISH_LABEL[v]} sample={finishSample(v, n.color)} price={PRICING.finish[v] ? `+${inr(PRICING.finish[v]!)}` : "Included"} onClick={() => p({ finish: v })} />)}</div>}
      {tab === "art" && <><div className="grid grid-cols-2 gap-2">{ARTS.map((v) => <Tile key={v} on={is("art", v)} label={ART_LABEL[v]} price={v === "none" ? undefined : v === "french" ? `+${inr(PRICING.frenchTips)}` : `+${inr(PRICING.nailArt)} a nail`} onClick={() => p({ art: v, ...(v !== "none" && n.finish === "natural" ? { finish: "glossy" as const } : {}) })} />)}</div>{n.art !== "none" && n.art !== "minimal" && <div className="mt-6"><Swatches title="Art colour" value={n.artColor} onPick={(h) => p({ artColor: h })} /></div>}</>}
      {tab === "extras" && <div className="grid grid-cols-2 gap-2">{ACCESSORIES.map((v) => <Tile key={v} on={is("accessory", v)} label={ACCESSORY_LABEL[v]} price={PRICING.accessory[v] ? `+${inr(PRICING.accessory[v]!)} a nail` : undefined} onClick={() => p({ accessory: v })} />)}</div>}
      {tab === "skin" && <div className="grid grid-cols-3 gap-y-4">{SKIN_TONES.map((t) => <button key={t.id} aria-pressed={s.skin === t.id} onClick={() => s.setSkin(t.id)} className="group flex flex-col items-center gap-2 text-[0.8rem] font-semibold"><i className={`size-12 ${dot} ${s.skin === t.id ? "ring-2 ring-burgundy ring-offset-[3px] ring-offset-ivory" : ""}`} style={{ background: t.base }} />{t.name}</button>)}</div>}
      {tab !== "skin" && s.selected !== "all" && <button onClick={s.applyToAll} className="link mt-5 text-[0.86rem]">Copy {FINGER_LABEL[s.selected].toLowerCase()} nail to all</button>}
    </div>
  );
}
