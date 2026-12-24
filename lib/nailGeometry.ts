/**
 * Parametric nail. One smooth function describes the plate for any shape and length,
 * so shapes interpolate continuously, extensions grow out of the measured nail bed,
 * and decorations can ask for the exact surface height beneath them.
 * Nail space: origin at the cuticle, +y to the tip, +z out of the plate, centimetres.
 */
import * as THREE from "three";
import { SHAPES } from "@/data/nailOptions";

export interface NailBed { name: string; bone: string; width: number; bed: number; tip: number; radius: number; lift: number; matrix: number[] }

/** tw: tip width / plate width, p: taper curve, a: tip arc depth, k: 1/superellipse exponent (small = square corners) */
const PROFILE: Record<(typeof SHAPES)[number], [number, number, number, number]> = {
  round: [0.93, 2.2, 0.85, 0.5], square: [0.97, 1.5, 0.22, 0.09], oval: [0.8, 2.1, 1.25, 0.5], almond: [0.56, 1.75, 1.5, 0.52],
  coffin: [0.5, 1.25, 0.2, 0.1], stiletto: [0.2, 1.3, 2.1, 0.58], squoval: [0.95, 1.8, 0.42, 0.24],
};
const TABLE = SHAPES.map((s) => PROFILE[s]);
const NU = 29, NV = 45, RIM = 5;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class NailShape {
  /** shape is a float index into SHAPES; free is the free edge in cm */
  shape = 6; free = 0.7;
  private q = [0, 0, 0, 0]; T = 1; hw = 0.4; y0 = 0; tw = 1;
  constructor(public bed: NailBed) { this.set(6, 0.7); }
  set(shape: number, free: number) {
    this.shape = shape; this.free = free;
    const i = Math.min(Math.floor(shape), TABLE.length - 1), j = Math.min(i + 1, TABLE.length - 1), f = shape - i;
    for (let k = 0; k < 4; k++) this.q[k] = TABLE[i][k] * (1 - f) + TABLE[j][k] * f;
    this.hw = this.bed.width / 2; this.T = this.bed.tip + free * (0.62 + 0.4 * this.bed.width);
    this.y0 = this.bed.bed * 0.72;
    // a very short nail cannot physically reach a fine point, so the taper scales with length
    this.tw = 1 - (1 - this.q[0]) * (0.35 + 0.65 * smooth(0, 0.8, free));
  }
  halfWidth(y: number) {
    const t = Math.max(0, (y - this.y0) / (this.T - this.y0));
    return this.hw * (1 - (1 - this.tw) * Math.pow(Math.min(t, 1), this.q[1]));
  }
  yTip(u: number) { const n = 1 / this.q[3], a = Math.abs(u); return this.T - this.q[2] * this.hw * this.tw * (0.55 + 0.45 * smooth(0, 0.5, this.free)) * (1 - Math.pow(Math.max(0, 1 - Math.pow(a, n)), 1 / n)); }
  yCuticle(u: number) { return this.hw * 0.78 * (1 - Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3)), 1 / 2.3)); }
  z(x: number, y: number) {
    const b = this.bed, t = Math.max(0, (y - b.bed * 0.6) / 2.2);
    const R = b.radius * (0.62 - 0.14 * Math.min(1, t)), xx = Math.min(Math.abs(x), R * 0.98);
    const ext = smooth(0.05, 0.9, this.free), s = Math.max(0, y - b.bed * 0.55);
    return (b.lift + 0.034) * smooth(-0.02, 0.3, y) - 0.012 + ext * 0.045 * Math.sin(Math.PI * Math.min(1, y / (b.bed * 1.5))) - 0.055 * s * s * (0.35 + 0.65 * ext) + Math.sqrt(R * R - xx * xx) - R;
  }
  normal(x: number, y: number, out: THREE.Vector3) { const e = 0.004; return out.set((this.z(x - e, y) - this.z(x + e, y)) / (2 * e), (this.z(x, y - e) - this.z(x, y + e)) / (2 * e), 1).normalize(); }
}

