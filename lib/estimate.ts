import { ACCESSORY_LABEL, FINGERS, FINISH_LABEL, LENGTH_LABEL, type Accessory, type Finish, type HandDesign } from "@/data/nailOptions";
import { PRICING } from "@/data/pricing";
import { TIER_LABEL, artOf } from "@/lib/nailArt/catalog";
export interface Line { id: string; label: string; detail?: string; amount: number }
/** Itemised estimate. The five nails shown stand for a matching pair, so per-nail items count both hands. */
export function estimate(d: HandDesign): { lines: Line[]; total: number } {
  const nails = FINGERS.map((f) => d[f]), lines: Line[] = [], pair = 2;
  const extended = nails.some((n) => n.length !== "natural"), longest = nails.some((n) => n.length === "xl") ? "xl" : nails.some((n) => n.length === "long") ? "long" : null;
  if (extended) lines.push({ id: "base", label: "Nail extensions", detail: "Full set", amount: PRICING.extensions });
  if (longest) lines.push({ id: "length", label: "Extra length", detail: LENGTH_LABEL[longest], amount: PRICING.extraLength });
  if (nails.some((n) => n.finish !== "natural")) lines.push({ id: "gel", label: "Gel polish", detail: "Full set", amount: PRICING.gelPolish });
  // a Set guarantees each finish is charged once however many nails use it
  for (const f of new Set<Finish>(nails.map((n) => n.finish))) { const p = PRICING.finish[f]; if (p) lines.push({ id: `finish-${f}`, label: `${FINISH_LABEL[f]} finish`, amount: p }); }
  // art: set-priced tiers once per set, nail-priced tiers per nail on both hands
  for (const t of ["french", "frenchLuxe", "standard", "detailed", "premium"] as const) {
    const on = nails.filter((n) => artOf(n.art)?.tier === t), rule = PRICING.artTier[t]; if (!on.length) continue;
    const amount = t === "french" ? PRICING.frenchTips : t === "standard" ? PRICING.nailArt : rule.amount;
    if (rule.per === "set") lines.push({ id: t === "french" ? "french" : `art-${t}`, label: TIER_LABEL[t], amount });
    else { const n = on.length * pair; lines.push({ id: t === "standard" ? "art" : `art-${t}`, label: TIER_LABEL[t], detail: `${n} nails`, amount: n * amount }); }
  }
  for (const a of new Set<Accessory>(nails.map((n) => n.accessory))) { const p = PRICING.accessory[a]; if (!p) continue; const n = nails.filter((x) => x.accessory === a).length * pair; lines.push({ id: `acc-${a}`, label: ACCESSORY_LABEL[a], detail: `${n} nails`, amount: n * p }); }
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}
