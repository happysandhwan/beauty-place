/**
 * Custom nail orders sent on WhatsApp: the request the studio sends, its validation, the complete customization record
 * built from the configurator's own state, and the WhatsApp message. Pure code, shared by the order modal and app/api/order.
 * Nothing here is a fixed value: every label, colour and price comes from data/nailOptions, data/collections and lib/estimate.
 */
import { ACCESSORY_LABEL, FINGERS, FINGER_LABEL, FINISH_LABEL, LENGTH_LABEL, SHAPE_LABEL, SKIN_TONES, colourName, type Finger, type HandDesign, type NailDesign, type SkinTone } from "@/data/nailOptions";
import { COLLECTIONS } from "@/data/collections";
import { PRICES_ARE_PLACEHOLDERS, inr } from "@/data/pricing";
import { SALON } from "@/data/salonConfig";
import { estimate, type Line } from "@/lib/estimate";
import { artSettings, artTitle, cleanPhone, clockTime, dateInWindow, isValidName, isValidPhone, parseDesign } from "@/lib/whatsapp";
import { artOf, artUses, controlLabel } from "@/lib/nailArt/catalog";

/** Personal details travel only in a POST body to /api/order, never in a URL. */
export interface OrderRequest {
  /** made once per order attempt in the browser, so a retried request returns the same order instead of a second one */
  requestId: string;
  name: string; phone: string; date: string; time: string; notes: string;
  design: HandDesign; skin: SkinTone; collectionId: string | null;
  previewUrl: string | null;
  /** the total the customer saw; the server prices the design again and refuses a mismatch */
  clientTotal: number;
}
export const ORDER_STATUS = "Pending Customer Submission";
export type OrderError = "invalid-request" | "name" | "phone" | "date" | "time" | "notes" | "design";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const str = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : null);

/** A time the salon actually offers on that day: inside opening hours and on the slot grid. */
export function isOpenSlot(date: string, time: string) {
  const m = TIME.exec(time); if (!DATE.test(date) || !m) return false;
  const hours = SALON.hours[new Date(`${date}T00:00:00Z`).getUTCDay()]; if (!hours) return false;
  const t = Number(m[1]) * 60 + Number(m[2]), open = hours[0] * 60, close = hours[1] * 60;
  return t >= open && t + SALON.slotMinutes <= close && (t - open) % SALON.slotMinutes === 0;
}

export function parseOrder(raw: unknown, previewOk: (url: string) => boolean): { order: OrderRequest } | { error: OrderError } {
  if (!raw || typeof raw !== "object") return { error: "invalid-request" };
  const r = raw as Record<string, unknown>;
  const requestId = str(r.requestId, 36), name = str(r.name, 80)?.trim(), phone = str(r.phone, 20), date = str(r.date, 10), time = str(r.time, 5), notes = str(r.notes ?? "", 600);
  if (!requestId || !UUID.test(requestId) || typeof r.clientTotal !== "number" || !Number.isFinite(r.clientTotal)) return { error: "invalid-request" };
  if (!name || !isValidName(name)) return { error: "name" };
  if (!phone || !isValidPhone(phone)) return { error: "phone" };
  if (!date || !DATE.test(date) || !dateInWindow(date)) return { error: "date" };
  if (!time || !isOpenSlot(date, time)) return { error: "time" };
  if (notes === null) return { error: "notes" };
  const design = parseDesign(r.design); if (!design) return { error: "design" };
  const skin = SKIN_TONES.find((s) => s.id === r.skin)?.id; if (!skin) return { error: "design" };
  const collectionId = typeof r.collectionId === "string" && COLLECTIONS.some((c) => c.id === r.collectionId) ? r.collectionId : null;
  const preview = str(r.previewUrl ?? null, 2000);
  return { order: { requestId: requestId.toLowerCase(), name, phone: cleanPhone(phone), date, time, notes: notes.trim(), design, skin, collectionId, previewUrl: preview && previewOk(preview) ? preview : null, clientTotal: r.clientTotal } };
}

// ---------- the customization record (stored as JSON and used for the message)

