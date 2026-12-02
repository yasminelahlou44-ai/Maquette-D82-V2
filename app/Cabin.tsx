"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as C from "./constants";
import { doorSeam, flatPlate, octPoints, offsetOct, polylineTube, rectPoints, wallPlate, type Pt } from "./geometry";
import { CeilingScreen, Hologram, WallWindow, WALL_OCT } from "./Features";
import { FLOOR_OCT } from "./FloorSystem";
import type { Materials } from "./materials";

const W = C.CABIN_W;
const D = C.CABIN_D;
const T = C.CABIN_WALL;
const Y0 = C.Y_FLOOR_BOTTOM;
const Y1 = C.Y_ROOF;

type Props = {
  m: Materials;
  showWalls: boolean;
  showFront: boolean;
  showCeiling: boolean;
  showChassis: boolean;
  frontOpen: boolean;
  backOpen: boolean;
};

export default function Cabin({ m, showWalls, showFront, showCeiling, showChassis, frontOpen, backOpen }: Props) {
  return (
    <group>
      {showWalls && (
        <>
          {/* Paroi arrière (porte B) */}
          <group position={[0, 0, -D / 2]}>
            <DoorWall m={m} open={backOpen} />
          </group>
          {/* Paroi avant (porte A) */}
          {showFront && (
            <group position={[0, 0, D / 2]} rotation={[0, Math.PI, 0]}>
              <DoorWall m={m} open={frontOpen} />
            </group>
          )}
          {/* Paroi +X : fenêtre murale */}
          <group position={[W / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <SideWall m={m} kind="window" />
            <WallWindow m={m} />
          </group>
          {/* Paroi -X : hologramme */}
          <group position={[-W / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <SideWall m={m} kind="holo" />
            <Hologram m={m} />
          </group>
          <InteriorLeds m={m} />
        </>
      )}
      {showCeiling && (
        <>
          <Ceiling m={m} />
          <CeilingScreen m={m} />
        </>
      )}
      {showChassis && <Chassis m={m} />}
    </group>
  );
}

/* ───────── Parois latérales (repère paroi : cabine vers +z, paroi de z = -T à 0) ───────── */
function SideWall({ m, kind }: { m: Materials; kind: "window" | "holo" }) {
  const geo = useMemo(() => {
    const outline = rectPoints(D, Y1 - Y0, 0, (Y0 + Y1) / 2);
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

function DoorWall({ m, open }: { m: Materials; open: boolean }) {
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
        [-w / 2, Y0],
        [-dw, Y0],
        [-dw, C.DOOR_H],
        [dw, C.DOOR_H],
        [dw, Y0],
        [w / 2, Y0],
        [w / 2, Y1],
        [-w / 2, Y1],
      ],
      [],
      T
    );

    // Vantaux : la découpe suit x = f(y)
    const H = C.DOOR_H;
    const N = 48;
    const seam = (y: number) => doorSeam(y, H, C.DOOR_WAVE);
    const ext = dw + 60; // recouvrement dans la paroi
    const leftPts: Pt[] = [[-ext, 0]];
    for (let i = 0; i <= N; i++) leftPts.push([seam((i / N) * H) - 2, (i / N) * H]);
    leftPts.push([-ext, H]);
    const rightPts: Pt[] = [[ext, 0], [ext, H]];
    for (let i = N; i >= 0; i--) rightPts.push([seam((i / N) * H) + 2, (i / N) * H]);
    const leafL = wallPlate(leftPts, [], C.DOOR_LEAF_T);
    const leafR = wallPlate(rightPts, [], C.DOOR_LEAF_T);

    // LED de la découpe (face cabine des vantaux)
    const zLed = -(T - C.DOOR_LEAF_T) / 2 + 2;
    const seamLine = (dx: number) => {
      const pts: [number, number, number][] = [];
      for (let i = 2; i <= N - 2; i++) {
        const y = (i / N) * H;
        pts.push([seam(y) + dx, y, zLed]);
      }
      return polylineTube(pts, 5);
    };

    // Contour lumineux en croix autour de la porte (face cabine)
    const a = dw + 90;
    const s = 130;
    const top = H + 90;
    const z = 2;
    const contour = polylineTube(
      [
        [-a, 30, z],
        [-a, H * 0.3, z],
        [-a - s, H * 0.36, z],
        [-a - s, H * 0.62, z],
        [-a, H * 0.68, z],
        [-a, top - 140, z],
        [-a + 140, top, z],
        [a - 140, top, z],
        [a, top - 140, z],
        [a, H * 0.68, z],
        [a + s, H * 0.62, z],
        [a + s, H * 0.36, z],
        [a, H * 0.3, z],
        [a, 30, z],
      ],
      6
    );
    // Encadrement lumineux côté extérieur
    const ae = dw + 110;
    const te = H + 110;
    const ze = -T - 2;
    const outside = polylineTube(
      [
        [-ae, 0, ze],
        [-ae, te - 160, ze],
        [-ae + 160, te, ze],
        [ae - 160, te, ze],
        [ae, te - 160, ze],
        [ae, 0, ze],
      ],
      7
    );
    return { wall, leafL, leafR, ledL: seamLine(-30), ledR: seamLine(30), contour, outside };
  }, []);

  const leafZ = -(T - C.DOOR_LEAF_T) / 2;

  return (
    <group>
      <mesh geometry={geo.wall} material={m.wall} />
      {/* Seuil fixe (le plancher vibrant ne touche pas la paroi) */}
      <mesh material={m.trim} position={[0, Y0 / 2, -T / 2]}>
        <boxGeometry args={[C.DOOR_W, -Y0, T]} />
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
      <group position={[C.DOOR_W / 2 + 320, 1300, -T - 15]}>
        <mesh material={m.trim}>
          <boxGeometry args={[170, 320, 30]} />
        </mesh>
        <mesh position={[0, 10, -16]}>
          <planeGeometry args={[120, 220]} />
          <meshStandardMaterial color="#1f6dff" emissive="#2d7bff" emissiveIntensity={1.4} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────── Plafond percé de l'octogone ───────── */
function Ceiling({ m }: { m: Materials }) {
  const geo = useMemo(
    () => flatPlate(rectPoints(W, D), [octPoints(offsetOct(FLOOR_OCT, C.FLOOR_FRAME))], C.CEIL_T),
    []
  );
  return <mesh geometry={geo} material={m.ceiling} position={[0, C.CABIN_H, 0]} />;
}

/* ───────── LED d'ambiance (fixées aux parois, ne vibrent pas) ───────── */
function InteriorLeds({ m }: { m: Materials }) {
  const yTop = C.CABIN_H - 25;
  const yLow = 70;
  const i = 14;
  const seg = (W / 2 - 20 - (C.DOOR_W / 2 + 260));
  const segX = C.DOOR_W / 2 + 260 + seg / 2;
  return (
    <group>
      {/* Gorge lumineuse sous plafond */}
      {[1, -1].map((s) => (
        <mesh key={`tz${s}`} material={m.led} position={[0, yTop, s * (D / 2 - i)]}>
          <boxGeometry args={[W - 40, 12, 12]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`tx${s}`} material={m.led} position={[s * (W / 2 - i), yTop, 0]}>
          <boxGeometry args={[12, 12, D - 40]} />
        </mesh>
      ))}
      {/* Plinthes lumineuses */}
      {[1, -1].map((s) => (
        <mesh key={`bx${s}`} material={m.ledSoft} position={[s * (W / 2 - 8), yLow, 0]}>
          <boxGeometry args={[10, 10, D - 40]} />
        </mesh>
      ))}
      {[1, -1].flatMap((sz) =>
        [1, -1].map((sx) => (
          <mesh key={`bz${sz}${sx}`} material={m.ledSoft} position={[sx * segX, yLow, sz * (D / 2 - 8)]}>
            <boxGeometry args={[seg, 10, 10]} />
          </mesh>
        ))
      )}
      {/* Arêtes verticales */}
      {[1, -1].flatMap((sx) =>
        [1, -1].map((sz) => (
          <mesh key={`v${sx}${sz}`} material={m.ledSoft} position={[sx * (W / 2 - i), C.CABIN_H / 2, sz * (D / 2 - i)]}>
            <boxGeometry args={[10, C.CABIN_H - 120, 10]} />
          </mesh>
        ))
      )}
      {/* Éclairage d'ambiance */}
      <pointLight position={[0, C.CABIN_H - 300, 0]} color="#dfeaff" intensity={0.55} distance={6000} decay={0} />
      <pointLight position={[0, 300, 0]} color="#cfdcff" intensity={0.15} distance={4000} decay={0} />
    </group>
  );
}

/* ───────── Châssis V1 (profilés jaunes) ───────── */
function Chassis({ m }: { m: Materials }) {
  const s = 60;
  const x = W / 2 + T + s / 2 + 2;
  const z = D / 2 + T + s / 2 + 2;
  const yb = C.Y_GROUND;
  const yt = C.Y_ROOF + s;
  const levels = [yb + s / 2, C.Y_FLOOR_BOTTOM - s / 2, yt - s / 2];
  return (
    <group>
      {[1, -1].flatMap((sx) =>
        [1, -1].map((sz) => (
          <mesh key={`p${sx}${sz}`} material={m.chassis} position={[sx * x, (yb + yt) / 2, sz * z]}>
            <boxGeometry args={[s, yt - yb, s]} />
          </mesh>
        ))
      )}
      {levels.flatMap((y) => [
        ...[1, -1].map((sz) => (
          <mesh key={`x${y}${sz}`} material={m.chassis} position={[0, y, sz * z]}>
            <boxGeometry args={[2 * x - s, s, s]} />
          </mesh>
        )),
        // pas de traverse basse du côté du tiroir (passage de maintenance)
        ...[1, -1]
          .filter((sx) => !(y === levels[0] && sx === C.DRAWER_SIDE))
          .map((sx) => (
            <mesh key={`z${y}${sx}`} material={m.chassis} position={[sx * x, y, 0]}>
              <boxGeometry args={[s, s, 2 * z - s]} />
            </mesh>
          )),
      ])}
    </group>
  );
}
