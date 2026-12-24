"use client";
import dynamic from "next/dynamic";
const Experience = dynamic(() => import("@/components/three/Experience"), { ssr: false });
export default function Lab() { return <div style={{ background: "#F1E7E1", height: "100vh" }}><Experience /></div>; }
