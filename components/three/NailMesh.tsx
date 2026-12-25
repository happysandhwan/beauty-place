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
import { artOf } from "@/lib/nailArt/catalog";

/** One independently customisable nail, parented to its fingertip bone. */
export function NailMesh({ bed, index }: { bed: NailBed; index: number }) {
  const finger = FINGERS[index];
  const { shape, geo, mat, matrix } = useMemo(() => ({ shape: new NailShape(bed), geo: createNailGeometry(), mat: createNailMaterial(index * 1.7 + 1, index), matrix: new THREE.Matrix4().fromArray(bed.matrix) }), [bed, index]);
  const mesh = useRef<THREE.Mesh>(null!), decor = useRef<DecorHandle>(null!), artDecor = useRef<DecorHandle>(null!), group = useRef<THREE.Group>(null!);
  const st = useRef({ kA: "", kB: "", dirty: true, reveal: 1, target: null as Coat | null, acc: "none" as Accessory, accT: 1, prev: "none" as Accessory, art: "", artT: 1, artPrev: "", refit: false });
  const bedCol = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  useFrame((_, dt) => {
    const s = st.current, d = Math.min(dt, 0.05), snap = stage.snap, k = snap ? 1 : 1 - Math.exp(-9 * d);
    let tShape = shape.shape, tFree = shape.free, moved = s.dirty;
    const design = useNailStore.getState().design[finger];
    if (stage.mode === "story") {
      const f = storyNail(index, useStoryStore.getState().colour), a = coatKey(f.a), b = coatKey(f.b);
      if (s.kA !== a) { mat.setCoat(0, f.a, shape); s.kA = a; } if (s.kB !== b) { mat.setCoat(1, f.b, shape); s.kB = b; }
      mat.U.uReveal.value = f.reveal; s.reveal = 1; s.target = null;
      decor.current.set(f.accA, f.accB, f.accT); s.acc = f.accB; s.accT = 1; artDecor.current.set("", "", 1); s.art = ""; s.artT = 1;
      const y = stage.story, p = useStoryStore.getState();
      tShape = y.shape + (SHAPES.indexOf(p.pickShape) - y.shape) * y.shapePick; tFree = (y.free + (LENGTH_CM[p.pickLength] - y.free) * y.lengthPick) * (index === 4 ? 0.8 : 1);
    } else {
      const c = coatOf(design), key = coatKey(c);
      if (s.kB !== key) {
        // whatever is on the nail now becomes the undercoat, and the new coat is brushed over it
        if (s.target) mat.setCoat(0, s.target, shape); else mat.copyCoat();
        mat.setCoat(1, c, shape); s.kA = s.kB; s.kB = key; s.target = c; s.reveal = snap ? 1 : 0;
      }
      s.reveal = Math.min(1, s.reveal + d / 0.5); mat.U.uReveal.value = snap ? 1 : 1 - Math.pow(1 - s.reveal, 2);
      if (design.accessory !== s.acc) { s.prev = s.acc; s.acc = design.accessory; s.accT = 0; }
      s.accT = snap ? 1 : Math.min(1, s.accT + d / 0.7); decor.current.set(s.prev, s.acc, s.accT);
      // 3D pieces that belong to the art design itself
      const art = artOf(design.art), piece = art?.decor ?? "";
      if (piece !== s.art) { s.artPrev = s.art; s.art = piece; s.artT = 0; }
      s.artT = snap ? 1 : Math.min(1, s.artT + d / 0.7); artDecor.current.set(s.artPrev, s.art, s.artT);
      artDecor.current.style(design.artColor, design.decoSize ?? 1, art?.controls.includes("place") ? design.artPlace : null);
      tShape = SHAPES.indexOf(design.shape); tFree = LENGTH_CM[design.length] * (index === 4 ? 0.8 : 1);
    }
    const nS = Math.abs(tShape - shape.shape) < 0.002 ? tShape : shape.shape + (tShape - shape.shape) * k, nF = Math.abs(tFree - shape.free) < 0.001 ? tFree : shape.free + (tFree - shape.free) * k;
    if (nS !== shape.shape || nF !== shape.free) { shape.set(nS, nF); moved = true; }
    if (moved) { updateNailGeometry(geo, shape); s.dirty = false; mat.U.uLen.value = shape.T; mat.U.uBed.value = bed.bed; mat.U.uHw.value = shape.hw; s.refit = true; }
    // painted art is redrawn for the new outline once the shape or length has settled
    else if (s.refit) { s.refit = false; mat.refit(shape); }
    decor.current.place(shape, moved); artDecor.current.place(shape, moved);
    const tone = SKIN_TONES.find((t) => t.id === useNailStore.getState().skin)!; mat.U.uBedCol.value.lerp(bedCol.set(tone.bed), k);
    if (index === 2) { (bridge.tip ??= new THREE.Vector3()).set(shape.hw * 1.0, shape.T, 0).applyMatrix4(group.current.matrixWorld); (bridge.cuticle ??= new THREE.Vector3()).set(shape.hw * 1.0, bed.tip, 0).applyMatrix4(group.current.matrixWorld); }
  });
  return (
    <group ref={group} name={`${finger}_anchor`} matrixAutoUpdate={false} matrix={matrix}>
      <mesh ref={mesh} name={bed.name} geometry={geo} material={mat.material} castShadow receiveShadow userData={{ finger, shape }} />
      <NailDecorations ref={decor} seed={index} /><NailDecorations ref={artDecor} seed={index} kind="art" />
    </group>
  );
}
