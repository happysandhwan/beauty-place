"use client";
import { forwardRef, useImperativeHandle, useMemo } from "react";
import * as THREE from "three";
import type { Accessory, ArtPlace } from "@/data/nailOptions";
import type { NailShape } from "@/lib/nailGeometry";
import { stage } from "@/lib/stage";

/* geometry and materials are shared by every nail */
let kit: ReturnType<typeof makeKit> | null = null;
function makeKit() {
  const gem = new THREE.LatheGeometry([[0.92, -0.12], [1, 0.02], [0.8, 0.32], [0.52, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(Math.PI / 2).toNonIndexed(); gem.computeVertexNormals();
  const setting = new THREE.TorusGeometry(0.98, 0.1, 8, 28);
  const pearl = new THREE.SphereGeometry(1, 28, 20).translate(0, 0, 0.55);
  // bow: a pinched, creased lobe mirrored left and right, two tails and a knot
  const lobe = new THREE.SphereGeometry(1, 36, 24); const p = lobe.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (x + 1) / 2, w = 0.16 + 0.84 * Math.pow(Math.sin(Math.min(1, t * 0.98 + 0.06) * Math.PI * 0.56), 1.4); const ry = y * w; const crease = Math.exp(-Math.pow((y - 0.1) / 0.16, 2)) * (1 - t) * 0.5 + Math.exp(-Math.pow((y + 0.4) / 0.14, 2)) * (1 - t) * 0.35; p.setXYZ(i, t * 1.05, ry * 0.62 + t * 0.10, z * (0.22 + 0.16 * w) * (1 - crease) + 0.2); }
  lobe.computeVertexNormals(); const lobe2 = mirror(lobe);
  const tailShape = new THREE.Shape(); tailShape.moveTo(-0.08, 0); tailShape.bezierCurveTo(-0.12, -0.4, -0.2, -0.7, -0.24, -1.05); tailShape.lineTo(-0.02, -0.92); tailShape.lineTo(0.2, -1.08); tailShape.bezierCurveTo(0.14, -0.7, 0.08, -0.4, 0.08, 0);
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, 0.05);
  const knot = new THREE.SphereGeometry(0.2, 24, 18).scale(0.85, 1, 0.9).translate(0, 0.02, 0.24);
  const heart = new THREE.Shape(); heart.moveTo(0, -0.9); heart.bezierCurveTo(-1.5, 0.1, -0.85, 1.05, 0, 0.42); heart.bezierCurveTo(0.85, 1.05, 1.5, 0.1, 0, -0.9);
  const charm = new THREE.ExtrudeGeometry(heart, { depth: 0.1, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 6, curveSegments: 18 }).translate(0, 0, 0.16);
  const stud = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  // --- pieces for the 3D art designs
  // a cupped petal growing out along +y from the origin
  const petal = new THREE.SphereGeometry(1, 22, 14); { const q = petal.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) * 0.46, y = q.getY(i) * 0.9 + 0.88, z = q.getZ(i) * 0.2; q.setXYZ(i, x * (0.55 + 0.45 * Math.min(1, y / 1.1)), y, z + 0.12 * (x * x) * 6 + 0.18); } petal.computeVertexNormals(); }
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0.05); wingShape.bezierCurveTo(0.3, 0.85, 1.1, 1.05, 1.15, 0.5); wingShape.bezierCurveTo(1.18, 0.12, 0.6, 0.02, 0.35, -0.02); wingShape.bezierCurveTo(0.85, -0.2, 0.85, -0.8, 0.45, -0.82); wingShape.bezierCurveTo(0.15, -0.8, 0.05, -0.4, 0, -0.08);
  const wing = new THREE.ExtrudeGeometry(wingShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 16 }).translate(0.02, 0, 0.1); const wing2 = mirror(wing);
  const body = new THREE.CapsuleGeometry(0.09, 0.9, 4, 10).translate(0, -0.05, 0.12);
  const ribbon = new THREE.TorusGeometry(1, 0.14, 8, 28, Math.PI * 0.95).scale(1, 1, 0.45).translate(0, 0, 0.08);
  const drop = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55);
  const extrude = (s: THREE.Shape, d = 0.08, b = 0.12) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, b + 0.02);
  const starS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1; if (i) starS.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starS.moveTo(Math.cos(a) * r, Math.sin(a) * r); } starS.closePath();
  const moonS = new THREE.Shape(); moonS.absarc(0, 0, 1, 0.6, Math.PI * 2 - 0.6, false); moonS.absarc(0.55, 0, 0.78, Math.PI * 2 - 1.05, 1.05, true);
  const crownS = new THREE.Shape(); crownS.moveTo(-1, -0.45); crownS.lineTo(1, -0.45); crownS.lineTo(1.05, 0.5); crownS.lineTo(0.55, 0.05); crownS.lineTo(0, 0.7); crownS.lineTo(-0.55, 0.05); crownS.lineTo(-1.05, 0.5); crownS.closePath();
  const M = THREE.MeshPhysicalMaterial;
  return {
    geo: { gem, setting, pearl, lobe, lobe2, tail, knot, charm, stud, petal, wing, wing2, body, ribbon, drop, star: extrude(starS), moon: extrude(moonS), crown: extrude(crownS, 0.1, 0.08), heartFlat: extrude(heart, 0.12, 0.14) },
    mat: {
      gem: new M({ emissive: "#9d97b5", emissiveIntensity: 0.22, color: "#ffffff", metalness: 1, roughness: 0.03, flatShading: true, envMapIntensity: 2.6, iridescence: 0.7, iridescenceIOR: 1.6 }),
      gold: new M({ color: "#DDB072", metalness: 1, roughness: 0.17 }),
      pearl: new M({ color: "#F6EDE6", roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.15, iridescence: 0.55, iridescenceIOR: 1.45, sheen: 0.4, sheenColor: new THREE.Color("#ffd8dc") }),
      satin: new M({ color: "#F1C9CB", roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
      ruby: new M({ color: "#C0122C", metalness: 0.6, roughness: 0.04, flatShading: true, envMapIntensity: 2.4, clearcoat: 1 }),
      emerald: new M({ color: "#11845A", metalness: 0.6, roughness: 0.04, flatShading: true, envMapIntensity: 2.4, clearcoat: 1 }),
      water: new M({ color: "#ffffff", roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 3.6, specularIntensity: 1, ior: 1.33 }),
      ink: new M({ color: "#2A1A1E", roughness: 0.4, clearcoat: 0.6 }),
    },
  };
}
function mirror(g: THREE.BufferGeometry) { const m = g.clone().scale(-1, 1, 1); if (m.index) { const ix = m.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } } else { const p = m.attributes.position; for (let i = 0; i < p.count; i += 3) { for (const at of Object.values(m.attributes)) { const s = at.itemSize, arr = at.array as Float32Array; for (let k = 0; k < s; k++) { const t = arr[(i + 1) * s + k]; arr[(i + 1) * s + k] = arr[(i + 2) * s + k]; arr[(i + 2) * s + k] = t; } } } } m.computeVertexNormals(); return m; }
type Kit = ReturnType<typeof makeKit>;
/** tint: coloured gel in the art colour; chrome: mirror metal in the art colour; crystal: a tinted faceted stone */
type MatId = keyof Kit["mat"] | "tint" | "chrome" | "crystal";
/** one mesh of a piece: geometry, material, scale; r spins it on the nail, t tilts it up, ry rolls it; x/y/z nudge it inside the piece */
interface Part { g: keyof Kit["geo"]; m: MatId; s: number; r?: number; t?: number; ry?: number; x?: number; y?: number; z?: number; sx?: number; sy?: number }
/** a piece sits on the nail surface: x in half-widths, y in centimetres (for a 0.92 cm wide nail; everything scales with the nail) */
interface Item { x: number; y: number; parts: Part[] }
interface Layout { anchor: "abs" | ArtPlace; items: Item[] }
const P = (g: Part["g"], m: MatId, s: number, o: Partial<Part> = {}): Part => ({ g, m, s, ...o });
const gemSet = (s: number, m: MatId = "gem"): Part[] => [P("gem", m, s), P("setting", "gold", s)];

