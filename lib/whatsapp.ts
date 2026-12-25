/**
 * WhatsApp booking: the request shapes the site sends, their validation, and the messages built from them.
 * Pure code with no browser or server APIs, so the server endpoint (app/api/whatsapp) and the pages share it.
 * The business number never appears here: only the server reads it, from WHATSAPP_NUMBER.
 */
import { ACCESSORIES, ACCESSORY_LABEL, ART_DEFAULTS, ART_PLACES, ART_RANGE, FINGERS, FINGER_LABEL, FINISHES, FINISH_LABEL, LENGTHS, LENGTH_LABEL, SHAPES, SHAPE_LABEL, colourName, type HandDesign, type NailDesign } from "@/data/nailOptions";
import { COLLECTIONS } from "@/data/collections";
import { SERVICES } from "@/data/services";
import { SALON } from "@/data/salonConfig";
import { inr } from "@/data/pricing";
import { estimate } from "@/lib/estimate";
import { describeForm } from "@/lib/describe";
import { ART_CATEGORIES, artOf, controlLabel, isArt, type ArtControl } from "@/lib/nailArt/catalog";

import { TOPICS, type Topic } from "@/lib/whatsappLinks";
export { TOPICS, type Topic };

/** A booking carries personal details, so it is only ever sent as a POST body, never in a URL the site owns. */
export interface BookingRequest { kind: "booking"; name: string; phone: string; date: string; time: string; notes: string; service: string; design: HandDesign | null; previewUrl: string | null }

export const isValidName = (s: string) => s.trim().length >= 2 && s.trim().length <= 80;
export const cleanPhone = (s: string) => s.replace(/[^\d+]/g, "");
export const isValidPhone = (s: string) => /^(\+?91)?[6-9]\d{9}$/.test(cleanPhone(s));
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, HEX = /^#[0-9a-f]{6}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : null);
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

function parseNail(v: unknown): NailDesign | null {
  if (!v || typeof v !== "object") return null;
  const n = v as Record<string, unknown>;
  if (!oneOf(SHAPES, n.shape) || !oneOf(LENGTHS, n.length) || !oneOf(FINISHES, n.finish) || !isArt(n.art) || !oneOf(ACCESSORIES, n.accessory)) return null;
  if (typeof n.color !== "string" || !HEX.test(n.color) || typeof n.artColor !== "string" || !HEX.test(n.artColor)) return null;
  // art settings are optional (designs saved before the library have none) but must be in range when present
  const num = (k: keyof typeof ART_RANGE) => { const v = n[k] ?? ART_DEFAULTS[k], [lo, hi] = ART_RANGE[k]; return typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 100) / 100 : null; };
  const c2 = n.artColor2 ?? ART_DEFAULTS.artColor2, c3 = n.artColor3 ?? ART_DEFAULTS.artColor3, place = n.artPlace ?? ART_DEFAULTS.artPlace;
  if (typeof c2 !== "string" || !HEX.test(c2) || typeof c3 !== "string" || !HEX.test(c3) || !oneOf(ART_PLACES, place)) return null;
  const st = { artSize: num("artSize"), artRotate: num("artRotate"), artDensity: num("artDensity"), glitter: num("glitter"), metal: num("metal"), decoSize: num("decoSize"), artLine: num("artLine"), artDepth: num("artDepth"), artFade: num("artFade") };
  if (Object.values(st).some((x) => x === null)) return null;
  return { shape: n.shape, length: n.length, finish: n.finish, art: n.art, accessory: n.accessory, color: n.color.toUpperCase(), artColor: n.artColor.toUpperCase(), artColor2: c2.toUpperCase(), artColor3: c3.toUpperCase(), artPlace: place, ...(st as Record<keyof typeof st, number>) };
}
export function parseDesign(v: unknown): HandDesign | null {
  if (!v || typeof v !== "object") return null;
  const out = {} as HandDesign;
  for (const f of FINGERS) { const n = parseNail((v as Record<string, unknown>)[f]); if (!n) return null; out[f] = n; }
  return out;
}

/** The days a visitor can pick, with a day of slack either side for time zones. */
export function dateInWindow(iso: string) {
  const t = Date.parse(`${iso}T00:00:00Z`); if (Number.isNaN(t)) return false;
  const day = 86_400_000, today = Math.floor(Date.now() / day) * day;
  return t >= today - day && t <= today + (SALON.bookingWindowDays + 1) * day;
}

