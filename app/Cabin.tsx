"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as C from "./constants";
import { doorSeam, flatPlate, octPoints, offsetOct, polylineTube, rectPoints, wallPlate, type Pt } from "./geometry";
import { CeilingScreen, Hologram, WallWindow, WALL_OCT } from "./Features";
import { DRAWER_OPEN_Y0, DRAWER_OPEN_Y1, DRAWER_OPEN_Z, FLOOR_OCT } from "./FloorSystem";
import { FX } from "./fx";
import type { Materials } from "./materials";

const W = C.CABIN_W;
const D = C.CABIN_D;
const T = C.CABIN_WALL;
const H = C.CABIN_H;
const L = C.SPEAKER_LEG;

type Props = {
  m: Materials;
  showWalls: boolean;
  showFront: boolean;
  showCeiling: boolean;
  technical: boolean;
  frontOpen: boolean;
  backOpen: boolean;
};

export default function Cabin({ m, showWalls, showFront, showCeiling, technical, frontOpen, backOpen }: Props) {
  return (
    <group>
      {showWalls && (
        <>
          {/* Paroi arrière : porte B (vers la salle spatiale) */}
          <group position={[0, 0, -D / 2]}>
            <DoorWall m={m} open={backOpen} label="B" />
          </group>
          {/* Paroi avant : porte A (depuis le hall d'entrée) */}
          {showFront && (
            <group position={[0, 0, D / 2]} rotation={[0, Math.PI, 0]}>
              <DoorWall m={m} open={frontOpen} label="A" />
            </group>
          )}
          {/* Paroi +X : écran mural */}
          <group position={[W / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <SideWall m={m} kind="window" />
            <WallWindow m={m} />
          </group>
          {/* Paroi -X : hologramme */}
          <group position={[-W / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <SideWall m={m} kind="holo" />
            <Hologram m={m} />
          </group>
          <SpeakerColumns m={m} />
          <InteriorLeds m={m} />
        </>
      )}
      {showCeiling && (
        <>
          <Ceiling m={m} />
          <CeilingScreen m={m} />
        </>
      )}
      <Chassis m={m} posts={technical || !showWalls} />
    </group>
  );
}

/* ───────── Parois latérales (repère paroi : cabine vers +z, paroi de z = -T à 0) ───────── */
function SideWall({ m, kind }: { m: Materials; kind: "window" | "holo" }) {
  const geo = useMemo(() => {
    const outline = rectPoints(D, H, 0, H / 2);
    const hole: Pt[] =
      kind === "window"
        ? octPoints(offsetOct(WALL_OCT, C.WALL_FRAME)).map(([x, y]) => [x, y + C.WALL_WIN_Y] as Pt)
        : rectPoints(C.HOLO_W, C.HOLO_H, 0, C.HOLO_Y);
    return wallPlate(outline, [hole], T);
  }, [kind]);
  return <mesh geometry={geo} material={m.wall} />;
}

/* ───────── Paroi avec porte coulissante 2 vantaux à découpe ondulée ───────── */
const TRAVEL = C.DOOR_W / 2 + C.DOOR_WAVE + 80;

function DoorWall({ m, open, label }: { m: Materials; open: boolean; label: string }) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const t = useRef(0);

  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    const step = Math.min(dt, 0.05) * C.DOOR_ANIM_SPEED;
    t.current = target > t.current ? Math.min(target, t.current + step) : Math.max(target, t.current - step);
    const e = t.current < 0.5 ? 2 * t.current * t.current : 1 - Math.pow(-2 * t.current + 2, 2) / 2;
    if (left.current) left.current.position.x = -e * TRAVEL;
    if (right.current) right.current.position.x = e * TRAVEL;
  });

  const geo = useMemo(() => {
    const w = W + 2 * T;
    const dw = C.DOOR_W / 2;
    const wall = wallPlate(
      [
        [-w / 2, 0],
        [-dw, 0],
        [-dw, C.DOOR_H],
        [dw, C.DOOR_H],
        [dw, 0],
        [w / 2, 0],
        [w / 2, H],
        [-w / 2, H],
      ],
      [],
      T
    );
    const DH = C.DOOR_H;
    const N = 48;
    const seam = (y: number) => doorSeam(y, DH, C.DOOR_WAVE);
    const ext = dw + 60;
    const leftPts: Pt[] = [[-ext, 0]];
    for (let i = 0; i <= N; i++) leftPts.push([seam((i / N) * DH) - 2, (i / N) * DH]);
    leftPts.push([-ext, DH]);
    const rightPts: Pt[] = [[ext, 0], [ext, DH]];
    for (let i = N; i >= 0; i--) rightPts.push([seam((i / N) * DH) + 2, (i / N) * DH]);
    const leafL = wallPlate(leftPts, [], C.DOOR_LEAF_T);
    const leafR = wallPlate(rightPts, [], C.DOOR_LEAF_T);

    const zLed = -(T - C.DOOR_LEAF_T) / 2 + 2;
    const seamLine = (dx: number) => {
      const pts: [number, number, number][] = [];
      for (let i = 2; i <= N - 2; i++) {
        const y = (i / N) * DH;
        pts.push([seam(y) + dx, y, zLed]);
      }
      return polylineTube(pts, 5);
    };
    // Contour lumineux en croix (face cabine)
    const a = dw + 70;
    const s = 110;
    const top = Math.min(DH + 70, H - 40);
    const contour = polylineTube(
      [
        [-a, 30, 2], [-a, DH * 0.3, 2], [-a - s, DH * 0.36, 2], [-a - s, DH * 0.62, 2], [-a, DH * 0.68, 2],
        [-a, top - 120, 2], [-a + 120, top, 2], [a - 120, top, 2], [a, top - 120, 2],
        [a, DH * 0.68, 2], [a + s, DH * 0.62, 2], [a + s, DH * 0.36, 2], [a, DH * 0.3, 2], [a, 30, 2],
      ],
      6
    );
    // Encadrement lumineux côté extérieur
    const ae = dw + 100;
    const te = Math.min(DH + 100, H + 60);
    const ze = -T - 2;
    const outside = polylineTube(
      [[-ae, 0, ze], [-ae, te - 150, ze], [-ae + 150, te, ze], [ae - 150, te, ze], [ae, te - 150, ze], [ae, 0, ze]],
      7
    );
    return { wall, leafL, leafR, ledL: seamLine(-30), ledR: seamLine(30), contour, outside };
  }, []);

  const leafZ = -(T - C.DOOR_LEAF_T) / 2;

  return (
    <group>
      <mesh geometry={geo.wall} material={m.wall} />
      {/* Seuil inox */}
      <mesh material={m.frame} position={[0, -2, -T / 2]}>
        <boxGeometry args={[C.DOOR_W, 4, T]} />
      </mesh>
      <group ref={left} position={[0, 0, leafZ]}>
        <mesh geometry={geo.leafL} material={m.door} />
        <mesh geometry={geo.ledL} material={m.led} position={[0, 0, -leafZ]} />
      </group>
      <group ref={right} position={[0, 0, leafZ]}>
        <mesh geometry={geo.leafR} material={m.door} />
        <mesh geometry={geo.ledR} material={m.led} position={[0, 0, -leafZ]} />
      </group>
      <mesh geometry={geo.contour} material={m.led} />
      <mesh geometry={geo.outside} material={m.ledSoft} />
      {/* Lecteur d'accès extérieur */}
      <group position={[C.DOOR_W / 2 + 330, 1250, -T - 15]}>
        <mesh material={m.trim}>
          <boxGeometry args={[170, 320, 30]} />
        </mesh>
        <mesh position={[0, 10, -16]}>
          <planeGeometry args={[120, 220]} />
          <meshStandardMaterial color="#1f6dff" emissive="#2d7bff" emissiveIntensity={1.4} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group position={[0, C.DOOR_H + 60, -T - 4]} rotation={[0, Math.PI, 0]}>
        <mesh>
          <planeGeometry args={[60, 60]} />
          <meshBasicMaterial color={label === "A" ? "#9fd4ff" : "#ffb37a"} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────── Colonnes d'enceintes : prismes triangulaires dans les 4 coins ───────── */
function SpeakerColumns({ m }: { m: Materials }) {
  const h = H - C.SPEAKER_GAP;
  const cols = useMemo(() => {
    return [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ].map(([sx, sz]) => {
      const cx = (sx * W) / 2;
      const cz = (sz * D) / 2;
      const tri: Pt[] = [
        [cx, cz],
        [cx - sx * L, cz],
        [cx, cz - sz * L],
      ];
      const geo = flatPlate(tri, [], h);
      const nx = -sx / Math.SQRT2;
      const nz = -sz / Math.SQRT2;
      const mid: Pt = [cx - (sx * L) / 2, cz - (sz * L) / 2];
      const edges: Pt[] = [
        [cx - sx * L + nx * 0, cz],
        [cx, cz - sz * L],
      ];
      return { sx, sz, geo, n: [nx, nz] as Pt, mid, edges, rotY: Math.atan2(nx, nz) };
    });
  }, [h]);

  return (
    <group>
      {cols.map((c) => (
        <group key={`${c.sx}${c.sz}`}>
          <mesh geometry={c.geo} material={m.speaker} position={[0, C.SPEAKER_GAP, 0]} />
          {/* Haut-parleurs (graves, médium, aigu) sur la face à 45° */}
          <group position={[c.mid[0] + c.n[0] * 2, 0, c.mid[1] + c.n[1] * 2]} rotation={[0, c.rotY, 0]}>
            {[
              [420, 110],
              [900, 75],
              [1650, 75],
              [1900, 35],
            ].map(([y, r]) => (
              <group key={y} position={[0, y, 0]}>
                <mesh material={m.trim} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[r + 12, r + 12, 4, 40]} />
                </mesh>
                <mesh material={m.speakerCone} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 2]}>
                  <cylinderGeometry args={[r, r * 0.4, 10, 40]} />
                </mesh>
              </group>
            ))}
          </group>
          {/* Liserés LED sur les arêtes de la face à 45° */}
          {c.edges.map((e, i) => (
            <mesh key={i} material={m.ledSoft} position={[e[0] + c.n[0] * 6, C.SPEAKER_GAP + (H - C.SPEAKER_GAP) / 2, e[1] + c.n[1] * 6]}>
              <boxGeometry args={[8, H - C.SPEAKER_GAP - 80, 8]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ───────── Plafond percé de l'octogone ───────── */
function Ceiling({ m }: { m: Materials }) {
  const geo = useMemo(
    () => flatPlate(rectPoints(W, D), [octPoints(offsetOct(FLOOR_OCT, C.FLOOR_FRAME))], C.CEIL_T),
    []
  );
  return <mesh geometry={geo} material={m.ceiling} position={[0, H, 0]} />;
}

/* ───────── LED d'ambiance (fixées aux parois, ne vibrent pas) ───────── */
function InteriorLeds({ m }: { m: Materials }) {
  const main = useRef<THREE.PointLight>(null);
  useFrame(() => {
    if (main.current) main.current.intensity = 0.16 * (1 - 0.6 * FX.ride); // cabine volontairement sombre
  });
  const yTop = H - 22;
  const yLow = 60;
  const i = 14;
  const segX = W - 2 * L - 60;
  const segZ = D - 2 * L - 60;
  const seg = W / 2 - L - 30 - (C.DOOR_W / 2 + 150);
  const segPos = C.DOOR_W / 2 + 150 + seg / 2;
  return (
    <group>
      {[1, -1].map((s) => (
        <mesh key={`tz${s}`} material={m.led} position={[0, yTop, s * (D / 2 - i)]}>
          <boxGeometry args={[segX, 12, 12]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`tx${s}`} material={m.led} position={[s * (W / 2 - i), yTop, 0]}>
          <boxGeometry args={[12, 12, segZ]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`bx${s}`} material={m.ledSoft} position={[s * (W / 2 - 8), yLow, 0]}>
          <boxGeometry args={[10, 10, segZ]} />
        </mesh>
      ))}
      {seg > 0 &&
        [1, -1].flatMap((sz) =>
          [1, -1].map((sx) => (
            <mesh key={`bz${sz}${sx}`} material={m.ledSoft} position={[sx * segPos, yLow, sz * (D / 2 - 8)]}>
              <boxGeometry args={[seg, 10, 10]} />
            </mesh>
          ))
        )}
      <pointLight ref={main} position={[0, H - 300, 0]} color="#cfe0ff" intensity={0.16} distance={2600} decay={0} />
      <pointLight position={[0, 300, 0]} color="#9fb8ff" intensity={0.06} distance={2200} decay={0} />
    </group>
  );
}

/* ───────── Châssis V1 en acier noir (cotes relevées sur photo) ───────── */
function Chassis({ m, posts }: { m: Materials; posts: boolean }) {
  const P = C.PROFILE;
  const x = C.FRAME_L / 2 - P / 2;
  const z = C.FRAME_P / 2 - P / 2;
  const yb = C.Y_GROUND;
  const yt = C.Y_ROOF;
  const baseY = yb + C.BASE_H / 2;
  const dx = C.DRAWER_SIDE * x;
  const sideLen = (C.FRAME_P - DRAWER_OPEN_Z) / 2;
  const lintelH = 0 - DRAWER_OPEN_Y1;
  const sillH = DRAWER_OPEN_Y0 - yb;
  return (
    <group>
      {/* Cadre de base (170 mm) */}
      {[1, -1].map((sz) => (
        <mesh key={`bx${sz}`} material={m.frameSteel} position={[0, baseY, sz * z]}>
          <boxGeometry args={[C.FRAME_L, C.BASE_H, P]} />
        </mesh>
      ))}
      <mesh material={m.frameSteel} position={[-dx, baseY, 0]}>
        <boxGeometry args={[P, C.BASE_H, C.FRAME_P - 2 * P]} />
      </mesh>
      {/* Côté tiroir : longeron découpé autour de la trappe */}
      {[1, -1].map((s) => (
        <mesh key={`bt${s}`} material={m.frameSteel} position={[dx, baseY, s * (C.FRAME_P / 2 - sideLen / 2)]}>
          <boxGeometry args={[P, C.BASE_H, sideLen]} />
        </mesh>
      ))}
      <mesh material={m.frameSteel} position={[dx, DRAWER_OPEN_Y1 + lintelH / 2, 0]}>
        <boxGeometry args={[P, lintelH, DRAWER_OPEN_Z]} />
      </mesh>
      <mesh material={m.frameSteel} position={[dx, yb + sillH / 2, 0]}>
        <boxGeometry args={[P, sillH, DRAWER_OPEN_Z]} />
      </mesh>
      {/* Traverses hautes */}
      {[1, -1].map((sz) => (
        <mesh key={`tx${sz}`} material={m.frameSteel} position={[0, yt - P / 2, sz * z]}>
          <boxGeometry args={[C.FRAME_L, P, P]} />
        </mesh>
      ))}
      {[1, -1].map((sx) => (
        <mesh key={`tz${sx}`} material={m.frameSteel} position={[sx * x, yt - P / 2, 0]}>
          <boxGeometry args={[P, P, C.FRAME_P - 2 * P]} />
        </mesh>
      ))}
      {posts && (
        <>
          {/* Montants d'angle */}
          {[1, -1].flatMap((sx) =>
            [1, -1].map((sz) => (
              <mesh key={`p${sx}${sz}`} material={m.frameSteel} position={[sx * x, (0 + yt - P) / 2, sz * z]}>
                <boxGeometry args={[P + 4, yt - P, P + 4]} />
              </mesh>
            ))
          )}
          {/* Montants de porte (à 73 cm des montants d'angle) */}
          {[1, -1].flatMap((sx) =>
            [1, -1].map((sz) => (
              <mesh key={`d${sx}${sz}`} material={m.frameSteel} position={[sx * (C.DOOR_W / 2 + P / 2), (yt - P) / 2, sz * z]}>
                <boxGeometry args={[P + 4, yt - P, P + 4]} />
              </mesh>
            ))
          )}
        </>
      )}
    </group>
  );
}
