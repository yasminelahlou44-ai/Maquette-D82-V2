"use client";

import { useMemo } from "react";
import * as THREE from "three";
import * as C from "./constants";
import { flatPlate, polylineTube, rectPoints, wallPlate, type Pt } from "./geometry";
import { BAR, BENCH, CLAD, DESK, DINING, F, LOBBY, PLANTS, TABLES, Y_TOP } from "./plan";
import { earthTexture, signTexture, skyTexture } from "./textures";
import type { Materials } from "./materials";

const YG = 0; // sol du restaurant au niveau du plancher de la cabine
const RH = C.RESTO_H;

type Props = { m: Materials; showFacades: boolean; showCeilings: boolean };

export default function Restaurant({ m, showFacades, showCeilings }: Props) {
  return (
    <group>
      <Lobby m={m} showFacade={showFacades} showCeiling={showCeilings} />
      <Dining m={m} showFacade={showFacades} showCeiling={showCeilings} />
    </group>
  );
}

/* Façade percée à l'emplacement du châssis de la cabine (repère paroi : salle vers +z) */
function facadeGeometry(width: number) {
  const hw = width / 2;
  const fx = C.FRAME_L / 2;
  const outline: Pt[] = [
    [-hw, YG],
    [-fx, YG],
    [-fx, C.Y_ROOF],
    [fx, C.Y_ROOF],
    [fx, YG],
    [hw, YG],
    [hw, Y_TOP],
    [-hw, Y_TOP],
  ];
  return wallPlate(outline, [], CLAD);
}

function portalLed() {
  const fx = C.FRAME_L / 2 + 120;
  const top = C.Y_ROOF + 120;
  return polylineTube(
    [
      [-fx, YG, 3],
      [-fx, top - 300, 3],
      [-fx + 300, top, 3],
      [fx - 300, top, 3],
      [fx, top - 300, 3],
      [fx, YG, 3],
    ],
    10
  );
}

