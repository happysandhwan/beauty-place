"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { nail } from "@/data/nailOptions";
import { createNailGeometry, updateNailGeometry } from "@/lib/nailGeometry";
import { artOf } from "@/lib/nailArt/catalog";
import { artPatch } from "@/lib/nailArt/apply";
import { THUMB_H, THUMB_W, finishThumb, nextThumbJob, setThumbRenderer, thumbShape } from "@/lib/nailArt/thumbs";
import { coatOf, createNailMaterial } from "./NailMaterials";
import { ART_LAYOUT, Decor } from "./NailDecorations";

/**
 * Renders library thumbnails with the site's one WebGL renderer: a small scene holding a single reference nail
 * with the same material, painted textures and 3D pieces as the hand, lit by the same environment.
 * A few per frame, into a corner of the canvas that the next frame paints over, copied out at once.
 */
export function ArtThumbs() {
  const { gl, scene } = useThree();
  const r = useMemo(() => {
    const sc = new THREE.Scene(), shape = thumbShape(), geo = createNailGeometry(); updateNailGeometry(geo, shape); geo.computeBoundingBox();
    const mat = createNailMaterial(3.4, 2); Object.assign(mat.U.uLen, { value: shape.T }); mat.U.uBed.value = shape.bed.bed; mat.U.uHw.value = shape.hw; mat.U.uBedCol.value.set("#EABDB0"); mat.U.uReveal.value = 0;
    const g = new THREE.Group(), mesh = new THREE.Mesh(geo, mat.material), decor = new Decor(ART_LAYOUT, 2); g.add(mesh, decor.root); g.rotation.x = -0.25; sc.add(g);
    const key = new THREE.DirectionalLight("#fff4ee", 2.4); key.position.set(2.5, 4, 6); const fill = new THREE.DirectionalLight("#ffe6ec", 0.55); fill.position.set(-4, -1, 3); sc.add(key, fill);
    // frame the tilted nail with a little air around it
    g.updateMatrixWorld(true); const box = new THREE.Box3().copy(geo.boundingBox!).applyMatrix4(g.matrixWorld), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const cam = new THREE.PerspectiveCamera(14, THUMB_W / THUMB_H, 0.1, 200), t = Math.tan((cam.fov * Math.PI) / 360), dist = Math.max(sz.y / 2 / t, sz.x / 2 / (t * cam.aspect)) * 1.12;
    cam.position.set(c.x, c.y, c.z + dist + sz.z); cam.lookAt(c); cam.updateMatrixWorld();
    return { sc, shape, geo, mat, decor, cam };
  }, []);
  useEffect(() => { setThumbRenderer(true); return () => { setThumbRenderer(false); r.geo.dispose(); r.mat.dispose(); r.decor.dispose(); }; }, [r]);

  const size = useMemo(() => new THREE.Vector2(), []), clear = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    if (!scene.environment) return; const t0 = performance.now(); let id: string | null;
    while (performance.now() - t0 < 12 && (id = nextThumbJob())) {
      const d = artOf(id), n = nail({ shape: "almond", length: "medium", ...artPatch(d) });
      r.mat.setCoat(0, coatOf(n), r.shape); r.mat.U.uReveal.value = 0;
      r.decor.set(d?.decor ?? "", d?.decor ?? "", 1); r.decor.style(n.artColor, n.decoSize, d?.controls.includes("place") ? n.artPlace : null); r.decor.place(r.shape, true);
      r.sc.environment = scene.environment;
      const dpr = gl.getPixelRatio(), prevAlpha = gl.getClearAlpha(); gl.getClearColor(clear); gl.getSize(size);
      gl.setRenderTarget(null); gl.setViewport(0, 0, THUMB_W / dpr, THUMB_H / dpr); gl.setScissor(0, 0, THUMB_W / dpr, THUMB_H / dpr); gl.setScissorTest(true); gl.setClearColor(0x000000, 0);
      gl.render(r.sc, r.cam);
      const out = document.createElement("canvas"); out.width = THUMB_W; out.height = THUMB_H; out.getContext("2d")!.drawImage(gl.domElement, 0, gl.domElement.height - THUMB_H, THUMB_W, THUMB_H, 0, 0, THUMB_W, THUMB_H);
      gl.setScissorTest(false); gl.setViewport(0, 0, size.x, size.y); gl.setClearColor(clear, prevAlpha);
      finishThumb(id, out);
    }
  });
  return null;
}
