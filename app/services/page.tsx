import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/PageTitle"; import { ServiceMenu } from "@/components/sections/ServiceMenu"; import { BeforeAfter } from "@/components/sections/BeforeAfter"; import { Footer } from "@/components/layout/Footer"; import { StickyBook } from "@/components/ui/StickyBook";
export const metadata: Metadata = { title: "Services" };
export default function Page() { return <><PageTitle a="Services" b="and prices">Everything we do for your hands and feet, with the time to set aside for each.</PageTitle><div className="[&>section]:pt-0"><ServiceMenu heading={false} /></div><BeforeAfter /><Footer /><StickyBook /></>; }
