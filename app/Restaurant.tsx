"use client";

import { useMemo } from "react";
import * as THREE from "three";
import * as C from "./constants";
import { flatPlate, polylineTube, rectPoints, wallPlate, type Pt } from "./geometry";
import { BAR, BENCH, CLAD, DESK, DINING, F, LOBBY, PLANTS, TABLES, Y_TOP } from "./plan";
import { daylightTexture, signTexture } from "./textures";
import { Person, Walker, look } from "./People";
import type { Materials } from "./materials";

const RH = C.RESTO_H;

type Props = { m: Materials; showFacades: boolean; showCeilings: boolean; showPeople: boolean };

export default function Restaurant({ m, showFacades, showCeilings, showPeople }: Props) {
  return (
    <group>
      <Lobby m={m} showFacade={showFacades} showCeiling={showCeilings} people={showPeople} />
      <Dining m={m} showFacade={showFacades} showCeiling={showCeilings} people={showPeople} />
      {/* Local technique (fût latéral, TV, hologramme, tiroir) éclairé comme en plein jour, sans éclairer l'intérieur de la cabine */}
      {[1, -1].flatMap((s) =>
        [-0.5, 0.5].map((k) => <Spot key={`${s}${k}`} p={[s * 3600, Y_TOP - 100, k * F]} color="#fff8ee" intensity={1.8} angle={0.42} />)
      )}
    </group>
  );
}

/* Projecteur orienté vers le bas (éclaire la salle sans atteindre l'intérieur sombre de la cabine) */
function Spot({ p, color = "#ffe3bd", intensity = 2.2, angle = 0.55 }: { p: [number, number, number]; color?: string; intensity?: number; angle?: number }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(p[0], 0, p[2]);
    return o;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p[0], p[2]]);
  return (
    <>
      <primitive object={target} />
      <spotLight position={p} target={target} color={color} intensity={intensity} angle={angle} penumbra={0.7} distance={6000} decay={0} />
    </>
  );
}

/* Façade percée à l'emplacement du châssis de la cabine (repère paroi : salle vers +z) */
function facadeGeometry(width: number) {
  const hw = width / 2;
  const fx = C.FRAME_L / 2;
  const outline: Pt[] = [
    [-hw, 0], [-fx, 0], [-fx, C.Y_ROOF], [fx, C.Y_ROOF], [fx, 0], [hw, 0], [hw, Y_TOP], [-hw, Y_TOP],
  ];
  return wallPlate(outline, [], CLAD);
}

function portalTube(off: number, r: number) {
  const fx = C.FRAME_L / 2 + off;
  const top = C.Y_ROOF + off;
  return polylineTube([[-fx, 0, 3], [-fx, top - 300, 3], [-fx + 300, top, 3], [fx - 300, top, 3], [fx, top - 300, 3], [fx, 0, 3]], r);
}

/** Murs habillés : boiseries vert sapin en partie basse, crème au-dessus, filet laiton */
function DressedWall({ m, w, pos, rot }: { m: Materials; w: number; pos: [number, number, number]; rot: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh material={m.cream} position={[0, RH / 2, -50]}>
        <boxGeometry args={[w, RH, 100]} />
      </mesh>
      <mesh material={m.panel} position={[0, 550, 10]}>
        <boxGeometry args={[w, 1100, 20]} />
      </mesh>
      <mesh material={m.brass} position={[0, 1110, 22]}>
        <boxGeometry args={[w, 20, 10]} />
      </mesh>
      <mesh material={m.darkWood} position={[0, 60, 25]}>
        <boxGeometry args={[w, 120, 10]} />
      </mesh>
    </group>
  );
}