const uniq = <T,>(a: T[]) => [...new Set(a)];
const same = (a: NailDesign, b: NailDesign) => a.shape === b.shape && a.length === b.length && a.finish === b.finish && a.art === b.art && a.accessory === b.accessory && a.color.toUpperCase() === b.color.toUpperCase() && (a.art === "none" || (a.artColor.toUpperCase() === b.artColor.toUpperCase() && artSettings(a).join() === artSettings(b).join()));
/** palette colours by name, plus the plain paints art is often done in; anything else from the picker is a custom colour, sent with its code */
const PLAIN: Record<string, string> = { "#FFFFFF": "White", "#000000": "Black" };
const swatch = (hex: string) => { const h = hex.toUpperCase(), n = colourName(h); return { name: n.startsWith("#") ? PLAIN[h] ?? "Custom colour" : n, hex: h }; };
/** art colours are reported only for designs where the customer can choose them */
const tinted = (n: NailDesign) => n.art !== "none" && artUses(n.art, "c1");
const tinted2 = (n: NailDesign) => n.art !== "none" && artUses(n.art, "c2");
const tinted3 = (n: NailDesign) => n.art !== "none" && artUses(n.art, "c3");
/** the first two art colours have their own fields; the rest of the settings (including a third colour) are listed */
const colourSetting = (n: NailDesign) => { const a = artOf(n.art); return [a?.labels?.c1 ? `${controlLabel(a, "c1").toLowerCase()} ` : "colour ", `${controlLabel(a, "c2").toLowerCase()} `]; };

export interface FingerRecord extends NailDesign { finger: Finger; label: string; shapeLabel: string; lengthLabel: string; colour: { name: string; hex: string } | null; finishLabel: string; artLabel: string | null; artCode: string | null; artColour: { name: string; hex: string } | null; artColour2: { name: string; hex: string } | null; artSettings: string[]; accessoryLabel: string | null }
export interface Customization {
  version: 2;
  collection: { id: string; ref: string; name: string; customised: boolean } | null;
  type: string; shapes: string[]; lengths: string[];
  baseColour: { name: string; hex: string } | null;
  colours: { name: string; hex: string; fingers: string[] }[];
  finishes: string[]; art: string[]; artColours: { name: string; hex: string }[]; accessories: string[];
  services: string[]; previewSkinTone: string;
  fingers: FingerRecord[];
}

export function customization(design: HandDesign, skin: SkinTone, collectionId: string | null): Customization {
  const nails = FINGERS.map((f) => design[f]), painted = FINGERS.filter((f) => design[f].finish !== "natural");
  const extended = nails.some((n) => n.length !== "natural");
  // the base colour is the one on the most nails (ties go to the first finger that wears it)
  const counts = new Map<string, Finger[]>(); for (const f of painted) { const k = design[f].color.toUpperCase(); counts.set(k, [...(counts.get(k) ?? []), f]); }
  const colours = [...counts.entries()].sort((a, b) => b[1].length - a[1].length).map(([hex, fs]) => ({ ...swatch(hex), fingers: fs.map((f) => FINGER_LABEL[f]) }));
  const c = collectionId ? COLLECTIONS.find((x) => x.id === collectionId) : undefined;
  const decorated = nails.filter((n) => n.art !== "none");
  return {
    version: 2,
    collection: c ? { id: c.id, ref: c.ref, name: c.name, customised: !FINGERS.every((f) => same(design[f], c.design[f])) } : null,
    type: extended ? (painted.length ? "Nail extensions with gel polish" : "Nail extensions") : painted.length ? "Gel polish on natural nails" : "Natural nail care",
    shapes: uniq(nails.map((n) => SHAPE_LABEL[n.shape])), lengths: uniq(nails.map((n) => LENGTH_LABEL[n.length])),
    baseColour: colours[0] ? { name: colours[0].name, hex: colours[0].hex } : null, colours,
    finishes: uniq(nails.map((n) => FINISH_LABEL[n.finish])),
    art: uniq(decorated.map((n) => artTitle(n.art))),
    artColours: uniq([...decorated.filter(tinted).map((n) => n.artColor.toUpperCase()), ...decorated.filter(tinted2).map((n) => n.artColor2.toUpperCase()), ...decorated.filter(tinted3).map((n) => n.artColor3.toUpperCase())]).map(swatch),
    accessories: uniq(nails.filter((n) => n.accessory !== "none").map((n) => ACCESSORY_LABEL[n.accessory])),
    services: estimate(design).lines.map((l) => l.label),
    previewSkinTone: SKIN_TONES.find((s) => s.id === skin)?.name ?? skin,
    fingers: FINGERS.map((f) => { const n = design[f]; return { finger: f, ...n, color: n.color.toUpperCase(), artColor: n.artColor.toUpperCase(), label: FINGER_LABEL[f], shapeLabel: SHAPE_LABEL[n.shape], lengthLabel: LENGTH_LABEL[n.length], colour: n.finish === "natural" ? null : swatch(n.color), finishLabel: FINISH_LABEL[n.finish], artLabel: n.art === "none" ? null : artOf(n.art)?.name ?? null, artCode: artOf(n.art)?.code ?? null, artColour: tinted(n) ? swatch(n.artColor) : null, artColour2: tinted2(n) ? swatch(n.artColor2) : null, artSettings: artSettings(n).filter((x) => !colourSetting(n).some((k) => x.startsWith(k))), accessoryLabel: n.accessory === "none" ? null : ACCESSORY_LABEL[n.accessory] }; }),
  };
}

