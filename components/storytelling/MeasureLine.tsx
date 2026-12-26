"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { bridge } from "@/lib/stage";
import { LENGTHS, LENGTH_CM } from "@/data/nailOptions";
import { useStoryStore } from "@/store/storyStore";
/** A gauge pinned to the middle nail: cuticle to tip, projected from the 3D scene every frame. */
export function MeasureLine() {
  const g = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const tick = () => {
      const el = g.current, cam = bridge.camera; if (!el || !cam || !bridge.tip || !bridge.cuticle || Number(el.parentElement!.style.opacity) === 0) return;
      a.copy(bridge.cuticle).project(cam); b.copy(bridge.tip).project(cam); const X = (v: THREE.Vector3) => (v.x * 0.5 + 0.5) * innerWidth, Y = (v: THREE.Vector3) => (0.5 - v.y * 0.5) * innerHeight;
      const dx = X(b) - X(a), dy = Y(b) - Y(a), len = Math.hypot(dx, dy); el.style.transform = `translate(${X(a) + 16}px, ${Y(a)}px) rotate(${Math.atan2(dy, dx)}rad)`; el.style.width = `${len}px`;
    };
    gsap.ticker.add(tick); return () => gsap.ticker.remove(tick);
  }, []);
  const length = useStoryStore((s) => s.length), mm = Math.round(LENGTH_CM[LENGTHS[length]] * 10);
  return (
    <div data-measure aria-hidden className="pointer-events-none fixed inset-0 z-20 text-champagne">
      <div ref={g} className="absolute left-0 top-0 h-0 origin-left border-t border-current"><i className="absolute -top-[7px] left-0 h-[13px] border-l border-current" /><i className="absolute -top-[7px] right-0 h-[13px] border-l border-current" /><span className="absolute left-1/2 top-3 -translate-x-1/2 rotate-90 whitespace-nowrap pl-10 text-[0.86rem] font-semibold tabular-nums">+{mm} mm</span></div>
    </div>
  );
}