export function createNailGeometry() {
  const per = 2 * (NU - 1) + 2 * (NV - 1), total = NU * NV * 2 + per * RIM, g = new THREE.BufferGeometry(), idx: number[] = [];
  for (let s = 0; s < 2; s++) for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) {
    const a = s * NU * NV + j * NU + i, b = a + 1, c = a + NU, d = c + 1; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  }
  const r0 = NU * NV * 2;
  for (let k = 0; k < RIM - 1; k++) for (let i = 0; i < per; i++) { const a = r0 + k * per + i, b = r0 + k * per + ((i + 1) % per), c = a + per, d = b + per; idx.push(a, c, b, b, c, d); }
  g.setIndex(idx);
  for (const [n, c] of [["position", 3], ["normal", 3], ["aNail", 4]] as const) { const at = new THREE.BufferAttribute(new Float32Array(total * c), c); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at); }
  return g;
}
/** perimeter of the grid, counter-clockwise */
const LOOP: number[] = [];
for (let i = 0; i < NU - 1; i++) LOOP.push(i);
for (let j = 0; j < NV - 1; j++) LOOP.push(j * NU + NU - 1);
for (let i = NU - 1; i > 0; i--) LOOP.push((NV - 1) * NU + i);
for (let j = NV - 1; j > 0; j--) LOOP.push(j * NU);

const n = new THREE.Vector3(), o = new THREE.Vector3();
export function updateNailGeometry(g: THREE.BufferGeometry, s: NailShape) {
  const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, A = g.attributes.aNail.array as Float32Array, G = NU * NV;
  for (let i = 0; i < NU; i++) {
    const u = Math.sin(((i / (NU - 1)) * 2 - 1) * Math.PI * 0.5), lo = s.yCuticle(u), hi = s.yTip(u);
    for (let j = 0; j < NV; j++) {
      const k = j * NU + i, y = lo + (hi - lo) * (j / (NV - 1)), x = u * s.halfWidth(y), z = s.z(x, y), th = 0.03 + 0.022 * smooth(s.bed.bed, s.T, y);
      s.normal(x, y, n); P.set([x, y, z], k * 3); N.set([n.x, n.y, n.z], k * 3); A.set([x, y, hi - y, 0], k * 4);
      const b = G + k; P.set([x - n.x * th, y - n.y * th, z - n.z * th], b * 3); N.set([-n.x, -n.y, -n.z], b * 3); A.set([x, y, hi - y, 1], b * 4);
    }
  }
  const L = LOOP.length;
  for (let q = 0; q < L; q++) {
    const k = LOOP[q], a = LOOP[(q + L - 1) % L], b = LOOP[(q + 1) % L];
    n.set(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]);
    o.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]).cross(n).normalize();
    for (let r = 0; r < RIM; r++) {
      const f = (r / (RIM - 1)) * Math.PI, c = Math.cos(f), sn = Math.sin(f), v = G * 2 + r * L + q;
      for (let d = 0; d < 3; d++) {
        const top = P[k * 3 + d], bot = P[(G + k) * 3 + d], h = Math.hypot(P[k * 3] - P[(G + k) * 3], P[k * 3 + 1] - P[(G + k) * 3 + 1], P[k * 3 + 2] - P[(G + k) * 3 + 2]) / 2;
        P[v * 3 + d] = (top + bot) / 2 + n.getComponent(d) * c * h + o.getComponent(d) * sn * h; N[v * 3 + d] = n.getComponent(d) * c + o.getComponent(d) * sn;
      }
      A.set([A[k * 4], A[k * 4 + 1], A[k * 4 + 2], r / (RIM - 1) > 0.6 ? 1 : 0], v * 4);
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.aNail.needsUpdate = true;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, s.T / 2, 0), s.T);
}
