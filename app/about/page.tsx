import type { Metadata } from "next"; import Image from "next/image";
import { PHOTOS } from "@/data/salonConfig"; import { STORY } from "@/components/sections/About"; import { Reviews } from "@/components/sections/Reviews"; import { Footer } from "@/components/layout/Footer"; import { PageTitle } from "@/components/ui/PageTitle"; import { StickyBook } from "@/components/ui/StickyBook";
export const metadata: Metadata = { title: "About" };
const Block = ({ i, className = "" }: { i: number; className?: string }) => <div className={className}><h2 className="text-[clamp(2rem,3.4vw,3.3rem)]">{STORY[i].h}</h2><p className="mt-4 max-w-[32rem] text-[1.08rem]">{STORY[i].p}</p></div>;
export default function Page() {
  return <><PageTitle a="Beauty in" b="every detail." /><div className="gutter grid gap-y-20 md:grid-cols-12 md:gap-x-6 md:gap-y-32">
    <div className="relative aspect-[16/10] overflow-hidden bg-blush md:col-span-8"><Image src={PHOTOS.studio ?? "/images/looks/cherry-chrome-waves-on-blush.webp"} alt="Cherry red almond nails with silver chrome waves" fill preload fetchPriority="high" sizes="(max-width:768px) 92vw, 66vw" className="object-cover" /></div><Block i={0} className="self-end md:col-span-4" />
    <Block i={1} className="self-center md:col-span-5 md:col-start-2" /><div className="relative aspect-[4/5] overflow-hidden bg-shell md:col-span-5 md:col-start-8"><Image src={PHOTOS.artist ?? "/images/bottle.webp"} alt="Polish being applied to a nail" fill sizes="(max-width:768px) 92vw, 40vw" className="object-cover" /></div>
    <Block i={2} className="md:col-span-4" /><Block i={3} className="md:col-span-4" /><Block i={4} className="md:col-span-4" /></div><div className="h-32" /><Reviews /><Footer /><StickyBook /></>;
}
