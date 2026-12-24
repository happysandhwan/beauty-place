/**
 * /api/preview: stores a JPEG of the customer's 3D design and returns a link that can go in the WhatsApp message.
 * The image is only the rendered hand (no name, phone or booking details), saved under a random name in a private
 * bucket and shared through a signed link that expires. Without storage configured it answers 501 and the
 * booking page offers a download instead.
 */
import { createClient } from "@supabase/supabase-js";
import { previewStorage } from "@/lib/server/whatsappConfig";

export const dynamic = "force-dynamic";
const MAX = 2_500_000, DAYS = 30;
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const s = previewStorage(); if (!s) return fail(501, "storage-unavailable");
  if (req.headers.get("content-type") !== "image/jpeg") return fail(415, "jpeg-only");
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return fail(413, "too-large");
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length < 2_000 || buf.length > MAX || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return fail(400, "not-an-image");
  try {
    const store = createClient(s.url, s.key, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from(s.bucket), path = `${crypto.randomUUID()}.jpg`;
    const up = await store.upload(path, buf, { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
    if (up.error) return fail(502, "upload-failed");
    const signed = await store.createSignedUrl(path, DAYS * 86_400);
    return signed.error || !signed.data?.signedUrl ? fail(502, "link-failed") : Response.json({ url: signed.data.signedUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch { return fail(502, "upload-failed"); }
}
