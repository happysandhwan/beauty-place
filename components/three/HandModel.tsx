"use client";
import { Fragment, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createPortal, useFrame } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import rig from "@/data/handRig.json";
import { SKIN_TONES } from "@/data/nailOptions";
import { useNailStore } from "@/store/nailStore";
import { stage } from "@/lib/stage";
import type { NailBed } from "@/lib/nailGeometry";
import { createSkinMaterial } from "./NailMaterials";
import { NailMesh } from "./NailMesh";
import { Ring, type RingKind, type Section } from "./Jewellery";

/** degrees added to the sculpted rest pose: [flex, spread, twist] per joint. Negative flex straightens. */
type Pose = Record<string, [number, number, number]>;
export const POSES: Record<"fan" | "drape" | "close", Pose> = {
  fan: {
    "wrist": [6, 0, 0], "finger1-1": [0, 4, -12], "finger1-2": [-8, 0, -20], "finger1-3": [-6, 0, -16],
    "finger2-1": [-14, -7, 0], "finger2-2": [-10, 0, 0], "finger2-3": [-12, 0, 0], "finger3-1": [-10, 0, 0], "finger3-2": [-14, 0, 0], "finger3-3": [-12, 0, 0],
    "finger4-1": [-8, 2, 0], "finger4-2": [-12, 0, 0], "finger4-3": [-12, 0, 0], "finger5-1": [-14, 6, 0], "finger5-2": [-10, 0, 0], "finger5-3": [-12, 0, 0],
  },
  drape: {
    "wrist": [16, 0, 0], "finger1-1": [4, 8, -14], "finger1-2": [2, 0, -22], "finger1-3": [4, 0, -18],
    "finger2-1": [-20, -9, 0], "finger2-2": [-2, 0, 0], "finger2-3": [-8, 0, 0], "finger3-1": [-2, 2, 0], "finger3-2": [2, 0, 0], "finger3-3": [-6, 0, 0],
    "finger4-1": [2, 4, 0], "finger4-2": [2, 0, 0], "finger4-3": [-6, 0, 0], "finger5-1": [-16, 10, 0], "finger5-2": [-4, 0, 0], "finger5-3": [-8, 0, 0],
  },
  close: {
    "wrist": [4, 0, 0], "finger1-1": [2, 8, -14], "finger1-2": [0, 4, -22], "finger1-3": [-4, 0, -18],
    "finger2-1": [-12, -13, 0], "finger2-2": [-12, 0, 0], "finger2-3": [-10, 0, 0], "finger3-1": [-10, -3, 0], "finger3-2": [-12, 0, 0], "finger3-3": [-10, 0, 0],
    "finger4-1": [-10, 5, 0], "finger4-2": [-10, 0, 0], "finger4-3": [-10, 0, 0], "finger5-1": [-10, 14, 0], "finger5-2": [-8, 0, 0], "finger5-3": [-10, 0, 0],
  },
};
const D = Math.PI / 180, e = new THREE.Euler(), q = new THREE.Quaternion();

/**
 * Softer, fuller proportions: skin is eased outwards along its normals, weighted by how much each vertex follows a bone.
 * The first two finger segments and the back of the hand fill out; the nail segment is left exactly as sculpted, so
 * every nail bed, shape and length still fits. Amounts are in bone units (a finger is about 1.5 across).
 */
const FULLER: [RegExp, number][] = [[/^finger\d-[12]$/, 0.11], [/^metacarpal/, 0.07], [/^wrist$/, 0.03]];
function reshape(mesh: THREE.SkinnedMesh) {
  const g = mesh.geometry; if (g.userData.fuller) return; g.userData.fuller = true;
  const pos = g.attributes.position, nor = g.attributes.normal, ji = g.attributes.skinIndex, jw = g.attributes.skinWeight, bones = mesh.skeleton.bones;
  const gain = bones.map((b) => FULLER.find(([re]) => re.test(b.name))?.[1] ?? 0);
  const perMesh = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[0], mesh.bindMatrix).getMaxScaleOnAxis(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = jw.getX(i) * gain[ji.getX(i)] + jw.getY(i) * gain[ji.getY(i)] + jw.getZ(i) * gain[ji.getZ(i)] + jw.getW(i) * gain[ji.getW(i)];
    if (k < 1e-4) continue;
    n.fromBufferAttribute(nor, i).normalize().multiplyScalar(k / perMesh);
    pos.setXYZ(i, pos.getX(i) + n.x, pos.getY(i) + n.y, pos.getZ(i) + n.z);
  }
  pos.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
}