/** Returns null for anything malformed. `previewOk` decides which preview links may be quoted in the message. */
export function parseBooking(raw: unknown, previewOk: (url: string) => boolean): BookingRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = str(r.name, 80)?.trim(), phone = str(r.phone, 20), date = str(r.date, 10), time = str(r.time, 5), notes = str(r.notes ?? "", 600)?.trim() ?? null, service = str(r.service, 40);
  if (r.kind !== "booking" || !name || !isValidName(name) || !phone || !isValidPhone(phone) || !date || !DATE.test(date) || !dateInWindow(date) || !time || !TIME.test(time) || notes === null || !service) return null;
  const custom = service === "custom";
  if (!custom && !SERVICES.some((s) => s.id === service)) return null;
  const design = custom ? parseDesign(r.design) : null;
  if (custom && !design) return null;
  const preview = custom ? str(r.previewUrl ?? null, 2000) : null;
  return { kind: "booking", name, phone: cleanPhone(phone), date, time, notes, service, design, previewUrl: preview && previewOk(preview) ? preview : null };
}

// ---------- messages

const HELLO = "Hello Beauty Place! 💅", THANKS = "Thank you!";
const uniq = <T,>(a: T[]) => [...new Set(a)];
/** "2026-12-28" -> "Monday, 28 December", the same on any server time zone */
export const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
/** "15:00" -> "3:00 PM" */
export const clockTime = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const list = (a: string[], none = "None") => (a.length ? a.join(", ") : none);
/** palette colours by name; a colour from the picker as "Custom colour #A1B2C3" so the salon can match it */
const colour = (hex: string) => { const n = colourName(hex); return n.startsWith("#") ? `Custom colour ${n}` : n; };
/** "Cherry Blossom [FL-01]" */
/** "Silver Heart French [HR-02, Hearts & Romance]": the name, the design ID and, for curated designs, the collection */
export const artTitle = (id: string) => { const a = artOf(id); if (!a) return "Nail art"; const c = a.collection ? ART_CATEGORIES.find((x) => x.id === a.collection)?.label : null; return `${a.name} [${a.code}${c ? `, ${c}` : ""}]`; };
/** the settings a customer changed from the design's own defaults, for the stylist */
export function artSettings(n: NailDesign) {
  const a = artOf(n.art); if (!a) return [];
  const on = (c: ArtControl) => a.controls.includes(c), out: string[] = [], L = a.look, name = (c: ArtControl) => controlLabel(a, c).toLowerCase();
  if (on("c1")) out.push(`${a.labels?.c1 ? name("c1") : "colour"} ${colour(n.artColor)}`); if (on("c2")) out.push(`${name("c2")} ${colour(n.artColor2)}`); if (on("c3")) out.push(`${name("c3")} ${colour(n.artColor3)}`);
  if (on("line") && Math.abs(n.artLine - (L.line ?? 1)) > 0.01) out.push(`lines ${n.artLine.toFixed(2)}x`);
  if (on("depth") && Math.abs(n.artDepth - (L.depth ?? 1)) > 0.01) out.push(`tip depth ${n.artDepth.toFixed(2)}x`);
  if (on("fade") && Math.abs(n.artFade - (L.fade ?? ART_DEFAULTS.artFade)) > 0.01) out.push(`gradient ${Math.round(n.artFade * 100)}%`);
  if (on("size") && Math.abs(n.artSize - (L.size ?? 1)) > 0.01) out.push(`size ${n.artSize.toFixed(2)}x`);
  if (on("rotate") && Math.round(n.artRotate) !== Math.round(L.rotate ?? 0)) out.push(`rotated ${Math.round(n.artRotate)}°`);
  if (on("place") && n.artPlace !== (L.place ?? "center")) out.push(`placed at the ${n.artPlace}`);
  if (on("density") && Math.abs(n.artDensity - (L.density ?? ART_DEFAULTS.artDensity)) > 0.01) out.push(`density ${Math.round(n.artDensity * 100)}%`);
  if (on("glitter") && Math.abs(n.glitter - (L.glitter ?? ART_DEFAULTS.glitter)) > 0.01) out.push(`glitter ${Math.round(n.glitter * 100)}%`);
  if (on("metal") && Math.abs(n.metal - (L.metal ?? ART_DEFAULTS.metal)) > 0.01) out.push(`metallic ${Math.round(n.metal * 100)}%`);
  if (on("decoSize") && Math.abs(n.decoSize - (L.decoSize ?? 1)) > 0.01) out.push(`3D pieces ${n.decoSize.toFixed(2)}x`);
  return out;
}
const fingerLine = (n: NailDesign) => { const st = artSettings(n); return [n.finish === "natural" ? "Bare nail" : `${colour(n.color)} ${FINISH_LABEL[n.finish].toLowerCase()}`, n.art !== "none" && `${artTitle(n.art)}${st.length ? ` (${st.join(", ")})` : ""}`, n.accessory !== "none" && ACCESSORY_LABEL[n.accessory]].filter(Boolean).join(", "); };

