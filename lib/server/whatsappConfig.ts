import "server-only";
/**
 * The one place the business number is read. Set it in the server environment (.env.local or the host's settings):
 *   WHATSAPP_NUMBER=91XXXXXXXXXX   (country code + number, digits only)
 * It is never sent to the browser: pages link to /api/whatsapp, which redirects to WhatsApp.
 */
export function whatsappNumber(): string | null {
  const n = (process.env.WHATSAPP_NUMBER ?? "").replace(/[\s+\-()]/g, "");
  return /^\d{10,15}$/.test(n) ? n : null;
}
/** wa.me opens the WhatsApp app on phones and WhatsApp Web (or the desktop app) on computers. */
export const whatsappUrl = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

/** Optional preview storage (Supabase Storage). Without all three values, customers download the preview instead. */
export function previewStorage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY, bucket = process.env.PREVIEW_BUCKET || "design-previews";
  return url && key ? { url, key, bucket, prefix: `${url}/storage/v1/object/sign/${bucket}/` } : null;
}
/** Only links this site created may appear in a booking message. */
export const isOwnPreview = (u: string) => { const s = previewStorage(); return Boolean(s && u.startsWith(s.prefix) && !/\s/.test(u)); };