export interface Pricing { currency: "INR"; lines: Line[]; total: number; samplePrices: boolean }
export const pricing = (design: HandDesign): Pricing => { const e = estimate(design); return { currency: "INR", lines: e.lines, total: e.total, samplePrices: PRICES_ARE_PLACEHOLDERS }; };

// ---------- the WhatsApp message

/** "2026-12-28" -> "28 December 2026", the same on any server time zone */
export const orderDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** "+919876543210" -> "+91 98765 43210" */
export const prettyPhone = (p: string) => { const d = p.replace(/\D/g, "").slice(-10); return `+91 ${d.slice(0, 5)} ${d.slice(5)}`; };
const named = (s: { name: string; hex: string }) => (s.name === "Custom colour" ? `Custom colour ${s.hex}` : `${s.name} (${s.hex})`);

function fingerLine(f: FingerRecord, uniformForm: boolean) {
  const parts = [f.colour ? `${named(f.colour)}, ${f.finishLabel}` : "Bare nail"];
  if (f.artLabel) { const cs = [f.artColour, f.artColour2].filter((x): x is { name: string; hex: string } => !!x).map((x) => (x.name === "Custom colour" ? x.hex : x.name));
    parts.push(`${f.artLabel} [${f.artCode}]${cs.length ? ` in ${cs.join(" & ")}` : ""}${f.artSettings.length ? ` (${f.artSettings.join(", ")})` : ""}`); }
  if (f.accessoryLabel) parts.push(f.accessoryLabel);
  if (!uniformForm) parts.push(`${f.shapeLabel}, ${f.lengthLabel.toLowerCase()}`);
  return `${f.label}: ${parts.join(" · ")}`;
}

export function orderMessage(o: { ref: string; order: OrderRequest; custom: Customization; price: Pricing; previewUrl: string | null }) {
  const { order, custom: c, price } = o, uniformForm = c.shapes.length === 1 && c.lengths.length === 1;
  const opt = (label: string, v: string | null | undefined) => (v ? [`${label}: ${v}`] : []);
  return [
    "💅 *BEAUTY PLACE — NEW CUSTOM ORDER*", "",
    `🧾 *Order ID:* ${o.ref}`, "",
    "👤 *CUSTOMER DETAILS*",
    `Name: ${order.name}`, `Contact: ${prettyPhone(order.phone)}`, `Date: ${orderDate(order.date)}`, `Time: ${clockTime(order.time)}`, "",
    "🎨 *NAIL CUSTOMIZATION*",
    ...opt("Collection", c.collection && `${c.collection.name} (${c.collection.ref})${c.collection.customised ? ", customised" : ""}`),
    `Shape: ${c.shapes.join(", ")}`, `Length: ${c.lengths.join(", ")}`, `Type: ${c.type}`,
    ...(c.baseColour ? [`Base Colour: ${c.baseColour.name}`, `Colour Code: ${c.baseColour.hex}`] : ["Base Colour: Bare nail"]),
    ...opt("Other Colours", c.colours.slice(1).map(named).join(", ")),
    `Finish: ${c.finishes.join(", ")}`,
    ...opt("Art", c.art.join(", ")),
    ...opt("Art Colour", c.artColours.map(named).join(", ")),
    ...opt("Accessories", c.accessories.join(", ")), "",
    "💅 *INDIVIDUAL NAIL DETAILS*",
    ...c.fingers.map((f) => fingerLine(f, uniformForm)), "",
    "💰 *PRICE BREAKDOWN*",
    ...(price.lines.length ? price.lines.map((l) => `${l.label}${l.detail ? ` (${l.detail.toLowerCase()})` : ""}: ${inr(l.amount)}`) : ["Consultation"]), "",
    `*Estimated Total: ${inr(price.total)}*`,
    "_Estimate for both hands. The salon confirms the final price._", "",
    "🖼️ *MY CUSTOM DESIGN*",
    o.previewUrl ?? "I'll attach the preview image in this chat.",
    ...(order.notes ? ["", "📝 *Additional Notes*", order.notes] : []), "",
    "Please confirm my order and appointment availability.", "",
    "Thank you!",
  ].join("\n");
}
