/**
 * /api/order: turns the studio's design and the customer's details into a stored order and a prefilled WhatsApp message.
 *   POST application/json  OrderRequest (lib/order.ts)
 *   200 { orderRef, total, stored, whatsappUrl }   the order is saved (status "Pending Customer Submission") before the link exists
 *   400 { error: field }  409 { error: "price-changed", total }  429 too many orders  503 WhatsApp or the database unavailable
 * The design is priced again here, so the message never carries a price the browser made up. Personal details stay in the
 * request body, are never logged, and are never returned: the response holds only the order ref and the WhatsApp link.
 */
import type { NextRequest } from "next/server";
import { ORDER_STATUS, customization, orderMessage, parseOrder, pricing } from "@/lib/order";
import { isOwnPreview, whatsappNumber, whatsappUrl } from "@/lib/server/whatsappConfig";
import { newOrderRef, orderDb, previewPath, saveOrder } from "@/lib/server/orders";

export const dynamic = "force-dynamic";
const HEADERS = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };
const reply = (status: number, body: object) => Response.json(body, { status, headers: HEADERS });

// Best effort, per server instance: a burst limit per address, and repeat answers for orders kept only in memory.
const hits = new Map<string, number[]>(), memory = new Map<string, { ref: string; at: number }>();
function limited(ip: string) {
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now); hits.set(ip, recent); if (hits.size > 5000) hits.clear();
  return recent.length > 12;
}
function remember(requestId: string) {
  const now = Date.now(); for (const [k, v] of memory) if (now - v.at > 3_600_000) memory.delete(k);
  const seen = memory.get(requestId); if (seen) return seen.ref;
  const ref = newOrderRef(); memory.set(requestId, { ref, at: now }); return ref;
}

export async function POST(req: NextRequest) {
  const number = whatsappNumber(); if (!number) return reply(503, { error: "whatsapp-unavailable" });
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415, { error: "invalid-request" });
  if (Number(req.headers.get("content-length") ?? 0) > 40_000) return reply(413, { error: "invalid-request" });
  let raw: unknown = null; try { raw = await req.json(); } catch { return reply(400, { error: "invalid-request" }); }

  const parsed = parseOrder(raw, isOwnPreview); if ("error" in parsed) return reply(400, { error: parsed.error });
  const order = parsed.order, price = pricing(order.design);
  if (Math.round(order.clientTotal) !== price.total) return reply(409, { error: "price-changed", total: price.total });
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local")) return reply(429, { error: "too-many-orders" });

  const custom = customization(order.design, order.skin, order.collectionId), db = orderDb();
  let ref: string;
  if (db) {
    // the order is on record before WhatsApp can open; if it can't be saved, no link is given
    const saved = await saveOrder(db, {
      request_id: order.requestId, status: ORDER_STATUS, customer_name: order.name, whatsapp_number: order.phone, preferred_date: order.date, preferred_time: order.time,
      notes: order.notes || null, customization: custom, pricing: price, estimate_inr: price.total, preview_url: order.previewUrl, preview_path: previewPath(order.previewUrl),
    });
    if ("error" in saved) return reply(503, { error: "order-not-saved" });
    ref = saved.ref;
  } else ref = remember(order.requestId);

  return reply(200, { orderRef: ref, total: price.total, stored: Boolean(db), whatsappUrl: whatsappUrl(number, orderMessage({ ref, order, custom, price, previewUrl: order.previewUrl })) });
}
