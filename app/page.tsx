import type { Viewport } from "next";
import { Story } from "@/components/storytelling/Story";
import { BridalEdit } from "@/components/home/BridalEdit";
import { CollectionStrip } from "@/components/collections/Collections";
import { Adornments } from "@/components/home/Adornments";
import { StyleFinder } from "@/components/sections/StyleFinder";
import { StudioInvite } from "@/components/home/StudioInvite";
import { ServiceMenu } from "@/components/sections/ServiceMenu";
import { Footer } from "@/components/layout/Footer";
import { StickyBook } from "@/components/ui/StickyBook";
/** the browser chrome matches the night ground on phones */
export const viewport: Viewport = { themeColor: "#13030a" };
/**
 * Shringar, redesigned: the 3D hand opens and tells the story of a design (shape, length, colour, art, reveal), then the bridal
 * edit by ceremony, what is trending, the adornments, a style finder, the atelier's invitation, the service menu and the footer.
 */
export default function Home() {
  return <><Story /><BridalEdit /><CollectionStrip /><Adornments /><StyleFinder /><StudioInvite /><ServiceMenu limit={5} cream /><Footer /><StickyBook /></>;
}
