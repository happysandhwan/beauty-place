"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStoryStore } from "@/store/storyStore";
import { SmoothScroll } from "./SmoothScroll";
import { Header } from "@/components/navigation/Header";
import { WhatsAppFloat } from "@/components/ui/WhatsAppFloat";
import { Motion } from "@/components/ui/Motion";
import { Loader } from "@/components/ui/Loader";
import { ArchDefs } from "@/components/home/Motifs";
const Experience = dynamic(() => import("@/components/three/Experience"), { ssr: false });
const hasWebGL = () => { try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; } };

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), wants3D = path === "/" || path.startsWith("/studio") || path === "/lab", webgl = useStoryStore((s) => s.webgl), [load, setLoad] = useState(false);
  // the 3D bundle is fetched only when a page needs it, and stays mounted from then on
  useEffect(() => { if (!wants3D || load) return; if (hasWebGL()) setLoad(true); else useStoryStore.getState().set({ webgl: false }); }, [wants3D, load]);
  return (
    <>
      <a href="#main" className="fixed left-3 top-3 z-[90] -translate-y-24 rounded-full bg-burgundy px-5 py-3 text-ivory focus:translate-y-0">Skip to content</a>
      <SmoothScroll /><Header />{load && webgl && <Experience />}
      <main id="main">{children}</main><ArchDefs /><WhatsAppFloat /><Motion /><Loader />
    </>
  );
}
