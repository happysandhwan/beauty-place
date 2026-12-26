"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { FINGERS, LENGTH_CM, SHAPES, SKIN_TONES, type Accessory } from "@/data/nailOptions";
import { NailShape, createNailGeometry, updateNailGeometry, type NailBed } from "@/lib/nailGeometry";
import { bridge, stage } from "@/lib/stage";
import { STORY_SHAPES, homeDesign, storyNail } from "@/lib/storyNails";
import { useNailStore } from "@/store/nailStore";
import { useStoryStore } from "@/store/storyStore";
import { coatKey, coatOf, createNailMaterial, type Coat } from "./NailMaterials";
import { NailDecorations, type DecorHandle } from "./NailDecorations";
import { artOf } from "@/lib/nailArt/catalog";

/** a sculpted gel tip: milky and translucent, lit a little from within so it reads against the dark set, with a glossy coat */
function clearTip() {
  const U = { uOp: { value: 0 } }, m = new THREE.MeshPhysicalMaterial({ color: "#fff4f0", emissive: "#f3d8d0", emissiveIntensity: 0.38, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, depthWrite: false, envMapIntensity: 1.8 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uOp;").replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a*=uOp*.55;"); };
  m.customProgramCacheKey = () => "bp-tip-4"; m.userData.U = U; return m;
}
/** One independently customisable nail, parented to its fingertip bone. */
export function NailMesh({ bed, index }: { bed: NailBed; index: number }) {
  const finger = FINGERS[index];
  const { shape, geo, mat, matrix, tip } = useMemo(() => ({ shape: new NailShape(bed), geo: createNailGeometry(), mat: createNailMaterial(index * 1.7 + 1, index), matrix: new THREE.Matrix4().fromArray(bed.matrix),
    // the homepage's extension tip: a clear sculpted nail that floats in and bonds to the natural one
    tip: { shape: new NailShape(bed), geo: createNailGeometry(), mat: clearTip(), key: "" } }), [bed, index]);
  const ghost = useRef<THREE.Mesh>(null!), mesh = useRef<THREE.Mesh>(null!), decor = useRef<DecorHandle>(null!), artDecor = useRef<DecorHandle>(null!), group = useRef<THREE.Group>(null!);
  const st = useRef({ kA: "", kB: "", dirty: true, reveal: 1, target: null as Coat | null, acc: "none" as Accessory, accT: 1, prev: "none" as Accessory, art: "", artT: 1, artPrev: "", refit: false });
  const bedCol = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); tip.geo.dispose(); tip.mat.dispose(); }, [geo, mat, tip]);

  useFrame((_, dt) => {
    const s = st.current, d = Math.min(dt, 0.05), snap = stage.snap, k = snap ? 1 : 1 - Math.exp(-9 * d);
    let tShape = shape.shape, tFree = shape.free, moved = s.dirty;
    const p = useStoryStore.getState(), story = stage.mode === "story", live = !story || stage.story.mine > 0.5;
    const design = live && story ? homeDesign(p.colour, p.pickShape)[finger] : useNailStore.getState().design[finger];
    let g = 0;
    if (!live) {
      const f = storyNail(index, p.colour, p.pickShape), a = coatKey(f.a), b = coatKey(f.b);
      if (s.kA !== a) { mat.setCoat(0, f.a, shape); s.kA = a; } if (s.kB !== b) { mat.setCoat(1, f.b, shape); s.kB = b; }
      mat.U.uReveal.value = f.reveal; s.reveal = 1; s.target = null;
      decor.current.set(f.acc, f.acc, 1); decor.current.fly(f.appear, f.settle); s.acc = f.acc; s.accT = 1; s.prev = f.acc;
      artDecor.current.set(f.decor, f.decor, 1); artDecor.current.fly(1, 1); s.art = f.decor; s.artT = 1; s.artPrev = f.decor;
      const y = stage.story, pick = SHAPES.indexOf(p.pickShape), k0 = Math.min(STORY_SHAPES.length - 1, Math.floor(y.shape)), k1 = Math.min(STORY_SHAPES.length - 1, k0 + 1);
      // the shape steps through the story's five shapes (each a neighbour of the last), then settles on the visitor's choice
      const sh = SHAPES.indexOf(STORY_SHAPES[k0]) + (SHAPES.indexOf(STORY_SHAPES[k1]) - SHAPES.indexOf(STORY_SHAPES[k0])) * (y.shape - k0);
      tShape = sh + (pick - sh) * y.shapePick; tFree = f.free * (index === 4 ? 0.8 : 1); g = f.ghost;
    } else {
      decor.current.fly(1, 1); artDecor.current.fly(1, 1);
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
    // extension tip: fades in floating above and in front of the finger, glides down, bonds, and is gone once the nail has grown into it
    const gm = ghost.current, show = g > 0.001 && g < 0.999 && story && !live; gm.visible = show;
    if (show) {
      const key = `${tShape.toFixed(3)}`; if (tip.key !== key) { tip.shape.set(tShape, LENGTH_CM.long * (index === 4 ? 0.8 : 1)); updateNailGeometry(tip.geo, tip.shape); tip.key = key; }
      const e = 1 - Math.pow(1 - Math.min(1, g / 0.86), 3), away = 1 - e;
      gm.position.set(0, away * 2.2, 0.012 + away * 1.7); gm.rotation.set(-away * 0.7, away * 0.25 * (index % 2 ? 1 : -1), away * 0.4);
      tip.mat.userData.U.uOp.value = Math.min(1, g / 0.1) * (1 - Math.max(0, (g - 0.9) / 0.1));
    }
    const tone = SKIN_TONES.find((t) => t.id === useNailStore.getState().skin)!; mat.U.uBedCol.value.lerp(bedCol.set(tone.bed), k);
    if (index === 2) { (bridge.tip ??= new THREE.Vector3()).set(shape.hw * 1.0, shape.T, 0).applyMatrix4(group.current.matrixWorld); (bridge.cuticle ??= new THREE.Vector3()).set(shape.hw * 1.0, bed.tip, 0).applyMatrix4(group.current.matrixWorld); }
  });
  return (
    <group ref={group} name={`${finger}_anchor`} matrixAutoUpdate={false} matrix={matrix}>
      <mesh ref={ghost} geometry={tip.geo} material={tip.mat} visible={false} renderOrder={4} />
      <mesh ref={mesh} name={bed.name} geometry={geo} material={mat.material} castShadow receiveShadow userData={{ finger, shape }} />
      <NailDecorations ref={decor} seed={index} /><NailDecorations ref={artDecor} seed={index} kind="art" />
    </group>
  );
}
