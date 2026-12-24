import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SALON } from "@/data/salonConfig";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** without credentials the whole flow runs as a clearly labelled demo */
export const BOOKING_IS_LIVE = Boolean(url && key);
let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(url!, key!));
export interface Appointment { name: string; phone: string; service: string; date: string; time: string; notes: string; estimate: number | null; design: unknown }
export type BookingResult = { status: "confirmed" } | { status: "demo" } | { status: "taken" } | { status: "failed"; reason: string };

/** Only an insert the database accepted returns "confirmed". */
export async function saveAppointment(a: Appointment): Promise<BookingResult> {
  if (!BOOKING_IS_LIVE) return { status: "demo" };
  try {
    const { error } = await db().from("appointments").insert({ customer_name: a.name, phone: a.phone, service: a.service, slot_date: a.date, slot_time: a.time, notes: a.notes || null, estimate_inr: a.estimate, design: a.design });
    if (!error) return { status: "confirmed" };
    return error.code === "23505" ? { status: "taken" } : { status: "failed", reason: error.message };
  } catch (e) { return { status: "failed", reason: e instanceof Error ? e.message : "Network error" }; }
}
/** null means availability could not be checked */
export async function takenSlots(date: string): Promise<string[] | null> {
  if (!BOOKING_IS_LIVE) return [];
  try { const { data, error } = await db().rpc("booked_slots", { day: date }); return error ? null : (data as { slot_time: string }[]).map((r) => r.slot_time.slice(0, 5)); } catch { return null; }
}
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const upcomingDays = () => Array.from({ length: SALON.bookingWindowDays }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return { iso: iso(d), date: d, open: SALON.hours[d.getDay()] !== null }; });
export function slotsFor(date: string): string[] {
  const d = new Date(`${date}T00:00`), h = SALON.hours[d.getDay()]; if (!h) return [];
  const out: string[] = [], now = new Date();
  for (let m = h[0] * 60; m + SALON.slotMinutes <= h[1] * 60; m += SALON.slotMinutes) { const t = new Date(d); t.setMinutes(m); if (t > now) out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`); }
  return out;
}
export const niceTime = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`; };
export const niceDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
/** with no number configured, WhatsApp opens its contact picker with the message ready */
export const whatsappLink = (text: string) => `https://wa.me/${SALON.whatsapp ?? ""}?text=${encodeURIComponent(text)}`;
