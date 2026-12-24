"use client";
import { forwardRef, useImperativeHandle, useMemo } from "react";
import * as THREE from "three";
import type { Accessory } from "@/data/nailOptions";
import type { NailShape } from "@/lib/nailGeometry";

export interface DecorHandle { set: (a: Accessory, b: Accessory, t: number) => void; place: (s: NailShape, moved: boolean) => void }

/* geometry and materials are shared by every nail */
let kit: ReturnType<typeof makeKit> | null = null;
function makeKit() {
  const gem = new THREE.LatheGeometry([[0.92, -0.12], [1, 0.02], [0.8, 0.32], [0.52, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(Math.PI / 2).toNonIndexed(); gem.computeVertexNormals();
  const setting = new THREE.TorusGeometry(0.98, 0.1, 8, 28);
  const pearl = new THREE.SphereGeometry(1, 28, 20).translate(0, 0, 0.55);
  // bow: a pinched, creased lobe mirrored left and right, two tails and a knot
  const lobe = new THREE.SphereGeometry(1, 36, 24); const p = lobe.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (x + 1) / 2, w = 0.16 + 0.84 * Math.pow(Math.sin(Math.min(1, t * 0.98 + 0.06) * Math.PI * 0.56), 1.4); const ry = y * w; const crease = Math.exp(-Math.pow((y - 0.1) / 0.16, 2)) * (1 - t) * 0.5 + Math.exp(-Math.pow((y + 0.4) / 0.14, 2)) * (1 - t) * 0.35; p.setXYZ(i, t * 1.05, ry * 0.62 + t * 0.10, z * (0.22 + 0.16 * w) * (1 - crease) + 0.2); }
  lobe.computeVertexNormals(); const lobe2 = lobe.clone().scale(-1, 1, 1); const ix = lobe2.index!.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } lobe2.computeVertexNormals();
  const tailShape = new THREE.Shape(); tailShape.moveTo(-0.08, 0); tailShape.bezierCurveTo(-0.12, -0.4, -0.2, -0.7, -0.24, -1.05); tailShape.lineTo(-0.02, -0.92); tailShape.lineTo(0.2, -1.08); tailShape.bezierCurveTo(0.14, -0.7, 0.08, -0.4, 0.08, 0);
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, 0.05);
  const knot = new THREE.SphereGeometry(0.2, 24, 18).scale(0.85, 1, 0.9).translate(0, 0.02, 0.24);
  const heart = new THREE.Shape(); heart.moveTo(0, -0.9); heart.bezierCurveTo(-1.5, 0.1, -0.85, 1.05, 0, 0.42); heart.bezierCurveTo(0.85, 1.05, 1.5, 0.1, 0, -0.9);
  const charm = new THREE.ExtrudeGeometry(heart, { depth: 0.1, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 6, curveSegments: 18 }).translate(0, 0, 0.16);
  const stud = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const M = THREE.MeshPhysicalMaterial;
  return {
    geo: { gem, setting, pearl, lobe, lobe2, tail, knot, charm, stud },
    mat: { gem: new M({ emissive: "#9d97b5", emissiveIntensity: 0.22, color: "#ffffff", metalness: 1, roughness: 0.03, flatShading: true, envMapIntensity: 2.6, iridescence: 0.7, iridescenceIOR: 1.6 }), gold: new M({ color: "#DDB072", metalness: 1, roughness: 0.17 }), pearl: new M({ color: "#F6EDE6", roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.15, iridescence: 0.55, iridescenceIOR: 1.45, sheen: 0.4, sheenColor: new THREE.Color("#ffd8dc") }), satin: new M({ color: "#F1C9CB", roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.12 }) },
  };
}
type Part = [geo: keyof ReturnType<typeof makeKit>["geo"], mat: keyof ReturnType<typeof makeKit>["mat"], size: number, spin?: number];
/** x in half-widths, y in centimetres from the cuticle for a 0.92 cm wide nail; everything scales with the nail */
const LAYOUT: Record<Accessory, { x: number; y: number; parts: Part[] }[]> = {
  none: [], foil: [],
  rhinestones: [[0, 0.3, 0.115], [-0.4, 0.27, 0.066], [0.4, 0.27, 0.066], [-0.68, 0.39, 0.048], [0.68, 0.39, 0.048], [0, 0.5, 0.06], [0, 0.625, 0.045], [0, 0.72, 0.032]].map(([x, y, s]) => ({ x, y, parts: [["gem", "gem", s], ["setting", "gold", s]] as Part[] })),
  pearls: [[0, 0.26, 0.075], [0, 0.42, 0.06], [0, 0.55, 0.047], [0, 0.655, 0.036], [0, 0.735, 0.026], [-0.36, 0.28, 0.04], [0.36, 0.28, 0.04]].map(([x, y, s]) => ({ x, y, parts: [["pearl", "pearl", s]] as Part[] })),
  charms: [{ x: 0, y: 0.5, parts: [["charm", "gold", 0.15]] }, ...[[0, 0.24, 0.03], [-0.42, 0.34, 0.022], [0.42, 0.34, 0.022], [0, 0.78, 0.022]].map(([x, y, s]) => ({ x, y, parts: [["stud", "gold", s]] as Part[] }))],
  bow: [{ x: 0, y: 0.46, parts: [["lobe", "satin", 0.34], ["lobe2", "satin", 0.34], ["tail", "satin", 0.34, -0.42], ["tail", "satin", 0.34, 0.42], ["knot", "satin", 0.36]] }, { x: 0, y: 0.475, parts: [["pearl", "pearl", 0.05]] }],
};
const n = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);