/** Baie vitrée sur l'extérieur en plein jour */
function DayWindow({ m, w, h, y, pos, rot, seed, mullions = 3 }: { m: Materials; w: number; h: number; y: number; pos: [number, number, number]; rot: number; seed: number; mullions?: number }) {
  const tex = useMemo(() => daylightTexture(w / h, seed), [w, h, seed]);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, y, 30]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {Array.from({ length: mullions + 1 }, (_, i) => -w / 2 + (i * w) / mullions).map((x) => (
        <mesh key={x} material={m.bezel} position={[x, y, 40]}>
          <boxGeometry args={[50, h, 30]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.bezel} position={[0, y + (s * h) / 2, 40]}>
          <boxGeometry args={[w + 50, 50, 30]} />
        </mesh>
      ))}
      {/* rideaux en velours */}
      {[-1, 1].map((s) => (
        <mesh key={`c${s}`} material={m.velvetRed} position={[s * (w / 2 + 200), RH / 2 - 100, 80]}>
          <boxGeometry args={[380, RH - 400, 60]} />
        </mesh>
      ))}
    </group>
  );
}

function Chandelier({ m, p }: { m: Materials; p: [number, number, number] }) {
  return (
    <group position={p}>
      <mesh material={m.brass} position={[0, 450, 0]}>
        <cylinderGeometry args={[8, 8, 900, 8]} />
      </mesh>
      <mesh material={m.brass} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[600, 18, 8, 48]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2).map((a) => (
        <mesh key={a} material={m.lampGlow} position={[Math.cos(a) * 600, 70, Math.sin(a) * 600]}>
          <sphereGeometry args={[55, 12, 10]} />
        </mesh>
      ))}
    </group>
  );
}

function Plant({ m, x, z }: { m: Materials; x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh material={m.brass} position={[0, 280, 0]}>
        <cylinderGeometry args={[260, 200, 560, 24]} />
      </mesh>
      <mesh material={m.plant} position={[0, 1100, 0]}>
        <sphereGeometry args={[430, 16, 12]} />
      </mesh>
      <mesh material={m.plant} position={[140, 1550, -60]}>
        <sphereGeometry args={[300, 16, 12]} />
      </mesh>
    </group>
  );
}

