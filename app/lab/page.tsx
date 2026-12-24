import { notFound } from "next/navigation";
import Lab from "@/components/three/Lab";
/** Bare stage used by scripts/render_gallery.py. Development only. */
export default function Page() { if (process.env.NODE_ENV === "production") notFound(); return <Lab />; }
