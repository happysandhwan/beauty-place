"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { stage } from "@/lib/stage";

/**
 * Deep red silk for the bridal reveal: a sheet folded by a few slow travelling waves (displaced in the vertex shader, with
 * normals from the same function, so the sheen runs along the folds), lit by the same studio as the hand. It is drawn only
 * while the reveal needs it, and fades at its edges into the page's own night ground.
 */
const FOLDS = /* glsl */ `
uniform float uTime, uRise;
float silkH(vec2 p){
  float t=uTime*.18;
  return .9*sin(p.x*.22+p.y*.07+t)+.55*sin(p.x*.41-p.y*.19-t*1.3+1.7)+.28*sin(p.x*.83+p.y*.33+t*.7+.4)+.6*sin(p.y*.12-t*.5);
}`;
export function Silk({ mobile }: { mobile: boolean }) {
  const mesh = useRef<THREE.Mesh>(null!);
  const { geo, mat, U } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(96, 56, mobile ? 90 : 160, mobile ? 52 : 96);
    const U = { uTime: { value: 0 }, uRise: { value: 0 }, uFade: { value: 0 } };
    const mat = new THREE.MeshPhysicalMaterial({ color: "#4a0412", roughness: 0.5, sheen: 1, sheenColor: new THREE.Color("#e8475e"), sheenRoughness: 0.28, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 0.7, transparent: true, depthWrite: false });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + FOLDS + "\nvarying vec2 vSilk;")
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          { vec2 p=position.xy; float e=.4; float h=silkH(p), hx=silkH(p+vec2(e,0.))-h, hy=silkH(p+vec2(0.,e))-h; objectNormal=normalize(vec3(-hx/e,-hy/e,1.)); }`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z+=silkH(position.xy); vSilk=uv;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFade; varying vec2 vSilk;")
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>
          { vec2 q=vSilk*2.-1.; float edge=smoothstep(1.,.55,length(q*vec2(.9,1.15))); gl_FragColor.a*=edge*uFade; }`);
    };
    mat.customProgramCacheKey = () => "bp-silk-1";
    return { geo, mat, U };
  }, [mobile]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((_, dt) => {
    const k = stage.story.silk, on = stage.mode === "story" && k > 0.002; mesh.current.visible = on; if (!on) return;
    if (!stage.calm) U.uTime.value += Math.min(dt, 0.05); U.uFade.value = k;
    // the drape rises into place beneath the hand as it is revealed
    mesh.current.position.set(0, -2 - (1 - k) * 14, -14);
  });
  return <mesh ref={mesh} geometry={geo} material={mat} rotation={[-0.5, 0, 0.14]} receiveShadow renderOrder={-1} visible={false} />;
}
