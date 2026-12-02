"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* Personnages stylisés (silhouettes) : debout, assis ou en marche. Unités : mm, pieds en y = 0, regard vers +z. */

const SKIN = ["#f1c7a5", "#d9a77f", "#a8714c", "#7a4e33", "#e8b896"];
const HAIR = ["#2b1d14", "#5a3a22", "#a87842", "#1a1a1a", "#c9b18a"];
const CLOTH = ["#1f2a44", "#7d2333", "#2f5d50", "#d9d2c3", "#3b3b40", "#9a6b3f", "#4a6fa5", "#e7c8c0", "#5d3f6a", "#c48a2b"];

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, rough = 0.8) {
  const k = `${color}${rough}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    matCache.set(k, m);
  }
  return m;
}

export type Look = { skin: number; hair: number; top: number; bottom: number; long?: boolean };
export const look = (seed: number): Look => ({
  skin: seed % SKIN.length,
  hair: (seed * 7 + 3) % HAIR.length,
  top: (seed * 3 + 1) % CLOTH.length,
  bottom: (seed * 5 + 4) % CLOTH.length,
  long: seed % 3 === 0,
});

type PersonProps = {
  pose: "stand" | "sit" | "walk";
  l: Look;
  scale?: number; // 1 = adulte (1,75 m), 0,7 = enfant
  position?: [number, number, number];
  rotation?: number;
  phase?: number;
  speed?: number; // vitesse d'animation de la marche
};

export function Person({ pose, l, scale = 1, position = [0, 0, 0], rotation = 0, phase = 0, speed = 1 }: PersonProps) {
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase;
    if (pose === "walk") {
      const a = Math.sin(t * 6) * 0.45;
      if (legL.current) legL.current.rotation.x = a;
      if (legR.current) legR.current.rotation.x = -a;
      if (armL.current) armL.current.rotation.x = -a * 0.8;
      if (armR.current) armR.current.rotation.x = a * 0.8;
    } else if (pose === "sit") {
      // gestes de repas : un bras qui porte la fourchette, la tête qui bouge un peu
      if (armR.current) armR.current.rotation.x = -1.2 - Math.max(0, Math.sin(t * 0.9)) * 0.6;
      if (head.current) head.current.rotation.y = Math.sin(t * 0.4) * 0.35;
    } else if (head.current) head.current.rotation.y = Math.sin(t * 0.3) * 0.3;
  });

  const skin = mat(SKIN[l.skin], 0.7);
  const hair = mat(HAIR[l.hair], 0.9);
  const top = mat(CLOTH[l.top]);
  const bottom = mat(CLOTH[l.bottom]);
  const sit = pose === "sit";
  const hip = sit ? 470 : 880;

  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {/* Jambes (pivot à la hanche) */}
      {[-1, 1].map((s) => (
        <group key={s} ref={s < 0 ? legL : legR} position={[s * 95, hip, 0]}>
          {sit ? (
            <>
              <mesh material={bottom} position={[0, 0, 210]} rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[75, 340, 4, 10]} />
              </mesh>
              <mesh material={bottom} position={[0, -235, 420]}>
                <capsuleGeometry args={[65, 330, 4, 10]} />
              </mesh>
              <mesh material={hair} position={[0, -440, 470]}>
                <boxGeometry args={[110, 60, 230]} />
              </mesh>
            </>
          ) : (
            <>
              <mesh material={bottom} position={[0, -420, 0]}>
                <capsuleGeometry args={[75, 700, 4, 10]} />
              </mesh>
              <mesh material={hair} position={[0, -850, 50]}>
                <boxGeometry args={[110, 60, 240]} />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* Buste */}
      <mesh material={top} position={[0, hip + 300, 0]}>
        <capsuleGeometry args={[175, 380, 4, 14]} />
      </mesh>
      {/* Bras (pivot à l'épaule) */}
      {[-1, 1].map((s) => (
        <group key={s} ref={s < 0 ? armL : armR} position={[s * 230, hip + 520, 0]} rotation={[sit ? -1.1 : 0, 0, s * 0.08]}>
          <mesh material={top} position={[0, -280, 0]}>
            <capsuleGeometry args={[55, 470, 4, 10]} />
          </mesh>
          <mesh material={skin} position={[0, -560, 0]}>
            <sphereGeometry args={[52, 12, 10]} />
          </mesh>
        </group>
      ))}
      {/* Tête */}
      <group ref={head} position={[0, hip + 690, 0]}>
        <mesh material={skin} position={[0, 0, 0]}>
          <capsuleGeometry args={[30, 60, 4, 8]} />
        </mesh>
        <mesh material={skin} position={[0, 150, 0]}>
          <sphereGeometry args={[110, 20, 16]} />
        </mesh>
        <mesh material={hair} position={[0, 185, -15]} scale={[1.05, l.long ? 1.15 : 0.8, 1.05]}>
          <sphereGeometry args={[110, 20, 16, 0, Math.PI * 2, 0, l.long ? Math.PI * 0.75 : Math.PI * 0.5]} />
        </mesh>
      </group>
    </group>
  );
}

/** Personne qui marche en boucle d'un point à un autre (aller-retour) */
export function Walker({
  from,
  to,
  l,
  duration = 9,
  phase = 0,
  scale = 1,
}: {
  from: [number, number];
  to: [number, number];
  l: Look;
  duration?: number;
  phase?: number;
  scale?: number;
}) {
  const g = useRef<THREE.Group>(null);
  const dir = useMemo(() => Math.atan2(to[0] - from[0], to[1] - from[1]), [from, to]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const cyc = ((clock.elapsedTime + phase) / duration) % 2;
    const back = cyc > 1;
    const u = back ? 2 - cyc : cyc;
    const e = u * u * (3 - 2 * u);
    g.current.position.set(from[0] + (to[0] - from[0]) * e, 0, from[1] + (to[1] - from[1]) * e);
    g.current.rotation.y = back ? dir + Math.PI : dir;
  });
  return (
    <group ref={g}>
      <Person pose="walk" l={l} scale={scale} phase={phase} />
    </group>
  );
}