/* ═════════ Hall d'entrée (monde réel) — côté porte A ═════════ */
function Lobby({ m, showFacade, showCeiling }: { m: Materials; showFacade: boolean; showCeiling: boolean }) {
  const g = useMemo(() => {
    const w = LOBBY.x1 - LOBBY.x0;
    const d = LOBBY.z1 - (F + CLAD);
    return {
      floor: flatPlate(rectPoints(w, d + CLAD, 0, F + (d + CLAD) / 2), [], 20),
      facade: facadeGeometry(w),
      led: portalLed(),
      sign: signTexture(["D82", "EMBARQUEMENT · BOARDING"], "#ffffff"),
      board: signTexture(["PROCHAIN DÉPART", "Porte A · 2 min"], "#9fd4ff", "#0b1220"),
      w,
      d,
    };
  }, []);
  const zc = (F + LOBBY.z1) / 2;
  return (
    <group>
      <mesh geometry={g.floor} material={m.lobbyFloor} position={[0, YG - 20, 0]} />
      {showFacade && (
        <group position={[0, 0, F + CLAD]}>
          <mesh geometry={g.facade} material={m.lobbyWall} />
          <mesh geometry={g.led} material={m.led} />
          <mesh position={[0, C.Y_ROOF + 520, 6]}>
            <planeGeometry args={[2400, 600]} />
            <meshBasicMaterial map={g.sign} transparent toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* Murs du hall */}
      <mesh material={m.lobbyWall} position={[0, YG + RH / 2, LOBBY.z1 + 50]}>
        <boxGeometry args={[g.w, RH, 100]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} material={m.lobbyWall} position={[s * (g.w / 2 + 50), YG + RH / 2, zc]}>
          <boxGeometry args={[100, RH, g.d + CLAD]} />
        </mesh>
      ))}
      {/* Porte d'entrée vitrée (côté rue, lumière du jour) */}
      <mesh position={[0, YG + 1300, LOBBY.z1 - 2]}>
        <planeGeometry args={[3000, 2600]} />
        <meshStandardMaterial color="#dfeeff" emissive="#cfe6ff" emissiveIntensity={0.9} side={THREE.DoubleSide} />
      </mesh>
      {[-1500, 0, 1500].map((x) => (
        <mesh key={x} material={m.trim} position={[x, YG + 1300, LOBBY.z1 - 6]}>
          <boxGeometry args={[60, 2600, 20]} />
        </mesh>
      ))}
      {showCeiling && (
        <>
          <mesh material={m.lobbyCeil} position={[0, Y_TOP + 25, zc]}>
            <boxGeometry args={[g.w, 50, g.d + CLAD]} />
          </mesh>
          {[-3000, 0, 3000].flatMap((x) =>
            [F + 1800, F + 4300].map((z) => (
              <mesh key={`${x}${z}`} position={[x, Y_TOP - 2, z]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[120, 24]} />
                <meshBasicMaterial color="#fff4dd" toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
            ))
          )}
        </>
      )}
      <pointLight position={[0, Y_TOP - 400, F + 3800]} color="#ffe6c2" intensity={0.9} distance={5200} decay={0} />
      <pointLight position={[-3000, Y_TOP - 400, F + 2000]} color="#ffe6c2" intensity={0.35} distance={4500} decay={0} />
      <pointLight position={[3000, Y_TOP - 400, F + 2000]} color="#ffe6c2" intensity={0.35} distance={4500} decay={0} />

      {/* Comptoir d'accueil */}
      <mesh material={m.wood} position={[(DESK.x0 + DESK.x1) / 2, YG + 550, (DESK.z0 + DESK.z1) / 2]}>
        <boxGeometry args={[DESK.x1 - DESK.x0, 1100, DESK.z1 - DESK.z0]} />
      </mesh>
      <mesh material={m.table} position={[(DESK.x0 + DESK.x1) / 2, YG + 1115, (DESK.z0 + DESK.z1) / 2]}>
        <boxGeometry args={[DESK.x1 - DESK.x0 + 60, 30, DESK.z1 - DESK.z0 + 60]} />
      </mesh>
      {/* Banc d'attente */}
      <mesh material={m.wood} position={[(BENCH.x0 + BENCH.x1) / 2, YG + 225, (BENCH.z0 + BENCH.z1) / 2]}>
        <boxGeometry args={[BENCH.x1 - BENCH.x0, 450, BENCH.z1 - BENCH.z0]} />
      </mesh>
      {/* Plantes */}
      {PLANTS.map((p, i) => (
        <group key={i} position={[p.x, YG, p.z]}>
          <mesh material={m.pot} position={[0, 250, 0]}>
            <cylinderGeometry args={[260, 200, 500, 24]} />
          </mesh>
          <mesh material={m.plant} position={[0, 1000, 0]}>
            <sphereGeometry args={[420, 16, 12]} />
          </mesh>
          <mesh material={m.plant} position={[120, 1450, -60]}>
            <sphereGeometry args={[280, 16, 12]} />
          </mesh>
        </group>
      ))}
      {/* Poteaux de file d'attente devant la porte A */}
      {[-900, 900].flatMap((x) =>
        [F + C.RAMP_L + 300, F + C.RAMP_L + 1500].map((z) => (
          <mesh key={`${x}${z}`} material={m.frame} position={[x, YG + 480, z]}>
            <cylinderGeometry args={[30, 30, 960, 12]} />
          </mesh>
        ))
      )}
      {[-900, 900].map((x) => (
        <mesh key={`r${x}`} position={[x, YG + 900, F + C.RAMP_L + 900]}>
          <boxGeometry args={[20, 30, 1200]} />
          <meshStandardMaterial color="#8a1f2a" roughness={0.6} />
        </mesh>
      ))}
      {/* Écran d'information « prochain départ » */}
      <group position={[LOBBY.x1 - 60, YG + 1800, F + 2600]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh material={m.bezel}>
          <boxGeometry args={[1500, 900, 40]} />
        </mesh>
        <mesh position={[0, 0, 22]}>
          <planeGeometry args={[1420, 820]} />
          <meshBasicMaterial map={g.board} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ═════════ Salle de restaurant spatiale — côté porte B ═════════ */
function Dining({ m, showFacade, showCeiling }: { m: Materials; showFacade: boolean; showCeiling: boolean }) {
  const g = useMemo(() => {
    const w = DINING.x1 - DINING.x0;
    const d = -F - CLAD - DINING.z0;
    // ciel étoilé au plafond
    const n = 1400;
    const pos = new Float32Array(n * 3);
    let s = 12345;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * w;
      pos[i * 3 + 1] = Y_TOP - 5;
      pos[i * 3 + 2] = -F - CLAD - r() * d;
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return {
      w,
      d,
      floor: flatPlate(rectPoints(w, d + CLAD, 0, -F - (d + CLAD) / 2), [], 20),
      facade: facadeGeometry(w),
      led: portalLed(),
      stars,
      earth: earthTexture(3.2),
      sky: skyTexture(2.2),
      sign: signTexture(["BIENVENUE À BORD", "D82 · Restaurant spatial"], "#9fd4ff"),
    };
  }, []);
  const zc = -F - CLAD - g.d / 2;
  return (
    <group>
      <mesh geometry={g.floor} material={m.spaceFloor} position={[0, YG - 20, 0]} />
      {showFacade && (
        <group position={[0, 0, -F - CLAD]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={g.facade} material={m.spaceWall} />
          <mesh geometry={g.led} material={m.ledBlue} />
          <mesh position={[0, C.Y_ROOF + 520, 6]}>
            <planeGeometry args={[3200, 800]} />
            <meshBasicMaterial map={g.sign} transparent toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* Murs + grande baie panoramique sur la Terre */}
      <mesh material={m.spaceWall} position={[0, YG + RH / 2, DINING.z0 - 50]}>
        <boxGeometry args={[g.w, RH, 100]} />
      </mesh>
      <mesh position={[0, YG + 1900, DINING.z0 + 4]}>
        <planeGeometry args={[g.w - 1200, 2600]} />
        <meshBasicMaterial map={g.earth} toneMapped={false} />
      </mesh>
      {[-4000, -1300, 1300, 4000].map((x) => (
        <mesh key={x} material={m.trim} position={[x, YG + 1900, DINING.z0 + 20]}>
          <boxGeometry args={[120, 2600, 40]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh material={m.spaceWall} position={[s * (g.w / 2 + 50), YG + RH / 2, zc]}>
            <boxGeometry args={[100, RH, g.d + CLAD]} />
          </mesh>
          {/* hublots latéraux */}
          {[-F - 3000, -F - 6500].map((z) => (
            <mesh key={z} position={[s * (g.w / 2 - 4), YG + 1800, z]} rotation={[0, -s * Math.PI / 2, 0]}>
              <planeGeometry args={[2600, 1600]} />
              <meshBasicMaterial map={g.sky} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      {showCeiling && (
        <>
          <mesh material={m.spaceCeil} position={[0, Y_TOP + 25, zc]}>
            <boxGeometry args={[g.w, 50, g.d + CLAD]} />
          </mesh>
          <points geometry={g.stars}>
            <pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} toneMapped={false} />
          </points>
        </>
      )}
      <hemisphereLight args={["#3b5b9a", "#0a0c12", 0.15]} />
      <pointLight position={[0, Y_TOP - 500, -F - 5000]} color="#7fb2ff" intensity={0.5} distance={7000} decay={0} />

      {/* Tables rondes éclairées + chaises */}
      {TABLES.map((t, i) => (
        <group key={i} position={[t.x, YG, t.z]}>
          <mesh material={m.table} position={[0, 740, 0]}>
            <cylinderGeometry args={[t.r, t.r, 40, 40]} />
          </mesh>
          <mesh material={m.ledBlue} position={[0, 715, 0]}>
            <torusGeometry args={[t.r - 30, 8, 6, 48]} />
          </mesh>
          <mesh material={m.chair} position={[0, 360, 0]}>
            <cylinderGeometry args={[60, 260, 720, 24]} />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const a = (k * Math.PI) / 2 + Math.PI / 4;
            return (
              <group key={k} position={[Math.cos(a) * 780, 0, Math.sin(a) * 780]} rotation={[0, -a + Math.PI / 2, 0]}>
                <mesh material={m.chair} position={[0, 230, 0]}>
                  <cylinderGeometry args={[220, 200, 460, 20]} />
                </mesh>
                <mesh material={m.chair} position={[0, 650, -170]}>
                  <boxGeometry args={[400, 500, 60]} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
      {/* Bar lumineux */}
      <mesh material={m.spaceWall} position={[(BAR.x0 + BAR.x1) / 2, YG + 550, (BAR.z0 + BAR.z1) / 2]}>
        <boxGeometry args={[BAR.x1 - BAR.x0, 1100, BAR.z1 - BAR.z0]} />
      </mesh>
      <mesh material={m.ledBlue} position={[BAR.x0 - 2, YG + 1000, (BAR.z0 + BAR.z1) / 2]}>
        <boxGeometry args={[8, 20, BAR.z1 - BAR.z0 - 100]} />
      </mesh>
      <mesh material={m.table} position={[(BAR.x0 + BAR.x1) / 2, YG + 1115, (BAR.z0 + BAR.z1) / 2]}>
        <boxGeometry args={[BAR.x1 - BAR.x0 + 80, 30, BAR.z1 - BAR.z0]} />
      </mesh>
      {/* Chemin lumineux au sol depuis la porte B */}
      {[-700, 700].map((x) => (
        <mesh key={x} material={m.ledBlue} position={[x, YG + 2, -F - C.RAMP_L - 2500]}>
          <boxGeometry args={[30, 4, 5000]} />
        </mesh>
      ))}
    </group>
  );
}

