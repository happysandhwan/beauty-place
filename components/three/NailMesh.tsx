"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { FINGERS, LENGTH_CM, SHAPES, SKIN_TONES, type Accessory } from "@/data/nailOptions";
import { NailShape, createNailGeometry, updateNailGeometry, type NailBed } from "@/lib/nailGeometry";
import { bridge, stage } from "@/lib/stage";
import { storyNail } from "@/lib/storyNails";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";
import { coatKey, coatOf, createNailMaterial, type Coat } from "./NailMaterials";
import { NailDecorations, type DecorHandle } from "./NailDecorations";

/** One independently customisable nail, parented to its fingertip bone. */
export function NailMesh({ bed, index }: { bed: NailBed; index: number }) {
  const finger = FINGERS[index];
  const { shape, geo, mat, matrix } = useMemo(() => ({ shape: new NailShape(bed), geo: createNailGeometry(), mat: createNailMaterial(index * 1.7 + 1), matrix: new THREE.Matrix4().fromArray(bed.matrix) }), [bed, index]);
  const mesh = useRef<THREE.Mesh>(null!), decor = useRef<DecorHandle>(null!), group = useRef<THREE.Group>(null!);
  const st = useRef({ kA: "", kB: "", dirty: true, reveal: 1, target: null as Coat | null, acc: "none" as Accessory, accT: 1, prev: "none" as Accessory });
  const bedCol = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => { geo.dispose(); mat.material.dispose(); }, [geo, mat]);

  useFrame((_, dt) => {
    const s = st.current, d = Math.min(dt, 0.05), snap = stage.snap, k = snap ? 1 : 1 - Math.exp(-9 * d);
    let tShape = shape.shape, tFree = shape.free, moved = s.dirty;
    const design = useNailStore.getState().design[finger];
    if (stage.mode === "story") {
      const f = storyNail(index, useStoryStore.getState().colour), a = coatKey(f.a), b = coatKey(f.b);
      if (s.kA !== a) { mat.setCoat(0, f.a); s.kA = a; } if (s.kB !== b) { mat.setCoat(1, f.b); s.kB = b; }
      mat.U.uReveal.value = f.reveal; s.reveal = 1; s.target = null;
      decor.current.set(f.accA, f.accB, f.accT); s.acc = f.accB; s.accT = 1;
      const y = stage.story, p = useStoryStore.getState();
      tShape = y.shape + (SHAPES.indexOf(p.pickShape) - y.shape) * y.shapePick; tFree = (y.free + (LENGTH_CM[p.pickLength] - y.free) * y.lengthPick) * (index === 4 ? 0.8 : 1);
    } else {
      const c = coatOf(design), key = coatKey(c);
      if (s.kB !== key) {
        // whatever is on the nail now becomes the undercoat, and the new coat is brushed over it
        if (s.target) mat.setCoat(0, s.target); else { const u = mat.U; for (const v of [u.uFin, u.uArt, u.uFoil]) v.value[0] = v.value[1]; u.uCol.value[0].copy(u.uCol.value[1]); u.uArtCol.value[0].copy(u.uArtCol.value[1]); }
        mat.setCoat(1, c); s.kA = s.kB; s.kB = key; s.target = c; s.reveal = snap ? 1 : 0;
      }
      s.reveal = Math.min(1, s.reveal + d / 0.5); mat.U.uReveal.value = snap ? 1 : 1 - Math.pow(1 - s.reveal, 2);
      if (design.accessory !== s.acc) { s.prev = s.acc; s.acc = design.accessory; s.accT = 0; }
      s.accT = snap ? 1 : Math.min(1, s.accT + d / 0.7); decor.current.set(s.prev, s.acc, s.accT);
      tShape = SHAPES.indexOf(design.shape); tFree = LENGTH_CM[design.length] * (index === 4 ? 0.8 : 1);
    }
    const nS = Math.abs(tShape - shape.shape) < 0.002 ? tShape : shape.shape + (tShape - shape.shape) * k, nF = Math.abs(tFree - shape.free) < 0.001 ? tFree : shape.free + (tFree - shape.free) * k;
    if (nS !== shape.shape || nF !== shape.free) { shape.set(nS, nF); moved = true; }
    if (moved) { updateNailGeometry(geo, shape); s.dirty = false; mat.U.uLen.value = shape.T; mat.U.uBed.value = bed.bed; mat.U.uHw.value = shape.hw; }
    decor.current.place(shape, moved);
    const tone = SKIN_TONES.find((t) => t.id === useNailStore.getState().skin)!; mat.U.uBedCol.value.lerp(bedCol.set(tone.bed), k);
    if (index === 2) { (bridge.tip ??= new THREE.Vector3()).set(shape.hw * 1.0, shape.T, 0).applyMatrix4(group.current.matrixWorld); (bridge.cuticle ??= new THREE.Vector3()).set(shape.hw * 1.0, bed.tip, 0).applyMatrix4(group.current.matrixWorld); }
  });
  return (
    <group ref={group} name={`${finger}_anchor`} matrixAutoUpdate={false} matrix={matrix}>
      <mesh ref={mesh} name={bed.name} geometry={geo} material={mat.material} castShadow receiveShadow userData={{ finger, shape }} />
      <NailDecorations ref={decor} seed={index} />
    </group>
  );
}