/* ═════════ Hall d'entrée chic — côté porte A ═════════ */
function Lobby({ m, showFacade, showCeiling, people }: { m: Materials; showFacade: boolean; showCeiling: boolean; people: boolean }) {
  const g = useMemo(() => {
    const w = LOBBY.x1 - LOBBY.x0;
    const d = LOBBY.z1 - (F + CLAD);
    return {
      w,
      d,
      floor: flatPlate(rectPoints(w, d + CLAD, 0, F + (d + CLAD) / 2), [], C.BASE_H),
      facade: facadeGeometry(w),
      led: portalTube(110, 9),
      brassFrame: portalTube(230, 28),
      sign: signTexture(["D82", "UNE PORTE VERS L'EXTRAORDINAIRE"], "#e0c07a"),
    };
  }, []);
  const zc = (F + LOBBY.z1) / 2;
  const qz = F + 2600; // file d'attente
  return (
    <group>
      <mesh geometry={g.floor} material={m.marble} position={[0, -C.BASE_H, 0]} />
      {showFacade && (
        <group position={[0, 0, F + CLAD]}>
          <mesh geometry={g.facade} material={m.darkWood} />
          <mesh geometry={g.brassFrame} material={m.brass} />
          <mesh geometry={g.led} material={m.ledSoft} />
          <mesh position={[0, C.Y_ROOF + 600, 8]}>
            <planeGeometry args={[2600, 650]} />
            <meshBasicMaterial map={g.sign} transparent toneMapped={false} />
          </mesh>
          {/* appliques murales */}
          {[-1, 1].map((s) => (
            <mesh key={s} material={m.lampGlow} position={[s * (C.FRAME_L / 2 + 700), 1900, 60]}>
              <sphereGeometry args={[70, 12, 10]} />
            </mesh>
          ))}
        </group>
      )}
      {/* Murs + entrée vitrée côté rue + baies latérales */}
      <DressedWall m={m} w={g.w} pos={[0, 0, LOBBY.z1]} rot={Math.PI} />
      {[1, -1].map((s) => (
        <DressedWall key={s} m={m} w={g.d + CLAD} pos={[s * (g.w / 2), 0, zc]} rot={-s * Math.PI / 2} />
      ))}
      <DayWindow m={m} w={3600} h={2900} y={1550} pos={[0, 0, LOBBY.z1]} rot={Math.PI} seed={2} mullions={3} />
      <DayWindow m={m} w={3000} h={2600} y={1650} pos={[-g.w / 2, 0, zc + 500]} rot={Math.PI / 2} seed={5} />
      {showCeiling && (
        <>
          <mesh material={m.cream} position={[0, Y_TOP + 25, zc]}>
            <boxGeometry args={[g.w, 50, g.d + CLAD]} />
          </mesh>
          <Chandelier m={m} p={[0, Y_TOP - 900, F + 4200]} />
        </>
      )}
      <Spot p={[0, Y_TOP - 100, F + 4300]} intensity={2.4} angle={0.7} />
      <Spot p={[-3200, Y_TOP - 100, F + 3800]} />
      <Spot p={[3200, Y_TOP - 100, F + 3800]} />
      <pointLight position={[0, Y_TOP - 600, F + 5200]} color="#fff1dd" intensity={0.6} distance={3800} decay={0} />

      {/* Comptoir d'accueil */}
      <group position={[(DESK.x0 + DESK.x1) / 2, 0, (DESK.z0 + DESK.z1) / 2]}>
        <mesh material={m.darkWood} position={[0, 550, 0]}>
          <boxGeometry args={[DESK.x1 - DESK.x0, 1100, DESK.z1 - DESK.z0]} />
        </mesh>
        <mesh material={m.marble} position={[0, 1120, 0]}>
          <boxGeometry args={[DESK.x1 - DESK.x0 + 80, 40, DESK.z1 - DESK.z0 + 80]} />
        </mesh>
        <mesh material={m.brass} position={[0, 300, (DESK.z1 - DESK.z0) / 2 + 3]}>
          <boxGeometry args={[DESK.x1 - DESK.x0, 30, 6]} />
        </mesh>
        <mesh material={m.lampGlow} position={[400, 1300, 0]}>
          <sphereGeometry args={[90, 14, 10]} />
        </mesh>
      </group>
      {/* Banquette en velours */}
      <group position={[(BENCH.x0 + BENCH.x1) / 2, 0, (BENCH.z0 + BENCH.z1) / 2]}>
        <mesh material={m.velvetGreen} position={[0, 220, 0]}>
          <boxGeometry args={[BENCH.x1 - BENCH.x0, 440, BENCH.z1 - BENCH.z0]} />
        </mesh>
        <mesh material={m.velvetGreen} position={[0, 650, (BENCH.z1 - BENCH.z0) / 2 - 60]}>
          <boxGeometry args={[BENCH.x1 - BENCH.x0, 500, 120]} />
        </mesh>
        <mesh material={m.brass} position={[0, 30, 0]}>
          <boxGeometry args={[BENCH.x1 - BENCH.x0 + 40, 60, BENCH.z1 - BENCH.z0 + 40]} />
        </mesh>
      </group>
      {PLANTS.map((p, i) => (
        <Plant key={i} m={m} x={p.x} z={p.z} />
      ))}
      {/* Poteaux laiton + cordons velours (file d'attente, de part et d'autre du passage) */}
      {[-950, 950].flatMap((x) =>
        [F + 1300, F + 2300, F + 3300].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh material={m.brass} position={[0, 480, 0]}>
              <cylinderGeometry args={[28, 28, 960, 12]} />
            </mesh>
            <mesh material={m.brass} position={[0, 15, 0]}>
              <cylinderGeometry args={[160, 180, 30, 20]} />
            </mesh>
          </group>
        ))
      )}
      {[-950, 950].map((x) => (
        <mesh key={`r${x}`} material={m.velvetRed} position={[x, 880, F + 2300]}>
          <boxGeometry args={[30, 40, 2000]} />
        </mesh>
      ))}

      {people && (
        <group>
          {/* Hôtesse d'accueil */}
          <Person pose="stand" l={{ skin: 1, hair: 0, top: 4, bottom: 4, long: true }} position={[(DESK.x0 + DESK.x1) / 2, 0, DESK.z0 - 450]} rotation={0} />
          {/* Clients qui attendent leur tour, le long du cordon */}
          <Person pose="stand" l={look(3)} position={[-1500, 0, qz]} rotation={Math.PI - 0.4} phase={1} />
          <Person pose="stand" l={look(8)} position={[-1550, 0, qz + 700]} rotation={Math.PI - 0.2} phase={2} />
          <Person pose="stand" l={look(5)} scale={0.68} position={[-1250, 0, qz + 900]} rotation={Math.PI} phase={3} />
          <Person pose="stand" l={look(12)} position={[1500, 0, qz + 300]} rotation={Math.PI + 0.3} phase={4} />
          {/* Famille assise sur la banquette */}
          <Person pose="sit" l={look(14)} position={[(BENCH.x0 + BENCH.x1) / 2 - 400, 0, BENCH.z1 - 300]} rotation={Math.PI} phase={0.5} />
          <Person pose="sit" l={look(9)} scale={0.7} position={[(BENCH.x0 + BENCH.x1) / 2 + 300, 0, BENCH.z1 - 300]} rotation={Math.PI} phase={1.5} />
          {/* Clients qui arrivent de la rue vers l'ascenseur */}
          <Walker from={[2200, LOBBY.z1 - 600]} to={[1500, qz + 1200]} l={look(21)} duration={8} />
          <Walker from={[2600, LOBBY.z1 - 500]} to={[1900, qz + 1300]} l={look(16)} duration={8} phase={0.4} />
          <Walker from={[-500, LOBBY.z1 - 700]} to={[-2600, F + 4900]} l={look(7)} duration={10} phase={3} />
        </group>
      )}
    </group>
  );
}