/** the accessories, laid out from the cuticle exactly as before */
const ACCESSORY_LAYOUT: Record<Accessory, Layout> = {
  none: { anchor: "abs", items: [] }, foil: { anchor: "abs", items: [] },
  rhinestones: { anchor: "abs", items: [[0, 0.3, 0.115], [-0.4, 0.27, 0.066], [0.4, 0.27, 0.066], [-0.68, 0.39, 0.048], [0.68, 0.39, 0.048], [0, 0.5, 0.06], [0, 0.625, 0.045], [0, 0.72, 0.032]].map(([x, y, s]) => ({ x, y, parts: gemSet(s) })) },
  pearls: { anchor: "abs", items: [[0, 0.26, 0.075], [0, 0.42, 0.06], [0, 0.55, 0.047], [0, 0.655, 0.036], [0, 0.735, 0.026], [-0.36, 0.28, 0.04], [0.36, 0.28, 0.04]].map(([x, y, s]) => ({ x, y, parts: [P("pearl", "pearl", s)] })) },
  charms: { anchor: "abs", items: [{ x: 0, y: 0.5, parts: [P("charm", "gold", 0.15)] }, ...[[0, 0.24, 0.03], [-0.42, 0.34, 0.022], [0.42, 0.34, 0.022], [0, 0.78, 0.022]].map(([x, y, s]) => ({ x, y, parts: [P("stud", "gold", s)] }))] },
  bow: { anchor: "abs", items: [{ x: 0, y: 0.46, parts: [P("lobe", "satin", 0.34), P("lobe2", "satin", 0.34), P("tail", "satin", 0.34, { r: -0.42 }), P("tail", "satin", 0.34, { r: 0.42 }), P("knot", "satin", 0.36)] }, { x: 0, y: 0.475, parts: [P("pearl", "pearl", 0.05)] }] },
};
const flower = (s: number, n = 5, m: MatId = "tint"): Part[] => [...Array.from({ length: n }, (_, i) => P("petal", m, s, { r: (i * Math.PI * 2) / n, t: 0.28 })), P("pearl", "pearl", s * 0.42)];
const rose = (s: number): Part[] => [
  P("pearl", "tint", s * 0.5, { sx: 0.8 }), ...Array.from({ length: 4 }, (_, i) => P("petal", "tint", s * 0.5, { r: i * 1.57 + 0.3, t: 1.05 })),
  ...Array.from({ length: 6 }, (_, i) => P("petal", "tint", s * 0.75, { r: i * 1.047 + 0.7, t: 0.7 })), ...Array.from({ length: 7 }, (_, i) => P("petal", "tint", s, { r: i * 0.898, t: 0.32 })),
];
const arc = (n: number, w: number, y0: number, sag: number, f: (i: number, t: number) => Part[]): Item[] => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0.5, x = (t * 2 - 1) * w; return { x, y: y0 + sag * (1 - (x / w) ** 2), parts: f(i, t) }; });
/** the 3D art designs; positions are offsets from the anchor (the design's placement) */
export const ART_LAYOUT: Record<string, Layout> = {
  flowers3d: { anchor: "center", items: [{ x: -0.3, y: -0.2, parts: flower(0.075) }, { x: 0.34, y: 0.1, parts: flower(0.06) }, { x: -0.12, y: 0.36, parts: flower(0.048) }] },
  bridalPearls: { anchor: "base", items: arc(7, 0.58, -0.02, 0.14, (i, t) => [P("pearl", "pearl", 0.03 + 0.022 * (1 - Math.abs(t * 2 - 1)))]) },
  kundan: { anchor: "center", items: [{ x: 0, y: 0, parts: gemSet(0.11, "ruby") }, ...[[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.2], [0.36, 0.2]].map(([x, y]) => ({ x, y, parts: gemSet(0.05, "emerald") })), ...[[0, -0.2], [0, 0.2], [-0.5, 0], [0.5, 0]].map(([x, y]) => ({ x, y, parts: [P("stud", "gold", 0.026)] }))] },
  diamondLine: { anchor: "center", items: [-0.36, -0.18, 0, 0.18, 0.34].map((y, i) => ({ x: 0, y, parts: gemSet([0.07, 0.06, 0.05, 0.042, 0.034][i]) })) },
  crystalFlowers: { anchor: "center", items: [{ x: -0.15, y: -0.12, s: 1 }, { x: 0.3, y: 0.24, s: 0.7 }].map(({ x, y, s }) => ({ x, y, parts: [...Array.from({ length: 6 }, (_, i) => P("gem", "crystal", 0.045 * s, { x: Math.cos(i * 1.047) * 0.085 * s, y: Math.sin(i * 1.047) * 0.085 * s })), P("pearl", "pearl", 0.04 * s)] })) },
  pearlChains: { anchor: "center", items: [...arc(9, 0.85, -0.1, -0.16, () => [P("pearl", "pearl", 0.032)]), ...arc(7, 0.8, 0.16, -0.14, () => [P("pearl", "pearl", 0.026)])] },
  diamondCluster: { anchor: "base", items: [[0, 0.05, 0.075], [-0.3, 0.0, 0.05], [0.28, 0.02, 0.055], [-0.15, 0.17, 0.04], [0.14, 0.19, 0.045], [-0.42, 0.14, 0.03], [0.44, 0.16, 0.032], [0, 0.3, 0.032]].map(([x, y, s]) => ({ x, y, parts: [P("gem", "gem", s)] })) },
  roses: { anchor: "center", items: [{ x: 0, y: 0, parts: rose(0.075) }, { x: 0.42, y: -0.3, parts: rose(0.04) }] },
  butterfly3d: { anchor: "center", items: [{ x: 0, y: 0, parts: [P("wing", "tint", 0.2, { ry: -0.45, r: 0.15 }), P("wing2", "tint", 0.2, { ry: 0.45, r: 0.15 }), P("body", "ink", 0.2, { r: 0.15 })] }] },
  ribbons: { anchor: "center", items: [[-0.55, -0.42, 0.6], [-0.2, -0.24, -2.5], [0.15, -0.02, 0.6], [0.45, 0.2, -2.5], [0.7, 0.42, 0.6]].map(([x, y, r]) => ({ x: x * 0.9, y, parts: [P("ribbon", "chrome", 0.12, { r })] })) },
  crystalHearts: { anchor: "center", items: [{ x: 0, y: 0, parts: [P("heartFlat", "crystal", 0.13)] }, { x: 0.42, y: -0.28, parts: [P("heartFlat", "crystal", 0.06, { r: 0.4 })] }, { x: -0.38, y: 0.3, parts: [P("heartFlat", "crystal", 0.05, { r: -0.4 })] }] },
  droplets: { anchor: "center", items: [[0, 0, 0.11], [-0.4, -0.3, 0.06], [0.36, 0.28, 0.07], [0.3, -0.38, 0.045], [-0.32, 0.42, 0.05], [0.05, 0.55, 0.035]].map(([x, y, s]) => ({ x, y, parts: [P("drop", "water", s)] })) },
  miniCharms: { anchor: "center", items: [{ x: 0.22, y: 0.3, parts: [P("star", "gold", 0.085, { r: 0.2 })] }, { x: -0.28, y: -0.02, parts: [P("moon", "gold", 0.085, { r: 0.9 })] }, { x: 0.18, y: -0.34, parts: [P("charm", "gold", 0.07)] }, ...[[-0.1, 0.5], [0.45, 0], [-0.4, -0.42]].map(([x, y]) => ({ x, y, parts: [P("stud", "gold", 0.022)] }))] },
  crown: { anchor: "base", items: [{ x: 0, y: 0.1, parts: [P("crown", "gold", 0.2)] }, { x: 0, y: 0.08, parts: gemSet(0.04, "ruby") }, ...[[-0.42, 0.22], [0.42, 0.22], [0, 0.26]].map(([x, y]) => ({ x, y, parts: [P("gem", "gem", 0.03)] }))] },
};

