"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { stage } from "@/lib/stage";
import { PAINT_ORDER, PALETTE, SHADES } from "@/lib/storyNails";
import { useStoryStore } from "@/store/storyStore";
import type { NailShape } from "@/lib/nailGeometry";

const NAMES = ["Thumb_Nail", "Index_Nail", "Middle_Nail", "Ring_Nail", "Pinky_Nail"];
const v = new THREE.Vector3(), tip = new THREE.Vector3(), a = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
const ease = (t: number) => t * t * (3 - 2 * t), cl = (x: number) => Math.min(1, Math.max(0, x));

export function PolishBottle({ home }: { home: [number, number, number] }) {
  const root = useRef<THREE.Group>(null!), wand = useRef<THREE.Group>(null!), { scene } = useThree(), nails = useRef<THREE.Mesh[]>([]);
  const m = useMemo(() => {
    const lacquer = new THREE.MeshPhysicalMaterial({ color: "#A80F1F", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.02 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.8, depthWrite: false });
    const gold = new THREE.MeshPhysicalMaterial({ color: "#D9B27E", metalness: 1, roughness: 0.2 }), cap = new THREE.MeshPhysicalMaterial({ color: "#F3E9E2", roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    const capGeo = new THREE.LatheGeometry([[0, 0], [0.64, 0], [0.68, 0.04], [0.68, 0.12], [0.6, 3.88], [0.57, 3.96], [0.5, 4.0], [0, 4.0]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const hair = new THREE.LatheGeometry([[0, -1.25], [0.05, -1.24], [0.11, -1.12], [0.135, -0.8], [0.11, -0.35], [0.085, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 20).scale(1.25, 1, 0.55);
    return { lacquer, glass, gold, cap, capGeo, hair, outer: new RoundedBoxGeometry(2.7, 3.3, 2.7, 8, 0.55), inner: new RoundedBoxGeometry(2.2, 2.65, 2.2, 6, 0.42) };
  }, []);
  const colour = useStoryStore((s) => s.colour), want = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const { show, open } = stage.bottle, w = wand.current; root.current.visible = show > 0.002; if (!root.current.visible) return;
    const s = ease(show); root.current.position.set(home[0], home[1] - (1 - s) * 16, home[2]); root.current.rotation.set(0.12, -0.5 + s * 0.9, 0.06 * (1 - s));
    root.current.updateMatrixWorld();
    // resting: screwed onto the bottle neck. painting: bristles ride the wet edge of the current nail.
    a.set(0, 2.02, 0).applyMatrix4(root.current.matrixWorld); root.current.getWorldQuaternion(qa);
    if (!nails.current.length) nails.current = NAMES.map((n) => scene.getObjectByName(n) as THREE.Mesh).filter(Boolean);
    const p = Math.min(4.999, Math.max(0, stage.story.polish)), i = PAINT_ORDER.indexOf(Math.floor(p)), t = p - Math.floor(p);
    // the lacquer in the bottle and on the brush is the shade going onto the nail being painted
    m.lacquer.color.lerp(want.set(colour === PALETTE ? SHADES[i].hex : colour), stage.snap ? 1 : 1 - Math.exp(-8 * Math.min(dt, 0.05)));
    const at = (i: number, t: number, out: THREE.Vector3) => { const nail = nails.current[i], sh = nail.userData.shape as NailShape; const y = THREE.MathUtils.lerp(0.12, sh.T - 0.05, cl(t)); return out.set(0, y, sh.z(0, y) + 0.05).applyMatrix4(nail.matrixWorld); };
    if (nails.current.length === 5) {
      at(i, t, tip); const nx = PAINT_ORDER.indexOf(Math.min(4, Math.floor(p) + 1)); if (t > 0.9 && p < 4.9) { const h = (t - 0.9) / 0.1; tip.lerp(at(nx, 0, v), ease(h)); tip.z += Math.sin(h * Math.PI) * 1.2; }
      nails.current[i].getWorldQuaternion(qn); dir.set(0.35, 0.95, 0.8).normalize().applyQuaternion(qn); qb.setFromUnitVectors(up, dir);
      const o = ease(cl((open - 0.35) / 0.65)), lift = ease(cl(open / 0.35)) * 3.4;
      tip.addScaledVector(dir, 3.05); // bristle tip is this far below the cap base
      const P = w.position.copy(a).addScaledVector(v.set(0, 1, 0).applyQuaternion(qa), lift).lerp(tip, o); P.z += Math.sin(o * Math.PI) * 5;
      w.quaternion.copy(qa).multiply(qn.setFromAxisAngle(up, cl(open / 0.35) * 5)).slerp(qb, o);
    }
  });
  return (
    <>
      <group ref={root} visible={false} scale={1.05}>
        <mesh geometry={m.inner} material={m.lacquer} castShadow /><mesh geometry={m.outer} material={m.glass} renderOrder={3} />
        <mesh position={[0, 1.8, 0]} material={m.gold} castShadow><cylinderGeometry args={[0.52, 0.52, 0.5, 40]} /></mesh>
      </group>
      <group ref={wand}>
        <group name="wand"><WandVisibility /><mesh geometry={m.capGeo} material={m.cap} castShadow /><mesh position={[0, 0.16, 0]} material={m.gold}><cylinderGeometry args={[0.695, 0.695, 0.16, 48]} /></mesh>
          <mesh position={[0, -0.9, 0]} material={m.gold}><cylinderGeometry args={[0.07, 0.09, 1.9, 16]} /></mesh><mesh position={[0, -1.82, 0]} geometry={m.hair} material={m.lacquer} castShadow /></group>
      </group>
    </>
  );
}
function WandVisibility() { const r = useRef<THREE.Object3D>(null!); useFrame(() => { r.current.parent!.visible = stage.bottle.show > 0.002; }); return <object3D ref={r} />; }
