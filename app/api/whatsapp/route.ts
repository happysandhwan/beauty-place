/**
 * /api/whatsapp: the only route that knows the business number. It builds the message on the server and redirects to WhatsApp.
 *   GET  ?topic=chat|book|contact   general enquiries
 *   GET  ?look=<collection id>      a gallery look (no personal details involved)
 *   POST form field "payload"       a full booking; personal details stay in the request body and are never logged
 */
import type { NextRequest } from "next/server";
import { TOPICS, bookingMessage, lookMessage, parseBooking, topicMessage, type Topic } from "@/lib/whatsapp";
import { isOwnPreview, whatsappNumber, whatsappUrl } from "@/lib/server/whatsappConfig";

export const dynamic = "force-dynamic";
const PRIVATE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };

/** A small branded page for the rare cases a redirect isn't possible. */
function page(status: number, title: string, body: string) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Beauty Place</title>
<style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#faf7f2;color:#21181b;font:17px/1.55 "Helvetica Neue",Arial,sans-serif;padding:24px}main{max-width:30rem}h1{color:#590d24;font-size:2.4rem;line-height:1;letter-spacing:-.04em;margin:0 0 .8rem}a{display:inline-block;margin-top:1.4rem;background:#590d24;color:#faf7f2;padding:.8rem 1.6rem;border-radius:999px;text-decoration:none;font-weight:500}</style></head>
<body><main><h1>${title}</h1><p>${body}</p><a href="/">Back to Beauty Place</a></main></body></html>`;
  return new Response(html, { status, headers: { ...PRIVATE, "Content-Type": "text/html; charset=utf-8" } });
}
const notReady = () => page(503, "WhatsApp is being set up", "Booking on WhatsApp isn’t available just yet. Please try again soon. Your nail design is saved on this device.");
const go = (number: string, text: string) => new Response(null, { status: 303, headers: { ...PRIVATE, Location: whatsappUrl(number, text) } });
const origin = (req: NextRequest) => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || req.nextUrl.origin;

export async function GET(req: NextRequest) {
  const number = whatsappNumber(); if (!number) return notReady();
  const look = req.nextUrl.searchParams.get("look");
  if (look) { const text = lookMessage(look, origin(req)); return text ? go(number, text) : page(404, "Look not found", "That design is no longer in the gallery. Have a look at the current collection."); }
  const topic = req.nextUrl.searchParams.get("topic") ?? "chat";
  return go(number, topicMessage((TOPICS as readonly string[]).includes(topic) ? (topic as Topic) : "chat"));
}

export async function POST(req: NextRequest) {
  const number = whatsappNumber(); if (!number) return notReady();
  if (Number(req.headers.get("content-length") ?? 0) > 32_000) return page(413, "That didn’t go through", "The booking was too large to send. Please go back and shorten your notes.");
  let raw: unknown = null;
  try { const form = await req.formData(), payload = form.get("payload"); if (typeof payload === "string" && payload.length <= 24_000) raw = JSON.parse(payload); } catch { raw = null; }
  const booking = parseBooking(raw, isOwnPreview);
  if (!booking) return page(400, "Please check your booking", "Something in the booking didn’t look right, so nothing was sent. Go back, check your name, phone number, date and time, and try again.");
  return go(number, bookingMessage(booking));
}