export const NailDecorations = forwardRef<DecorHandle, { seed: number }>(function NailDecorations({ seed }, ref) {
  const root = useMemo(() => new THREE.Group(), []);
  const api = useMemo(() => {
    kit ??= makeKit(); const sets: Partial<Record<Accessory, THREE.Group>> = {}, amount: Partial<Record<Accessory, number>> = {}; let fresh = false;
    const ensure = (a: Accessory) => {
      if (sets[a] || !LAYOUT[a].length) return; const g = new THREE.Group();
      for (const it of LAYOUT[a]) { const h = new THREE.Group(); h.userData = it; for (const [ge, ma, s, spin] of it.parts) { const m = new THREE.Mesh(kit!.geo[ge], kit!.mat[ma]); m.scale.setScalar(s); m.rotation.z = (spin ?? 0) + (ge === "gem" ? seed + it.x : 0); m.castShadow = true; h.add(m); } g.add(h); }
      sets[a] = g; root.add(g); fresh = true;
    };
    return {
      set(a: Accessory, b: Accessory, t: number) { ensure(a); ensure(b); for (const k in sets) amount[k as Accessory] = 0; if (a !== b) amount[a] = Math.max(0, 1 - t / 0.35); amount[b] = a === b ? 1 : Math.max(0, (t - 0.45) / 0.55); },
      place(s: NailShape, moved: boolean) {
        for (const k in sets) {
          const g = sets[k as Accessory]!, amt = amount[k as Accessory] ?? 0; g.visible = amt > 0.001; if (!g.visible) continue;
          const unit = s.hw / 0.46, N = g.children.length;
          g.children.forEach((h, i) => {
            // each piece lands in turn, with a small settle
            const f = Math.min(1, Math.max(0, amt * (1 + 0.12 * N) - i * 0.12)), sc = f <= 0 ? 0.0001 : 1 + 1.9 * Math.pow(f - 1, 3) + 0.9 * Math.pow(f - 1, 2);
            h.scale.setScalar(Math.max(0.0001, sc) * unit);
            const x = h.userData.x * s.hw, y = h.userData.y * unit, z = s.z(x, y); s.normal(x, y, n);
            h.position.set(x, y, z).addScaledVector(n, 0.002 + (1 - f) * 0.35); if (moved || fresh || f < 1) h.quaternion.setFromUnitVectors(zAxis, n);
          });
        }
        fresh = false;
      },
    };
  }, [root, seed]);
  useImperativeHandle(ref, () => api, [api]);
  return <primitive object={root} />;
});
