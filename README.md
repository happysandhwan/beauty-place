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

## How the 3D works
- `public/models/hand.glb`: a skinned adult hand (22 bones, 61k triangles, about 525 KB).
- `lib/nailGeometry.ts`: one function describes the nail for any shape and length. Shapes interpolate, and extensions grow from nail beds measured on the skin.
- `components/three/NailMaterials.ts`: finishes, nail art and the brushed-on polish reveal, in one shader.
- `lib/stage.ts`: what the scroll timeline writes and the renderer reads. No React renders while scrolling.
- `components/three/Experience.tsx`: the site's only WebGL canvas. It lives in the layout, so the same hand carries from the story into the studio.

## Rebuild the hand or the images (optional)
Python 3.13 with `pip install bpy opencv-python-headless scipy trimesh rtree embreex`, then `bash blender/fetch_assets.sh`, set `MH_ASSETS` to `blender/assets`, and run `npm run assets`.
Gallery images: `npm run dev`, then `python3 scripts/render_gallery.py`.

## Credits
Hand derived from the MakeHuman base mesh (CC0). Bodoni Moda and Manrope (SIL Open Font License).
