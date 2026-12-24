"use client";
import { memo, useRef } from "react";
import * as THREE from "three";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { stage } from "@/lib/stage";

const SKY_V = "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
/** cove gradient: bright ceiling, a darker horizon for metal to bite on, warm bounce from the floor */
const SKY_F = "varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.50,.40,.37),vec3(1.05,.98,.94),smoothstep(-.05,.95,y)); c=mix(c,vec3(.16,.10,.10),exp(-pow((y-.02)/.13,2.))*.8); c=mix(c,vec3(.62,.50,.47),smoothstep(-.1,-.8,y)); c*=1.-.6*smoothstep(.55,.95,abs(normalize(d).x)); vec3 n=normalize(d); c+=vec3(3.4,3.2,3.05)*smoothstep(.62,1.,dot(n,normalize(vec3(-3.6,5.4,5.)))); gl_FragColor=vec4(c,1.); }";

/** A photographer's beauty set: one big key softbox, two strip boxes for the nail highlight, dark flags for contrast. Rendered once. */
const Softboxes = memo(function Softboxes({ res }: { res: number }) {
  return (
    <Environment frames={1} resolution={res}>
      <mesh scale={40}><sphereGeometry args={[1, 32, 24]} /><shaderMaterial side={THREE.BackSide} depthWrite={false} vertexShader={SKY_V} fragmentShader={SKY_F} /></mesh>
      {[14, 38, 62, 86].map((a) => <Lightformer key={a} form="rect" intensity={12} color="#ffffff" position={[2, 7 * Math.sin(a * 0.01745), 7 * Math.cos(a * 0.01745)]} scale={[0.5, 3, 1]} target={[0, 0, 0]} />)}
      <Lightformer form="rect" intensity={2.4} color="#ffe7dc" position={[7, 1, 1]} scale={[2.4, 8, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.02} color="#1a1012" position={[-7, 0, 2]} scale={[2.6, 9, 1]} target={[0, 0, 0]} />
    </Environment>
  );
});
export function StudioLighting({ mobile }: { mobile: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null!), rim = useRef<THREE.DirectionalLight>(null!), scene = useThree((s) => s.scene), cur = useRef({ env: 1, key: 2, rot: 0 });
  useFrame((_, dt) => {
    const c = cur.current, L = stage.light, k = stage.snap ? 1 : 1 - Math.exp(-6 * Math.min(dt, 0.05));
    c.env += (L.env - c.env) * k; c.key += (L.key - c.key) * k; c.rot += (L.rot - c.rot) * k;
    scene.environmentIntensity = c.env * 0.54; scene.environmentRotation.set(0, c.rot + stage.intro * 1.5, 0); key.current.intensity = c.key * 1.12; rim.current.intensity = c.key * 0.34;
  });
  const S = mobile ? 1024 : 2048;
  return (
    <>
      <Softboxes res={mobile ? 128 : 256} />
      <directionalLight ref={key} position={[-13, 22, 24]} color="#fff7f1" castShadow shadow-mapSize={[S, S]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-radius={7}>
        <orthographicCamera attach="shadow-camera" args={[-24, 24, 24, -24, 1, 90]} />
      </directionalLight>
      <directionalLight ref={rim} position={[18, 4, -10]} color="#ffd9d0" />
    </>
  );
}
