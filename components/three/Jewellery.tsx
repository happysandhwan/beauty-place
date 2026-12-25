"use client";
import { useMemo } from "react";
import * as THREE from "three";

/** A finger's measured cross-section in its bone's space: centre and radius every 360/n degrees (angle 0 = back of the finger, +z). */
export type Section = { center: number[]; r: number[] };
export type RingKind = "turtle" | "tigerEye" | "silverBand";

const GOLD = { color: "#D8B06A", metalness: 1, roughness: 0.18 } as const;
const SILVER = { color: "#D9DCE1", metalness: 1, roughness: 0.22 } as const;

/**
 * A band swept around the finger's real cross-section so it touches skin all the way round.
 * `width` runs along the finger, `thick` outwards; `box` < 1 squares off the profile (0.35 = flat band, 1 = round wire).
 */
function bandGeometry(R: number[], width: number, thick: number, box = 1) {
  const n = R.length, m = 16, pos: number[] = [], idx: number[] = [], pw = (v: number) => Math.sign(v) * Math.abs(v) ** box;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = R[i] + thick * 0.55;
    for (let j = 0; j < m; j++) {
      const b = (j / m) * Math.PI * 2, rr = r + thick * pw(Math.cos(b));
      pos.push(Math.sin(a) * rr, width * pw(Math.sin(b)), Math.cos(a) * rr);
      const p = i * m + j, q = i * m + ((j + 1) % m), s = ((i + 1) % n) * m + j, t = ((i + 1) % n) * m + ((j + 1) % m);
      idx.push(p, q, s, q, t, s);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** an upper half-ellipsoid with its dome facing +z (out of the back of the finger) and flat UVs across its face */
function domeGeometry(rx: number, ry: number, rz: number) {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(rx, ry, rz);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / rx / 2 + 0.5, p.getY(i) / ry / 2 + 0.5);
  return g;
}

/** tiger's eye: banded golden-brown quartz with the bright chatoyant streak running across the stone */
function tigerEyeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "#2E1608"); g.addColorStop(0.5, "#6B3D16"); g.addColorStop(1, "#2A1407");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const y0 = (i / 70) * 300 - 20, amp = 6 + (i % 7) * 2, ph = i * 1.7, light = i % 3 !== 0;
    x.strokeStyle = light ? `rgba(214,150,60,${0.25 + (i % 5) * 0.08})` : "rgba(30,14,4,0.45)"; x.lineWidth = 1 + (i % 4);
    x.beginPath(); for (let u = 0; u <= 256; u += 8) x.lineTo(u, y0 + Math.sin(u / 40 + ph) * amp); x.stroke();
  }
  const s = x.createLinearGradient(0, 70, 0, 186); s.addColorStop(0, "rgba(255,214,130,0)"); s.addColorStop(0.5, "rgba(255,214,130,0.55)"); s.addColorStop(1, "rgba(255,214,130,0)");
  x.fillStyle = s; x.fillRect(0, 70, 256, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** a crystal-paved turtle: domed pavé shell, head toward the fingertip, four flippers and a tail */
function Turtle() {
  const { shell, studs, flipper } = useMemo(() => {
    const shell = domeGeometry(0.2, 0.25, 0.11), studs: [number, number, number, number][] = [];
    for (let ring = 0; ring < 4; ring++) {
      const k = ring / 3.4, n = ring === 0 ? 1 : 6 * ring;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * 0.4, x = Math.cos(a) * 0.2 * k, y = Math.sin(a) * 0.25 * k, z = 0.11 * Math.sqrt(Math.max(0, 1 - k * k)); studs.push([x, y, z + 0.006, 0.034 - ring * 0.003]); }
    }
    return { shell, studs, flipper: new THREE.SphereGeometry(1, 16, 10).scale(0.07, 0.11, 0.025) };
  }, []);
  const crystal = <meshPhysicalMaterial color="#FBF8FF" metalness={0.9} roughness={0.04} flatShading iridescence={0.5} envMapIntensity={1.8} />;
  return (
    <group>
      <mesh geometry={shell} castShadow><meshPhysicalMaterial {...SILVER} /></mesh>
      {studs.map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} scale={r}><icosahedronGeometry args={[1, 0]} />{crystal}</mesh>)}
      <mesh position={[0, 0.3, 0.04]} scale={[0.065, 0.08, 0.05]} castShadow><sphereGeometry args={[1, 16, 12]} /><meshPhysicalMaterial {...GOLD} /></mesh>
      {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy], i) => <mesh key={i} geometry={flipper} position={[sx * 0.19, sy * 0.15, 0.02]} rotation={[0, 0, sx * sy * -0.7]} castShadow><meshPhysicalMaterial {...GOLD} /></mesh>)}
      <mesh position={[0, -0.27, 0.02]} rotation={[Math.PI, 0, 0]} scale={[0.03, 0.06, 0.02]}><coneGeometry args={[1, 1, 8]} /><meshPhysicalMaterial {...GOLD} /></mesh>
    </group>
  );
}

/** an oval tiger's-eye cabochon in a silver bezel */
function TigerEye() {
  const { stone, map } = useMemo(() => ({ stone: domeGeometry(0.17, 0.23, 0.09), map: tigerEyeTexture() }), []);
  return (
    <group>
      <mesh scale={[0.2, 0.26, 0.05]} castShadow><torusGeometry args={[1, 0.17, 10, 40]} /><meshPhysicalMaterial {...SILVER} /></mesh>
      <mesh geometry={stone} position={[0, 0, 0.012]} castShadow><meshPhysicalMaterial map={map} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} /></mesh>
      {[1, -1].map((s) => <mesh key={s} position={[s * 0.23, 0, -0.03]} scale={[0.05, 0.12, 0.035]}><sphereGeometry args={[1, 12, 8]} /><meshPhysicalMaterial {...SILVER} /></mesh>)}
    </group>
  );
}

const TOP: Record<RingKind, { width: number; thick: number; box: number; metal: typeof GOLD | typeof SILVER; lift: number }> = {
  turtle: { width: 0.05, thick: 0.032, box: 1, metal: GOLD, lift: 0.05 },
  tigerEye: { width: 0.06, thick: 0.035, box: 1, metal: SILVER, lift: 0.06 },
  silverBand: { width: 0.17, thick: 0.045, box: 0.35, metal: SILVER, lift: 0.07 },
};

/** a ring made to sit on this finger: the band follows the measured cross-section and the top piece sits on the back of the finger */
export function Ring({ section, kind }: { section: Section; kind: RingKind }) {
  const t = TOP[kind];
  const band = useMemo(() => bandGeometry(section.r, t.width, t.thick, t.box), [section, t]);
  const [x, y, z] = section.center, top = section.r[0] + t.lift;
  return (
    <group position={[x, y, z]}>
      <mesh geometry={band} castShadow><meshPhysicalMaterial {...t.metal} side={THREE.DoubleSide} /></mesh>
      <group position={[0, 0, top]}>
        {kind === "turtle" && <group scale={1.55}><Turtle /></group>}
        {kind === "tigerEye" && <group scale={1.4}><TigerEye /></group>}
        {kind === "silverBand" && <mesh castShadow><boxGeometry args={[0.42, 0.4, 0.05]} /><meshPhysicalMaterial {...SILVER} roughness={0.3} /></mesh>}
      </group>
    </group>
  );
}
