"use client";
import { useMemo } from "react";
import * as THREE from "three";
/** A band swept around the finger's measured cross-section, so it touches skin all the way round. */
export function Jewellery({ section, stone = false }: { section: { center: number[]; r: number[] }; stone?: boolean }) {
  const { band, gem, top } = useMemo(() => {
    const R = section.r, n = R.length, m = 14, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = R[i] + 0.012; for (let j = 0; j < m; j++) { const b = (j / m) * Math.PI * 2, rr = r + 0.034 * Math.cos(b); pos.push(Math.sin(a) * rr, 0.052 * Math.sin(b), Math.cos(a) * rr); const p = i * m + j, q = i * m + ((j + 1) % m), s = ((i + 1) % n) * m + j, t = ((i + 1) % n) * m + ((j + 1) % m); idx.push(p, q, s, q, t, s); } }
    const band = new THREE.BufferGeometry(); band.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); band.setIndex(idx); band.computeVertexNormals();
    const gem = new THREE.LatheGeometry([[0.5, -0.4], [1, 0.04], [0.82, 0.32], [0.55, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 12).rotateX(Math.PI / 2).toNonIndexed(); gem.computeVertexNormals();
    return { band, gem, top: R[0] };
  }, [section]);
  const [x, y, z] = section.center;
  return (
    <group position={[x, y, z]}>
      <mesh geometry={band} castShadow><meshPhysicalMaterial color="#DDB57E" metalness={1} roughness={0.14} side={THREE.DoubleSide} /></mesh>
      {stone && <group position={[0, 0, top + 0.13]}><mesh geometry={gem} scale={0.15} castShadow><meshPhysicalMaterial color="#fdf8ff" metalness={1} roughness={0.02} flatShading envMapIntensity={1.6} iridescence={0.6} /></mesh><mesh scale={0.15}><torusGeometry args={[0.96, 0.12, 10, 32]} /><meshPhysicalMaterial color="#DDB57E" metalness={1} roughness={0.16} /></mesh></group>}
    </group>
  );
}
