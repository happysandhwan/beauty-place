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
import { Jewellery } from "./Jewellery";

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

export function HandModel() {
  const { scene } = useGLTF("/models/hand.glb", false, true);
  const [normal, mask, pores] = useTexture(["/textures/skin_normal.webp", "/textures/skin_mask.webp", "/textures/pores_normal.webp"]);
  const skin = useNailStore((s) => s.skin), root = useRef<THREE.Group>(null!);

  const { bones, rest, mat } = useMemo(() => {
    for (const t of [normal, mask, pores]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
    const mat = createSkinMaterial({ normal, mask, pores }), bones: Record<string, THREE.Object3D> = {}, rest: Record<string, THREE.Quaternion> = {};
    scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) { const m = o as THREE.SkinnedMesh; m.name = "Hand"; m.material = mat.material; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
      else if ((o as THREE.Bone).isBone) { bones[o.name] = o; rest[o.name] = o.userData.rest ?? (o.userData.rest = o.quaternion.clone()); }
    });
    return { bones, rest, mat };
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
    const t = clock.elapsedTime, calm = stage.snap ? 0 : 1;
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
      {createPortal(<Jewellery section={rig.ring} stone />, bones[rig.ring.bone])}
    </group>
  );
}
useGLTF.preload("/models/hand.glb", false, true);
