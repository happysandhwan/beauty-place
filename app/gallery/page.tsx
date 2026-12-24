import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle"; import { CollectionGallery } from "@/components/collections/Collections"; import { Footer } from "@/components/layout/Footer"; import { StickyBook } from "@/components/ui/StickyBook";
export const metadata: Metadata = { title: "Gallery" };
export default function Page() { return <><PageTitle a="Eight" b="collections">Each look is a starting point. Try it on the 3D hand, then change anything you like.</PageTitle><CollectionGallery /><p className="gutter py-16 text-[0.92rem] text-mute">These images are renders of the 3D hand. Salon photography will replace them.</p><Footer /><StickyBook /></>; }