/* Table ronde nappée + 4 chaises (et convives) */
function DiningTable({ m, x, z, r, guests, seed }: { m: Materials; x: number; z: number; r: number; guests: number[]; seed: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh material={m.cloth} position={[0, 755, 0]}>
        <cylinderGeometry args={[r, r, 30, 40]} />
      </mesh>
      <mesh material={m.cloth} position={[0, 400, 0]}>
        <cylinderGeometry args={[r + 10, r + 60, 700, 40, 1, true]} />
      </mesh>
      {/* Bougie / lampe de table */}
      <mesh material={m.brass} position={[0, 850, 0]}>
        <cylinderGeometry args={[30, 50, 160, 12]} />
      </mesh>
      <mesh material={m.lampGlow} position={[0, 960, 0]}>
        <sphereGeometry args={[40, 12, 10]} />
      </mesh>
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        const cx = Math.cos(a);
        const cz = Math.sin(a);
        const rot = Math.atan2(-cx, -cz); // face à la table
        const guest = guests[k];
        return (
          <group key={k}>
            {/* Couvert */}
            <mesh material={m.porcelain} position={[cx * (r - 170), 775, cz * (r - 170)]}>
              <cylinderGeometry args={[120, 100, 12, 24]} />
            </mesh>
            <mesh material={m.wineGlass} position={[cx * (r - 200) + cz * 140, 860, cz * (r - 200) - cx * 140]}>
              <cylinderGeometry args={[35, 25, 160, 12]} />
            </mesh>
            {/* Chaise en velours (dossier derrière le convive) */}
            <group position={[cx * (r + 330), 0, cz * (r + 330)]} rotation={[0, rot, 0]}>
              <mesh material={m.velvetGreen} position={[0, 440, 120]}>
                <boxGeometry args={[460, 80, 460]} />
              </mesh>
              <mesh material={m.velvetGreen} position={[0, 800, -100]}>
                <boxGeometry args={[440, 640, 70]} />
              </mesh>
              {[-1, 1].flatMap((sx) =>
                [-1, 1].map((sz) => (
                  <mesh key={`${sx}${sz}`} material={m.brass} position={[sx * 190, 200, 120 + sz * 190]}>
                    <cylinderGeometry args={[14, 14, 400, 8]} />
                  </mesh>
                ))
              )}
              {guest > 0 && (
                <Person pose="sit" l={look(seed * 4 + k)} scale={guest === 2 ? 0.72 : 1} position={[0, guest === 2 ? 120 : 0, 60]} phase={seed + k * 1.7} speed={0.8 + ((seed + k) % 3) * 0.15} />
              )}
            </group>
          </group>
        );
      })}
    </group>
  );
}