export interface DecorHandle {
  /** crossfade from layout a to layout b (t 0..1) */
  set: (a: string, b: string, t: number) => void;
  place: (s: NailShape, moved: boolean) => void;
  /** art pieces only: their colour, size and placement */
  style: (c1: string, size: number, at: ArtPlace | null) => void;
  /** homepage jewels: pieces `appear` floating around the hand, then `settle` onto the nail one after another (1, 1 = at rest) */
  fly: (appear: number, settle: number) => void;
}
const n = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), off = new THREE.Vector3();
const hash = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
/** The 3D pieces on one nail. Used by every nail on the hand (one for accessories, one for art) and by the art thumbnails. */
export class Decor implements DecorHandle {
  root = new THREE.Group(); private sets: Record<string, THREE.Group> = {}; private amount: Record<string, number> = {}; private fresh = false;
  private own: Record<"tint" | "chrome" | "crystal", THREE.MeshPhysicalMaterial>; private size = 1; private at: ArtPlace | null = null; private flyA = 1; private flyS = 1; private flying = false;
  constructor(private layouts: Record<string, Layout>, private seed: number) {
    kit ??= makeKit(); const M = THREE.MeshPhysicalMaterial;
    this.own = { tint: new M({ color: "#F1C9CB", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: new THREE.Color("#ffffff") }), chrome: new M({ color: "#D7DADF", metalness: 1, roughness: 0.1, envMapIntensity: 2 }), crystal: new M({ color: "#F06A8A", metalness: 0.55, roughness: 0.03, flatShading: true, clearcoat: 1, iridescence: 0.5, iridescenceIOR: 1.5, envMapIntensity: 2.6 }) };
  }
  private ensure(a: string) {
    if (this.sets[a] || !this.layouts[a]?.items.length) return; const g = new THREE.Group(), k = kit!;
    for (const it of this.layouts[a].items) {
      const h = new THREE.Group(); h.userData = it;
      for (const p of it.parts) { const m = new THREE.Mesh(k.geo[p.g], p.m in this.own ? this.own[p.m as keyof Decor["own"]] : k.mat[p.m as keyof Kit["mat"]]); m.rotation.order = "ZXY"; m.scale.set(p.s * (p.sx ?? 1), p.s * (p.sy ?? 1), p.s); m.rotation.set(p.t ?? 0, p.ry ?? 0, (p.r ?? 0) + (p.g === "gem" ? this.seed + it.x : 0)); m.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); m.castShadow = true; m.renderOrder = p.m === "water" ? 2 : 0; h.add(m); }
      g.add(h);
    }
    this.sets[a] = g; this.root.add(g); this.fresh = true;
  }
  set(a: string, b: string, t: number) { this.ensure(a); this.ensure(b); for (const k in this.sets) this.amount[k] = 0; if (a !== b) this.amount[a] = Math.max(0, 1 - t / 0.35); this.amount[b] = a === b ? 1 : Math.max(0, (t - 0.45) / 0.55); }
  style(c1: string, size: number, at: ArtPlace | null) {
    if (this.size !== size || this.at !== at) this.fresh = true; this.size = size; this.at = at;
    this.own.tint.color.set(c1); this.own.chrome.color.set(c1); this.own.crystal.color.set(c1);
  }
  fly(appear: number, settle: number) { this.flyA = appear; this.flyS = settle; }
  place(s: NailShape, moved: boolean) {
    const unit = s.hw / 0.46, flying = this.flyS < 0.999, now = stage.calm ? 0 : performance.now() / 1000;
    if (this.flying && !flying) this.fresh = true; this.flying = flying;
    for (const k in this.sets) {
      const g = this.sets[k], amt = this.amount[k] ?? 0; g.visible = amt > 0.001; if (!g.visible) continue;
      const L = this.layouts[k], N = g.children.length, at = L.anchor === "abs" ? null : this.at ?? L.anchor, sz = L.anchor === "abs" ? 1 : this.size;
      // the anchor in nail units, kept on the plate whatever the shape and length
      const ay = at === null ? 0 : at === "tip" ? Math.max(0.5, s.T / unit - 0.42) : at === "base" ? 0.3 : (s.T / unit) * 0.5, ax = at === "side" ? 0.32 : 0;
      g.children.forEach((h, i) => {
        // each piece lands in turn, with a small settle
        const f = Math.min(1, Math.max(0, amt * (1 + 0.12 * N) - i * 0.12)), sc = f <= 0 ? 0.0001 : 1 + 1.9 * Math.pow(f - 1, 3) + 0.9 * Math.pow(f - 1, 2);
        h.scale.setScalar(Math.max(0.0001, sc) * unit * sz);
        let x: number, y: number;
        if (at === null && L.anchor === "abs") { x = h.userData.x * s.hw; y = h.userData.y * unit; }
        else { y = Math.min(Math.max(0.1 * unit, (ay + h.userData.y * sz) * unit), s.yTip(0) - 0.1 * unit); x = Math.max(-0.86, Math.min(0.86, ax + h.userData.x * sz)) * s.halfWidth(y); }
        const z = s.z(x, y); s.normal(x, y, n);
        h.position.set(x, y, z).addScaledVector(n, 0.002 + (1 - f) * 0.35); if (moved || this.fresh || f < 1 || flying) h.quaternion.copy(q.setFromUnitVectors(zAxis, n));
        if (flying) {
          // drifting in the air in front of and above the finger (never behind it), then gliding down to the exact resting spot
          const st = Math.min(1, Math.max(0, this.flyS * 1.3 - (i / Math.max(1, N)) * 0.3)), e = st * st * (3 - 2 * st), r1 = hash(this.seed, i), r2 = hash(i, this.seed + 3), r3 = hash(this.seed + i, 9);
          const bob = Math.sin(now * 0.9 + i * 1.7 + this.seed) * 0.22, sway = Math.sin(now * 0.45 + i) * 0.5;
          off.set((r1 - 0.5) * 4.2 + sway, 2.2 + r2 * 3.4 + bob, 0).addScaledVector(n, 1.8 + r3 * 2.6).multiplyScalar((1 - e) * (1 - e));
          h.position.add(off);
          eu.set(now * 0.5 + i, now * 0.35 + r2 * 6, r1 * 6); h.quaternion.slerp(qt.setFromEuler(eu), (1 - e) * (1 - e));
          h.scale.setScalar(Math.max(0.0001, this.flyA * (1 + 1.4 * (1 - e)) * unit * sz));
        }
      });
    }
    this.fresh = false;
  }
  dispose() { for (const m of Object.values(this.own)) m.dispose(); }
}

export const NailDecorations = forwardRef<DecorHandle, { seed: number; kind?: "accessory" | "art" }>(function NailDecorations({ seed, kind = "accessory" }, ref) {
  const decor = useMemo(() => new Decor(kind === "art" ? ART_LAYOUT : (ACCESSORY_LAYOUT as Record<string, Layout>), seed), [seed, kind]);
  useImperativeHandle(ref, () => decor, [decor]);
  return <primitive object={decor.root} />;
});
