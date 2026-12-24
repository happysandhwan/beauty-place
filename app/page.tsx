import { Story } from "@/components/storytelling/Story";
import { CollectionStrip } from "@/components/collections/Collections";
import { ServiceMenu } from "@/components/sections/ServiceMenu";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { AboutTeaser } from "@/components/sections/About";
import { Reviews } from "@/components/sections/Reviews";
import { Footer } from "@/components/layout/Footer";
import { StickyBook } from "@/components/ui/StickyBook";
export default function Home() { return <><Story /><CollectionStrip /><ServiceMenu limit={5} /><BeforeAfter /><AboutTeaser /><Reviews /><Footer /><StickyBook /></>; }
