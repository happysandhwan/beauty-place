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
| Address, phone, WhatsApp, Instagram, opening hours | `data/salonConfig.ts` |
| Real prices, then set `PRICES_ARE_PLACEHOLDERS = false` | `data/pricing.ts` |
| Service prices and durations | `data/services.ts` |
| Real reviews, then set `REVIEWS_ARE_SAMPLES = false` | `data/reviews.ts` |
| Artist, studio and before/after photos | `PHOTOS` in `data/salonConfig.ts` |
| About page text (artist, hygiene, products, studio) | `components/sections/About.tsx` |
| Privacy policy review | `app/privacy/page.tsx` |

## Turn on real bookings
1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the two Supabase values.
3. Restart. The demo notice disappears, and a booking is confirmed only after the database accepts it. Two people cannot hold the same slot.

The database code has not been run against a live Supabase project yet, so make a test booking first.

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
