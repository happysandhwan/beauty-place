import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { previewStorage } from "./whatsappConfig";
/**
 * Order storage. Orders are written with the service role key, on the server only, into public.orders, which has
 * row level security on and no policies (supabase/schema.sql): no browser key can read or write a customer's order.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY; without them orders are not stored (see app/api/order).
 */
let client: SupabaseClient | null = null;
export function orderDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return (client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}

/** BP- and six characters without look-alikes (no 0/O, 1/I/L, 2/Z, 5/S, 8/B), so a ref can be read out over the phone. */
const ALPHABET = "ACDEFGHJKMNPQRTUVWXY34679";
export function newOrderRef() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return `BP-${Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("")}`;
}

/** the storage path behind one of our signed preview links, so a fresh link can be signed after this one expires */
export function previewPath(url: string | null) {
  const s = previewStorage(); if (!url || !s || !url.startsWith(s.prefix)) return null;
  return decodeURIComponent(url.slice(s.prefix.length).split("?")[0]);
}

export interface OrderRow {
  request_id: string; status: string; customer_name: string; whatsapp_number: string; preferred_date: string; preferred_time: string; notes: string | null;
  customization: unknown; pricing: unknown; estimate_inr: number; preview_url: string | null; preview_path: string | null;
}
export type SaveResult = { ref: string; repeat: boolean } | { error: string };

/**
 * Inserts the order once. The same request_id (a retried or doubled request) returns the order already saved rather than a
 * second one. A clash on the random order ref, which the unique index catches, is retried with a new ref.
 */
export async function saveOrder(db: SupabaseClient, row: OrderRow): Promise<SaveResult> {
  const existing = async () => { const { data } = await db.from("orders").select("order_ref").eq("request_id", row.request_id).maybeSingle(); return (data as { order_ref: string } | null)?.order_ref ?? null; };
  try {
    const before = await existing(); if (before) return { ref: before, repeat: true };
    for (let attempt = 0; attempt < 4; attempt++) {
      const ref = newOrderRef(), { error } = await db.from("orders").insert({ ...row, order_ref: ref });
      if (!error) return { ref, repeat: false };
      if (error.code !== "23505") return { error: "insert-failed" };
      const raced = await existing(); if (raced) return { ref: raced, repeat: true };
    }
    return { error: "insert-failed" };
  } catch { return { error: "database-unreachable" }; }
}
