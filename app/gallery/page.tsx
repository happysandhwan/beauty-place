import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle"; import { CollectionGallery } from "@/components/collections/Collections"; import { Footer } from "@/components/layout/Footer"; import { StickyBook } from "@/components/ui/StickyBook";
export const metadata: Metadata = { title: "Gallery" };
export default function Page() { return <><PageTitle a="Twelve" b="collections">Each look is a starting point. Try it on the 3D hand, then change anything you like.</PageTitle><CollectionGallery /><p className="gutter py-16 text-[0.92rem] text-mute">Try any look on the 3D hand: the preset is a close match to the photograph, ready for you to change.</p><Footer /><StickyBook /></>; }
