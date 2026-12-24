import type { Metadata } from "next";
import { Studio } from "@/components/customizer/Studio";
export const metadata: Metadata = { title: "Nail Studio", description: "Design each nail on a realistic 3D hand and see the price as you go." };
export default function Page() { return <Studio />; }
