"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, addAfterEffect, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { usePathname } from "next/navigation";
import { bridge, stage } from "@/lib/stage";
import { useStoryStore } from "@/store/storyStore";
import { useNailStore } from "@/store/nailStore";
import { COLLECTIONS } from "@/data/collections";
import { ART_DESIGNS } from "@/lib/nailArt/catalog";
import { estimate } from "@/lib/estimate";
import { artPatch } from "@/lib/nailArt/apply";
import { useMedia } from "@/lib/hooks";
import { HandModel } from "./HandModel";
import { StudioLighting } from "./StudioLighting";
import { CameraController } from "./CameraController";
import { PolishBottle } from "./PolishBottle";
import { ArtThumbs } from "./ArtThumbs";
import { Silk } from "./Silk";

function Backdrop() {
  const m = useRef<THREE.ShadowMaterial>(null!);
  useFrame(() => { m.current.opacity = stage.light.shadow; m.current.visible = !(stage.mode === "story" && stage.story.silk > 0.01); });
  return <mesh position={[0, 0, -15]} receiveShadow renderOrder={-1}><planeGeometry args={[160, 160]} /><shadowMaterial ref={m} color="#3a0817" transparent depthWrite={false} /></mesh>;
}
function Bridge() {
  const { gl, scene, camera, invalidate } = useThree();
  // cleared after the frame, once every component (portals included) has seen the request
  useEffect(() => addAfterEffect(() => { stage.snap = false; }), []);
  useEffect(() => {
    const ray = new THREE.Raycaster(), v = new THREE.Vector2(); bridge.invalidate = invalidate; bridge.camera = camera;
    bridge.pick = (x, y) => { ray.setFromCamera(v.set(x, y), camera); const hit = ray.intersectObjects(["thumb", "index", "middle", "ring", "pinky"].map((f) => scene.getObjectByName(`${f}_anchor`)!).filter(Boolean), true)[0]; let o: THREE.Object3D | null = hit?.object ?? null; while (o && !o.name.endsWith("_anchor")) o = o.parent; return o ? o.name.replace("_anchor", "") : null; };
    // `frame` shoots from a fixed angle (an order preview must not depend on where the customer left the camera); the camera is put back exactly
    bridge.capture = (w, h, frame) => {
      const cam = camera as THREE.PerspectiveCamera, view = cam.view ? { ...cam.view } : null, asp = cam.aspect, zm = cam.zoom, size = gl.getSize(new THREE.Vector2()), dpr = gl.getPixelRatio(), pos = cam.position.clone(), rot = cam.quaternion.clone();
      cam.clearViewOffset(); cam.aspect = w / h; cam.zoom = frame ? frame.zoom : location.pathname.startsWith("/studio") ? 0.74 : 1;
      if (frame) { const D = Math.PI / 180, th = frame.theta * D, ph = frame.phi * D; cam.position.set(frame.tx + Math.sin(th) * Math.cos(ph) * frame.dist, frame.ty + Math.sin(ph) * frame.dist, frame.tz + Math.cos(th) * Math.cos(ph) * frame.dist); cam.up.set(0, 1, 0); cam.lookAt(frame.tx, frame.ty, frame.tz); }
      cam.updateProjectionMatrix(); gl.setPixelRatio(1); gl.setSize(w, h, false); gl.render(scene, cam);
      const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d")!.drawImage(gl.domElement, 0, 0);
      gl.setPixelRatio(dpr); gl.setSize(size.x, size.y, false); cam.position.copy(pos); cam.quaternion.copy(rot); cam.aspect = asp; cam.zoom = zm; if (view) cam.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height); cam.updateProjectionMatrix(); gl.render(scene, cam); return c;
    };
    if (process.env.NODE_ENV !== "production" || location.search.includes("lab")) (window as unknown as Record<string, unknown>).__bp = { stage, bridge, story: useStoryStore, nails: useNailStore, collections: COLLECTIONS, art: ART_DESIGNS, artPatch, estimate, gl, scene, camera };
    const id = requestAnimationFrame(() => requestAnimationFrame(() => useStoryStore.getState().set({ ready: true }))); return () => cancelAnimationFrame(id);
  }, [gl, scene, camera, invalidate]);
  return null;
}
/** The only WebGL context on the site. It lives in the root layout, so the same hand carries over from the story to the studio. */
export default function Experience() {
  const path = usePathname(), mobile = useMedia("(max-width: 820px)"), [visible, setVisible] = useState(true), [maxDpr, setMaxDpr] = useState(2), ready = useStoryStore((s) => s.ready);
  const on = path === "/" || path.startsWith("/studio") || path === "/lab";
  useEffect(() => {
    if (!on) { stage.mode = "hidden"; return; }
    if (path !== "/") { setVisible(true); return; }
    const end = document.getElementById("story"); if (!end) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "10% 0px" }); io.observe(end); return () => io.disconnect();
  }, [path, on]);
  const live = on && visible;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-700" style={{ maskImage: mobile && path === "/" ? "linear-gradient(to bottom,#000 60%,rgba(0,0,0,.12) 84%,transparent)" : path.startsWith("/studio") && !mobile ? "linear-gradient(to bottom,#000 70%,transparent 87%)" : undefined, opacity: live && ready ? 1 : 0, visibility: live ? "visible" : "hidden", height: "100lvh" }}>
      <Canvas frameloop={live ? "always" : "never"} shadows={{ type: THREE.VSMShadowMap }} dpr={[1, Math.min(maxDpr, mobile ? 1.5 : 1.75)]} camera={{ fov: 22, near: 1, far: 220, position: [0, 0, 50] }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} eventPrefix="client" eventSource={typeof document !== "undefined" ? document.body : undefined}
        onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 0.96; gl.domElement.addEventListener("webglcontextlost", () => useStoryStore.getState().set({ webgl: false })); }}>
        <CameraController />
        <Suspense fallback={null}><StudioLighting mobile={mobile} /><HandModel /><PolishBottle home={mobile ? [-1.6, -3.4, 6] : [8.4, 1.8, 0]} /><Bridge />{path === "/" && <Silk mobile={mobile} />}{path.startsWith("/studio") && <ArtThumbs />}</Suspense>
        <Backdrop /><PerformanceMonitor onDecline={() => setMaxDpr((d) => Math.max(1, d - 0.35))} />
      </Canvas>
    </div>
  );
}
