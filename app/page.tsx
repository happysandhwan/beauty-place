import { Story } from "@/components/storytelling/Story";
import { CollectionStrip } from "@/components/collections/Collections";
import { StyleFinder } from "@/components/sections/StyleFinder";
import { ServiceMenu } from "@/components/sections/ServiceMenu";
import { AboutTeaser } from "@/components/sections/About";
import { Footer } from "@/components/layout/Footer";
import { StickyBook } from "@/components/ui/StickyBook";
/** Story → lookbook → style finder → services → the studio's promise → footer. Before/after and reviews live on their own pages. */
export default function Home() { return <><Story /><CollectionStrip /><StyleFinder /><ServiceMenu limit={5} /><AboutTeaser /><Footer /><StickyBook /></>; }
