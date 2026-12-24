import Link from "next/link"; import { PageTitle } from "@/components/ui/PageTitle";
export default function NotFound() { return <div className="min-h-svh"><PageTitle a="This page" b="isn’t here">The address may have changed.</PageTitle><div className="gutter"><Link href="/" className="btn">Go to the homepage</Link></div></div>; }
