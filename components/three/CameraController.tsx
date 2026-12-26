"use client";
import { useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { stage, type Shot } from "@/lib/stage";
const D = Math.PI / 180, KEYS = ["theta", "phi", "dist", "tx", "ty", "tz", "sx", "sy", "roll"] as const;
/** Follows stage.shot with a soft lag, adds the visitor's own orbit, and frames by shifting the view rather than the subject. */
export function CameraController() {
  const cur = useRef<Shot>({ ...stage.shot }), orb = useRef({ theta: 0, phi: 0, zoom: 1 }), mouse = useRef({ x: 0, y: 0 }), { size } = useThree();
  useFrame(({ camera, pointer }, dt) => {
    const cam = camera as THREE.PerspectiveCamera, c = cur.current, k = stage.snap ? 1 : 1 - Math.exp(-6.5 * Math.min(dt, 0.05)), o = orb.current, t = stage.orbit;
    for (const q of KEYS) c[q] += (stage.shot[q] - c[q]) * k;
    o.theta += (t.theta - o.theta) * k * 1.3; o.phi += (t.phi - o.phi) * k * 1.3; o.zoom += (t.zoom - o.zoom) * k;
    const par = stage.mode === "story" && !stage.snap && !stage.calm ? 1 : 0; mouse.current.x += (pointer.x * par - mouse.current.x) * k * 0.4; mouse.current.y += (pointer.y * par - mouse.current.y) * k * 0.4;
    const it = stage.intro, th = (c.theta - it * 16 + o.theta + mouse.current.x * 2.2) * D, ph = THREE.MathUtils.clamp(c.phi + o.phi - mouse.current.y * 1.4, -80, 80) * D, d = c.dist / o.zoom;
    cam.position.set(c.tx + Math.sin(th) * Math.cos(ph) * d, c.ty + Math.sin(ph) * d, c.tz + Math.cos(th) * Math.cos(ph) * d);
    cam.up.set(0, 1, 0); cam.position.y += it * 3; cam.lookAt(c.tx, c.ty + it * 9, c.tz); cam.rotateZ(c.roll * D);
    cam.setViewOffset(size.width, size.height, -c.sx * size.width, c.sy * size.height, size.width, size.height); cam.updateProjectionMatrix();
  });
  return null;
}