/** the finger's cross-section `frac` of the way along a bone, measured from the (reshaped) skin in that bone's space */
function measure(mesh: THREE.SkinnedMesh, bone: string, child: string, frac: number, bins = 48): Section {
  const sk = mesh.skeleton, bi = sk.bones.findIndex((b) => b.name === bone), M = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[bi], mesh.bindMatrix);
  const y0 = sk.bones.find((b) => b.name === child)!.position.length() * frac, g = mesh.geometry, pos = g.attributes.position, ji = g.attributes.skinIndex, jw = g.attributes.skinWeight;
  const v = new THREE.Vector3(), pts: [number, number][] = [];
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (const c of [0, 1, 2, 3] as const) if (ji.getComponent(i, c) === bi) w += jw.getComponent(i, c);
    if (w < 0.4) continue;
    v.fromBufferAttribute(pos, i).applyMatrix4(M); if (Math.abs(v.y - y0) < 0.14) pts.push([v.x, v.z]);
  }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = new Array<number>(bins).fill(0);
  for (const [x, z] of pts) { const a = (Math.atan2(x - cx, z - cz) + Math.PI * 2) % (Math.PI * 2), k = Math.floor((a / (Math.PI * 2)) * bins) % bins; r[k] = Math.max(r[k], Math.hypot(x - cx, z - cz)); }
  for (let pass = 0; pass < bins && r.some((x) => !x); pass++) r.forEach((x, k) => { if (!x) { const a = r[(k + bins - 1) % bins], b = r[(k + 1) % bins]; r[k] = a && b ? (a + b) / 2 : a || b; } });
  return { center: [cx, y0, cz], r };
}

/** the rings from the reference hand: a pavé turtle on the index, a tiger's eye on the middle finger and a wide silver band on the little finger */
const RINGS: { bone: string; child: string; frac: number; kind: RingKind }[] = [
  { bone: "finger2-1", child: "finger2-2", frac: 0.4, kind: "turtle" },
  { bone: "finger3-1", child: "finger3-2", frac: 0.4, kind: "tigerEye" },
  { bone: "finger5-1", child: "finger5-2", frac: 0.45, kind: "silverBand" },
];

export function HandModel() {
  const { scene } = useGLTF("/models/hand.glb", false, true);
  const [normal, mask, pores] = useTexture(["/textures/skin_normal.webp", "/textures/skin_mask.webp", "/textures/pores_normal.webp"]);
  const skin = useNailStore((s) => s.skin), root = useRef<THREE.Group>(null!);

  const { bones, rest, mat, rings } = useMemo(() => {
    for (const t of [normal, mask, pores]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
    const mat = createSkinMaterial({ normal, mask, pores }), bones: Record<string, THREE.Object3D> = {}, rest: Record<string, THREE.Quaternion> = {};
    let hand: THREE.SkinnedMesh | null = null;
    scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) { const m = o as THREE.SkinnedMesh; m.name = "Hand"; m.material = mat.material; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; hand = m; }
      else if ((o as THREE.Bone).isBone) { bones[o.name] = o; rest[o.name] = o.userData.rest ?? (o.userData.rest = o.quaternion.clone()); }
    });
    const h = hand as THREE.SkinnedMesh | null; if (h) reshape(h);
    const rings = h ? RINGS.map((r) => ({ ...r, section: measure(h, r.bone, r.child, r.frac) })) : [];
    return { bones, rest, mat, rings };
  }, [scene, normal, mask, pores]);

  const tone = SKIN_TONES.find((t) => t.id === skin)!;
  const target = useMemo(() => ({ base: new THREE.Color(tone.base), flush: new THREE.Color(tone.flush) }), [tone]);
  useLayoutEffect(() => { mat.U.uBase.value.copy(target.base); mat.U.uFlush.value.copy(target.flush); }, [mat]); // eslint-disable-line
  const cur = useRef({ fan: 1, drape: 0, close: 0, rx: 0, ry: 0, rz: 0 });

  useFrame(({ clock }, dt) => {
    const c = cur.current, k = stage.snap ? 1 : 1 - Math.exp(-7 * Math.min(dt, 0.05));
    for (const p of ["fan", "drape", "close"] as const) c[p] += (stage.pose[p] - c[p]) * k;
    for (const a of ["rx", "ry", "rz"] as const) c[a] += (stage.hand[a] - c[a]) * k;
    root.current.rotation.set(c.rx * D, c.ry * D, c.rz * D);
    // a breath of life, well under a degree
    const t = clock.elapsedTime, calm = stage.snap || stage.calm ? 0 : 1;
    let n = 0;
    for (const b in rest) {
      let f = 0, s = 0, w = 0;
      for (const p of ["fan", "drape", "close"] as const) { const v = POSES[p][b]; if (v) { f += v[0] * c[p]; s += v[1] * c[p]; w += v[2] * c[p]; } }
      if (b.startsWith("finger")) f += calm * 0.55 * Math.sin(t * 0.7 + n++ * 0.6);
      e.set(-f * D, w * D, -s * D); bones[b].quaternion.copy(rest[b]).multiply(q.setFromEuler(e));
    }
    mat.U.uBase.value.lerp(target.base, k); mat.U.uFlush.value.lerp(target.flush, k);
  });

  return (
    <group ref={root}>
      <primitive object={scene} />
      {(rig.nails as NailBed[]).map((bed, i) => <Fragment key={bed.name}>{createPortal(<NailMesh bed={bed} index={i} />, bones[bed.bone])}</Fragment>)}
      {rings.map((r) => <Fragment key={r.kind}>{createPortal(<Ring section={r.section} kind={r.kind} />, bones[r.bone])}</Fragment>)}
    </group>
  );
}
useGLTF.preload("/models/hand.glb", false, true);
