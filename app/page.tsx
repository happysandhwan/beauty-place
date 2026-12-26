import type { Viewport } from "next";
import { Story } from "@/components/storytelling/Story";
import { BridalEdit } from "@/components/home/BridalEdit";
import { CollectionStrip } from "@/components/collections/Collections";
import { StyleFinder } from "@/components/sections/StyleFinder";
import { Reviews } from "@/components/sections/Reviews";
import { ServiceMenu } from "@/components/sections/ServiceMenu";
import { Concierge } from "@/components/home/Concierge";
import { Footer } from "@/components/layout/Footer";
import { StickyBook } from "@/components/ui/StickyBook";
import { REVIEWS_ARE_SAMPLES } from "@/data/reviews";
/** the browser chrome matches the night ground on phones */
export const viewport: Viewport = { themeColor: "#13030a" };
/**
 * One continuous story first: a natural hand becomes a bridal set (canvas, shape, colour, art, jewels, reveal) and then the
 * visitor's own design, on the same 3D hand. After it: the bridal edit by ceremony, what is trending, a style finder, client
 * words (only once they are real), the service menu, questions and booking, and the footer.
 */
export default function Home() {
  return <><Story /><BridalEdit /><CollectionStrip /><StyleFinder />{!REVIEWS_ARE_SAMPLES && <Reviews />}<ServiceMenu limit={5} cream /><Concierge /><Footer /><StickyBook /></>;
}