export function topicMessage(t: Topic) {
  if (t === "book") return [HELLO, "", "I would like to book a nail appointment. Could you share your available times?", "", THANKS].join("\n");
  if (t === "contact") return [HELLO, "", "I have a question about your services.", "", THANKS].join("\n");
  return [HELLO, "", "I would like to know more about your nail services."].join("\n");
}

/** Everything a stylist needs to read a design: the set as a whole, then each finger. */
export function designLines(d: HandDesign) {
  const nails = FINGERS.map((f) => d[f]), painted = nails.filter((n) => n.finish !== "natural");
  return [
    "MY NAIL DESIGN",
    `Shape: ${uniq(nails.map((n) => SHAPE_LABEL[n.shape])).join(", ")}`,
    `Length: ${uniq(nails.map((n) => LENGTH_LABEL[n.length])).join(", ")}`,
    `Colour: ${list(uniq(painted.map((n) => colour(n.color))), "Bare nail")}`,
    `Finish: ${uniq(nails.map((n) => FINISH_LABEL[n.finish])).join(", ")}`,
    `Nail Art: ${list(uniq(nails.filter((n) => n.art !== "none").map((n) => artTitle(n.art))))}`,
    `Accessories: ${list(uniq(nails.filter((n) => n.accessory !== "none").map((n) => ACCESSORY_LABEL[n.accessory])))}`,
    "",
    "FINGER CUSTOMIZATION",
    ...FINGERS.map((f) => `${FINGER_LABEL[f]}: ${fingerLine(d[f])} (${describeForm(d[f]).toLowerCase()})`),
  ];
}

export function bookingMessage(b: BookingRequest) {
  const svc = SERVICES.find((s) => s.id === b.service);
  const price = b.design ? inr(estimate(b.design).total) : svc?.price ? `${inr(svc.price)}${svc.unit ? ` ${svc.unit}` : ""}` : "On consultation";
  return [
    HELLO, "", "I would like to book a nail appointment.", "",
    "CUSTOMER DETAILS", `Name: ${b.name}`, `Phone: ${b.phone}`, `Preferred Date: ${longDate(b.date)}`, `Preferred Time: ${clockTime(b.time)}`, "",
    ...(b.design ? [...designLines(b.design), ...(b.previewUrl ? ["", `Design Preview: ${b.previewUrl}`] : [])] : ["SERVICE", svc!.name]),
    "", `Estimated Total: ${price}`,
    ...(b.notes ? ["", "NOTES", b.notes] : []),
    "", "Please confirm availability and final pricing.", "", THANKS,
  ].join("\n");
}

/** Gallery looks carry a stable reference so the salon can find the exact photo. */
export function lookMessage(id: string, origin: string) {
  const c = COLLECTIONS.find((x) => x.id === id); if (!c) return null;
  const est = estimate(c.design);
  return [
    HELLO, "", "I would like to book this look from your gallery.", "",
    "DESIGN", `Design: ${c.name}`, `Reference: ${c.ref}`, `Image: ${new URL(c.image, origin).href}`,
    `Service: ${list(est.lines.map((l) => l.label), "Manicure")}`, `Estimated Total: ${inr(est.total)}`, "",
    "Please share available appointment times and confirm the final pricing.", "", THANKS,
  ].join("\n");
}