/* ═════════ Salle de restaurant chic, en plein jour — côté porte B ═════════ */
function Dining({ m, showFacade, showCeiling, people }: { m: Materials; showFacade: boolean; showCeiling: boolean; people: boolean }) {
  const g = useMemo(() => {
    const w = DINING.x1 - DINING.x0;
    const d = -F - CLAD - DINING.z0;
    return {
      w,
      d,
      floor: flatPlate(rectPoints(w, d + CLAD, 0, -F - (d + CLAD) / 2), [], C.BASE_H),
      facade: facadeGeometry(w),
      led: portalTube(110, 9),
      brassFrame: portalTube(230, 28),
      sign: signTexture(["D82", "SALLE · BIENVENUE"], "#e0c07a"),
    };
  }, []);
  const zc = -F - CLAD - g.d / 2;
  // convives : 1 = adulte, 2 = enfant, 0 = place libre
  const seating: number[][] = [
    [1, 1, 2, 2], [1, 1, 0, 0], [1, 2, 1, 0], [0, 0, 0, 0], [1, 1, 1, 1], [1, 2, 2, 1], [0, 0, 0, 0],
    [1, 1, 0, 0], [1, 1, 2, 0], [1, 0, 1, 0], [1, 1, 1, 2], [0, 0, 0, 0], [1, 1, 0, 0], [1, 2, 1, 2],
  ];
  return (
    <group>
      <mesh geometry={g.floor} material={m.parquet} position={[0, -C.BASE_H, 0]} />
      {showFacade && (
        <group position={[0, 0, -F - CLAD]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={g.facade} material={m.darkWood} />
          <mesh geometry={g.brassFrame} material={m.brass} />
          <mesh geometry={g.led} material={m.ledSoft} />
          <mesh position={[0, C.Y_ROOF + 600, 8]}>
            <planeGeometry args={[2600, 650]} />
            <meshBasicMaterial map={g.sign} transparent toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* Murs, grandes baies sur l'extérieur en plein jour */}
      <DressedWall m={m} w={g.w} pos={[0, 0, DINING.z0]} rot={0} />
      {[1, -1].map((s) => (
        <DressedWall key={s} m={m} w={g.d + CLAD} pos={[s * (g.w / 2), 0, zc]} rot={-s * Math.PI / 2} />
      ))}
      {[-4200, 0, 4200].map((x, i) => (
        <DayWindow key={x} m={m} w={3200} h={3000} y={1700} pos={[x, 0, DINING.z0]} rot={0} seed={10 + i} />
      ))}
      {[-F - 3200, -F - 7400].map((z, i) => (
        <DayWindow key={z} m={m} w={3000} h={2800} y={1700} pos={[-g.w / 2, 0, z]} rot={Math.PI / 2} seed={20 + i} />
      ))}
      {showCeiling && (
        <>
          <mesh material={m.cream} position={[0, Y_TOP + 25, zc]}>
            <boxGeometry args={[g.w, 50, g.d + CLAD]} />
          </mesh>
          <Chandelier m={m} p={[0, Y_TOP - 900, -F - 4800]} />
          {/* Suspensions laiton au-dessus des tables */}
          {TABLES.map((t, i) => (
            <group key={i} position={[t.x, Y_TOP - 1300, t.z]}>
              <mesh material={m.brass} position={[0, 650, 0]}>
                <cylinderGeometry args={[6, 6, 1300, 6]} />
              </mesh>
              <mesh material={m.brass}>
                <coneGeometry args={[230, 220, 24, 1, true]} />
              </mesh>
              <mesh material={m.lampGlow} position={[0, -60, 0]}>
                <sphereGeometry args={[70, 12, 10]} />
              </mesh>
            </group>
          ))}
        </>
      )}
      <Spot p={[-4200, Y_TOP - 100, -F - 3800]} />
      <Spot p={[4200, Y_TOP - 100, -F - 3800]} />
      <Spot p={[-4200, Y_TOP - 100, -F - 7000]} />
      <Spot p={[4200, Y_TOP - 100, -F - 7000]} />
      <Spot p={[0, Y_TOP - 100, -F - 6000]} intensity={2} angle={0.7} />
      <pointLight position={[0, Y_TOP - 600, -F - 7000]} color="#fff1dd" intensity={0.6} distance={5200} decay={0} />

      {TABLES.map((t, i) => (
        <DiningTable key={i} m={m} x={t.x} z={t.z} r={t.r} guests={people ? seating[i % seating.length] : [0, 0, 0, 0]} seed={i + 1} />
      ))}

      {/* Bar en bois sombre et laiton */}
      <group position={[(BAR.x0 + BAR.x1) / 2, 0, (BAR.z0 + BAR.z1) / 2]}>
        <mesh material={m.darkWood} position={[0, 550, 0]}>
          <boxGeometry args={[BAR.x1 - BAR.x0, 1100, BAR.z1 - BAR.z0]} />
        </mesh>
        <mesh material={m.marble} position={[0, 1120, 0]}>
          <boxGeometry args={[BAR.x1 - BAR.x0 + 100, 40, BAR.z1 - BAR.z0]} />
        </mesh>
        <mesh material={m.brass} position={[-(BAR.x1 - BAR.x0) / 2 - 3, 200, 0]}>
          <boxGeometry args={[6, 30, BAR.z1 - BAR.z0]} />
        </mesh>
        {/* Étagère à bouteilles */}
        {Array.from({ length: 22 }, (_, i) => i).map((i) => (
          <mesh key={i} position={[(BAR.x1 - BAR.x0) / 2 + 330, 1500 + (i % 2) * 450, -(BAR.z1 - BAR.z0) / 2 + 300 + i * 270]}>
            <cylinderGeometry args={[40, 40, 300, 10]} />
            <meshStandardMaterial color={["#2f5d2f", "#7a3b1d", "#d9c27a", "#3b2a4a"][i % 4]} roughness={0.15} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>

      {people && (
        <group>
          {/* Barman */}
          <Person pose="stand" l={{ skin: 3, hair: 3, top: 4, bottom: 4 }} position={[BAR.x1 + 170, 0, (BAR.z0 + BAR.z1) / 2]} rotation={-Math.PI / 2} />
          {/* Serveurs en mouvement dans l'allée */}
          <Walker from={[0, -F - 2500]} to={[0, -F - 7000]} l={{ skin: 0, hair: 1, top: 4, bottom: 4 }} duration={11} />
          <Walker from={[-3800, -F - 7800]} to={[-3800, -F - 2600]} l={{ skin: 2, hair: 3, top: 3, bottom: 4 }} duration={9} phase={4} />
          {/* Passagers qui viennent de sortir de l'ascenseur */}
          <Walker from={[500, -F - 700]} to={[1000, -F - 6000]} l={look(30)} duration={10} phase={2} />
          <Walker from={[100, -F - 600]} to={[600, -F - 6100]} l={look(33)} scale={0.7} duration={10} phase={2.3} />
        </group>
      )}
    </group>
  );
}
