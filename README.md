# Beauty Place

Interactive 3D nail salon site: scroll story, nail studio, live INR estimate, booking.

## Run it
Needs Node 20.9 or newer. Works the same on Windows and Mac.

    npm install
    npm run dev        then open http://localhost:3000
    npm run build      production build
    npm run start      serve the production build

## Before launch: what the salon must supply
| What | Where |
| --- | --- |
| WhatsApp business number (server only) | `WHATSAPP_NUMBER` in `.env.local` or the host settings |
| Address, Instagram, opening hours | `data/salonConfig.ts` |
| Real prices, then set `PRICES_ARE_PLACEHOLDERS = false` | `data/pricing.ts` |
| Service prices and durations | `data/services.ts` |
| Real reviews, then set `REVIEWS_ARE_SAMPLES = false` | `data/reviews.ts` |
| Artist, studio and before/after photos | `PHOTOS` in `data/salonConfig.ts` |
| About page text (artist, hygiene, products, studio) | `components/sections/About.tsx` |
| Privacy policy review | `app/privacy/page.tsx` |

## Bookings on WhatsApp
Every booking ends in WhatsApp. The customer reviews a prefilled message and sends it themselves; the salon confirms in the chat.
1. Copy `.env.example` to `.env.local` and set `WHATSAPP_NUMBER` (country code + number, digits only, e.g. `91XXXXXXXXXX`).
2. Restart. Until it is set, booking pages say WhatsApp is being set up and `/api/whatsapp` shows a friendly notice.

The number is read only on the server (`lib/server/whatsappConfig.ts`). Pages link to `/api/whatsapp`, which builds the message and redirects to `wa.me`:
- `GET /api/whatsapp?topic=chat|book|contact` for general enquiries, and `?look=<id>` for a gallery look.
- `POST /api/whatsapp` (form field `payload`) for a full booking, so personal details never sit in a URL on this site. The server validates the booking and recalculates the price itself.

Do not show the number anywhere on the site, and do not prefix the variable with `NEXT_PUBLIC_`.

### Optional: design preview links
With `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set and `supabase/schema.sql` run (it creates the private `design-previews` bucket), a picture of the customer's 3D design is uploaded and a 30-day signed link goes into the message. Without them, the booking page offers **Download Design** so the customer can attach the picture in WhatsApp. `/api/preview` has no rate limit, so add one on the host (or a firewall rule) before turning this on.

### Optional: keep a record in Supabase
With both public Supabase values set, each request sent to WhatsApp is also stored in the `appointments` table and taken slots are greyed out. The database code has not been run against a live Supabase project yet, so make a test booking first.

## Custom orders on WhatsApp (Nail Studio)
**Order on WhatsApp** in the studio (right panel on desktop, sticky bar on mobile) opens a short form: name, WhatsApp number, preferred day and time, notes. When the customer sends it:
1. A picture of the actual 3D design is rendered from a fixed camera angle (`renderOrderPreview` in `lib/preview.ts`), uploaded to the private `design-previews` bucket, and shared through a 30-day signed link. This happens while the form is being filled in.
2. `POST /api/order` validates everything, prices the design again on the server (a different total from the browser is refused), creates an order reference such as `BP-7K3QH9`, and saves the order to `public.orders` with status **Pending Customer Submission**, before any WhatsApp link exists.
3. WhatsApp opens (`wa.me`, which handles the Android and iPhone apps, WhatsApp Web and the desktop app) with the whole order written out: customer, collection, shape, length, type, colours with codes, finish, art, accessories, every finger, the itemised price, the preview link and the notes. The customer only presses Send.

The message is built in `lib/order.ts` entirely from the configurator's state and `lib/estimate.ts`. Nothing is marked confirmed: the salon changes `status` by hand (Received, Confirmed, Completed, Cancelled) once the message arrives.

Safeguards: one order per request (a retried, doubled or repeated send returns the same order); the design is saved on the device when the form opens; a failed upload offers **Try again** and **Download**, and the order can still go with a note to attach the picture; a failed save shows an error and opens nothing. The `orders` table has row level security with no policies, so only the server (with the service role key) can read or write it. The API returns only the order reference and the WhatsApp link, never customer details.

Setup: run `supabase/schema.sql` (it adds the `orders` table and the preview bucket), then set `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `WHATSAPP_NUMBER`, and **rebuild** (Next.js reads `NEXT_PUBLIC_*` values at build time). Without the Supabase values, orders still go to WhatsApp with a reference, but they are not stored and the picture has to be attached by hand. `/api/order` has a small per-instance rate limit; add a host-level limit for `/api/order` and `/api/preview` before launch.

## Nail art library (Nail Studio)

The Nail art tab holds 121 designs in 12 categories, all defined in one file: `lib/nailArt/catalog.ts`.
Each design has a code the salon sees in WhatsApp (for example `FL-01`), its own look (base colour, finish, art colours), the settings the customer may change, and a price tier.

- **Prices:** the tier amounts are in `data/pricing.ts` under `artTier`. French tiers are charged once per set; the others are charged per nail, for both hands.
- **Adding a design:** add an entry to the catalog with a `draw` program written with the painter in `lib/nailArt/painter.ts`. The painter works in nail space, so the artwork follows each nail's shape and length.
- **3D pieces:** a design with `decor` gets real 3D pieces from `ART_LAYOUT` in `components/three/NailDecorations.tsx`.
- **Ready-made sets:** the 32 sets are in `data/artSets.ts`.
- **Thumbnails:** library thumbnails are rendered by the site's single WebGL renderer, using the same material as the hand, and only when a card scrolls into view.
- **Saved designs:** favourites and recently used designs stay on the customer's device.
- **Old art names:** saved designs and collections that use the original art names (`french`, `floral`, and so on) are mapped to their library designs automatically.

## How the 3D works
- `public/models/hand.glb`: a skinned adult hand (22 bones, 61k triangles, about 525 KB).
- `lib/nailGeometry.ts`: one function describes the nail for any shape and length. Shapes interpolate, and extensions grow from nail beds measured on the skin.
- `components/three/NailMaterials.ts`: finishes, nail art and the brushed-on polish reveal, in one shader.
- `lib/stage.ts`: what the scroll timeline writes and the renderer reads. No React renders while scrolling.
- `components/three/Experience.tsx`: the site's only WebGL canvas. It lives in the layout, so the same hand carries from the story into the studio.

## Rebuild the hand or the images (optional)
Python 3.13 with `pip install bpy opencv-python-headless scipy trimesh rtree embreex`, then `bash blender/fetch_assets.sh`, set `MH_ASSETS` to `blender/assets`, and run `npm run assets`.
Gallery images: `npm run dev`, then `python3 scripts/render_gallery.py`.

## Assets and performance
- Original high-resolution photos live in `assets-src/` (not served). `npm run optimize:assets` turns new ones into WebP in `public/` (existing outputs are kept; add `--force` to re-encode).
- `npm run audit:assets` lists everything in `public/` by size, with budgets and unreferenced files (`-- --strict` exits 1 on a problem, for CI).
- `npm run analyze` opens the Next.js bundle analyzer.
- `next/image` serves AVIF, falling back to WebP. Files in `/models`, `/textures` and `/images` are cached for a week and revalidated in the background, while `/api/*` is always `no-store`.

## Credits
Hand derived from the MakeHuman base mesh (CC0). Bodoni Moda and Manrope (SIL Open Font License).
