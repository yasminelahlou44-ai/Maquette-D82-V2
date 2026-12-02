"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as C from "./constants";
import { flatPlate, octPoints, offsetOct, rectPoints, type Oct } from "./geometry";
import { OctPortal } from "./Portal";
import { shaftTexture } from "./textures";
import type { Materials } from "./materials";

export const FLOOR_OCT: Oct = { w: C.FLOOR_OCT_W, d: C.FLOOR_OCT_D, cut: C.FLOOR_OCT_CUT };
const FRAME_OUT = offsetOct(FLOOR_OCT, C.FLOOR_FRAME);

const SLIDES_PER_SIDE = C.DRAWER_SLIDES >= 4 ? 2 : 1;
const SLIDE_ZONE = SLIDES_PER_SIDE * (C.DRAWER_SLIDE_T + 4) + 2;
const OPEN_Z = C.DRAWER_PLATE_D + 2 * SLIDE_ZONE + 20;
const OPEN_Y_BOTTOM = C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T + 2;
const OPEN_Y_TOP = C.Y_SCREEN_TOP + 4;
const DRAWER_X_CENTER = (C.DRAWER_X_MIN + C.DRAWER_X_MAX) / 2;
const SUB_W = C.CABIN_W + 2 * C.CABIN_WALL;
const SUB_D = C.CABIN_D + 2 * C.CABIN_WALL;
const PLATE_W = C.CABIN_W - 2 * C.FLOOR_GAP;
const PLATE_D = C.CABIN_D - 2 * C.FLOOR_GAP;

type Props = {
  m: Materials;
  showFloor: boolean;
  showSubfloor: boolean;
  drawerOpen: boolean;
  vibrating: boolean;
};

export default function FloorSystem({ m, showFloor, showSubfloor, drawerOpen, vibrating }: Props) {
  return (
    <group>
      <VibratingFloor m={m} show={showFloor} vibrating={vibrating} />
      <FloorSupports m={m} />
      {/* Soubassement + tiroir : retournés pour sortir du côté choisi */}
      <group scale={[C.DRAWER_SIDE, 1, 1]}>
        {showSubfloor && <Subfloor m={m} />}
        <SlidesFixed m={m} />
        <Drawer m={m} open={drawerOpen} />
      </group>
    </group>
  );
}

/* ───────── Plancher mobile : dalle + hublot + puits + vibreurs ───────── */
function VibratingFloor({ m, show, vibrating }: { m: Materials; show: boolean; vibrating: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const amp = useRef(0);
  const slab = useMemo(
    () => flatPlate(rectPoints(PLATE_W, PLATE_D), [octPoints(FRAME_OUT)], C.FLOOR_THICKNESS),
    []
  );

  useFrame(({ clock }, dt) => {
    // montée / descente progressive de l'amplitude
    const target = vibrating ? 1 : 0;
    amp.current += (target - amp.current) * Math.min(1, dt * 4);
    const t = clock.elapsedTime;
    const w = 2 * Math.PI * C.FLOOR_VIB_FREQ;
    const y = C.FLOOR_VIB_AMPLITUDE * amp.current * (0.65 * Math.sin(w * t) + 0.35 * Math.sin(w * 1.73 * t + 1));
    if (ref.current) ref.current.position.y = y;
  });

  const shakers: [number, number][] = [];
  const sx = PLATE_W / 2 - 300;
  const sz = PLATE_D / 2 - 300;
  if (C.FLOOR_SHAKERS >= 4) shakers.push([sx, sz], [-sx, sz], [sx, -sz], [-sx, -sz]);
  else shakers.push([sx, 0], [-sx, 0]);

  return (
    <group ref={ref}>
      {show && (
        <>
          <mesh geometry={slab} material={m.floor} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
          {/* Hublot du sol : le fût part vers le bas */}
          <group rotation={[Math.PI, 0, 0]}>
            <OctPortal
              m={m}
              oct={FLOOR_OCT}
              frame={C.FLOOR_FRAME}
              panelT={C.FLOOR_THICKNESS}
              glassT={C.FLOOR_GLASS_T}
              rebate={C.FLOOR_REBATE}
              gasket={C.FLOOR_GASKET}
              depth={C.FLOOR_TUNNEL_DEPTH}
              feltRatio={C.FLOOR_TUNNEL_FELT_RATIO}
              foam={C.FLOOR_FOAM_GAP}
              ledW={C.FLOOR_LED_WIDTH}
              barW={C.FLOOR_TUNNEL_LED_W}
              mullion={C.FLOOR_MULLION}
              wallT={C.FLOOR_TUNNEL_WALL}
            />
          </group>
        </>
      )}
      {/* Vibreurs (bass shakers) fixés sous la dalle */}
      {shakers.map(([x, z], i) => (
        <group key={i} position={[x, C.Y_FLOOR_BOTTOM, z]}>
          <mesh material={m.shaker} position={[0, -35, 0]}>
            <cylinderGeometry args={[75, 75, 60, 28]} />
          </mesh>
          <mesh material={m.steel} position={[0, -6, 0]}>
            <cylinderGeometry args={[95, 95, 12, 28]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ───────── Supports fixes : longrines + plots élastomères + joint périphérique ───────── */
function FloorSupports({ m }: { m: Materials }) {
  const yPlot = C.Y_FLOOR_BOTTOM - C.FLOOR_SUPPORT_H / 2;
  const beamH = 60;
  const yBeam = C.Y_FLOOR_BOTTOM - C.FLOOR_SUPPORT_H - beamH / 2;
  const bx = PLATE_W / 2 - 60;
  const bz = PLATE_D / 2 - 60;
  const plots: [number, number][] = [];
  for (const fx of [-1, -0.33, 0.33, 1]) for (const fz of [-1, 1]) plots.push([fx * bx, fz * bz]);
  for (const fz of [-0.33, 0.33]) for (const fx of [-1, 1]) plots.push([fx * bx, fz * bz]);

  const joint = useMemo(
    () =>
      flatPlate(rectPoints(C.CABIN_W, C.CABIN_D), [rectPoints(PLATE_W, PLATE_D)], C.FLOOR_THICKNESS - 2),
    []
  );

  return (
    <group>
      {/* Longrines périphériques (fixes) */}
      {[1, -1].map((s) => (
        <mesh key={`x${s}`} material={m.steel} position={[s * bx, yBeam, 0]}>
          <boxGeometry args={[80, beamH, PLATE_D]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`z${s}`} material={m.steel} position={[0, yBeam, s * bz]}>
          <boxGeometry args={[PLATE_W, beamH, 80]} />
        </mesh>
      ))}
      {/* Plots élastomères (le plancher flotte dessus) */}
      {plots.map(([x, z], i) => (
        <mesh key={i} material={m.rubber} position={[x, yPlot, z]}>
          <cylinderGeometry args={[35, 40, C.FLOOR_SUPPORT_H, 16]} />
        </mesh>
      ))}
      {/* Joint périphérique entre plancher et parois */}
      <mesh geometry={joint} material={m.neoprene} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
    </group>
  );
}

/* ───────── Soubassement ───────── */
function Subfloor({ m }: { m: Materials }) {
  const h = C.SUBFLOOR_H;
  const yMid = (C.Y_FLOOR_BOTTOM + C.Y_SUBFLOOR_BOTTOM) / 2;
  const wt = C.CABIN_WALL;
  const xSide = C.CABIN_W / 2 + wt / 2;
  const zSide = C.CABIN_D / 2 + wt / 2;
  const sideZ = (SUB_D - OPEN_Z) / 2;
  const belowH = OPEN_Y_BOTTOM - C.Y_SUBFLOOR_BOTTOM;
  const aboveH = C.Y_FLOOR_BOTTOM - OPEN_Y_TOP;

  return (
    <group>
      <mesh material={m.subfloorBase} position={[0, C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T / 2, 0]}>
        <boxGeometry args={[SUB_W, C.SUBFLOOR_BASE_T, SUB_D]} />
      </mesh>
      <mesh material={m.subfloor} position={[-xSide, yMid, 0]}>
        <boxGeometry args={[wt, h, SUB_D]} />
      </mesh>
      <mesh material={m.subfloor} position={[0, yMid, zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
      <mesh material={m.subfloor} position={[0, yMid, -zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
      {/* Paroi avec l'ouverture du tiroir */}
      <mesh material={m.subfloor} position={[xSide, C.Y_SUBFLOOR_BOTTOM + belowH / 2, 0]}>
        <boxGeometry args={[wt, belowH, OPEN_Z]} />
      </mesh>
      <mesh material={m.subfloor} position={[xSide, OPEN_Y_TOP + aboveH / 2, 0]}>
        <boxGeometry args={[wt, aboveH, OPEN_Z]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} material={m.subfloor} position={[xSide, yMid, s * (OPEN_Z / 2 + sideZ / 2)]}>
          <boxGeometry args={[wt, h, sideZ]} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────── Glissières : partie fixe ───────── */
function slideZ(side: number, row: number, layer: number) {
  const t = C.DRAWER_SLIDE_T;
  const base = C.DRAWER_PLATE_D / 2 + 2 + row * (t + 4);
  return side * (base + (t / 3) * (layer + 0.5));
}
const SLIDE_Y = C.Y_PLATE_BOTTOM - 15 + C.DRAWER_SLIDE_H / 2;

function SlidesFixed({ m }: { m: Materials }) {
  const rows = Array.from({ length: SLIDES_PER_SIDE }, (_, i) => i);
  const t3 = C.DRAWER_SLIDE_T / 3;
  return (
    <group>
      {[1, -1].flatMap((side) =>
        rows.map((row) => (
          <group key={`${side}-${row}`}>
            <mesh material={m.slideFixed} position={[DRAWER_X_CENTER, SLIDE_Y, slideZ(side, row, 2)]}>
              <boxGeometry args={[C.DRAWER_LEN, C.DRAWER_SLIDE_H, t3]} />
            </mesh>
            {/* Butée de fin de course */}
            <mesh material={m.stop} position={[C.DRAWER_X_MIN - 9, SLIDE_Y, slideZ(side, row, 1)]}>
              <boxGeometry args={[18, C.DRAWER_SLIDE_H * 0.8, (2 * C.DRAWER_SLIDE_T) / 3]} />
            </mesh>
          </group>
        ))
      )}
    </group>
  );
}

/* ───────── Tiroir mobile : plateau, silentblocs, écran (ne vibre pas), façade ───────── */
function Drawer({ m, open }: { m: Materials; open: boolean }) {
  const inner = useRef<THREE.Group>(null);
  const mid = useRef<THREE.Group>(null);
  const t = useRef(0);

  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    const step = Math.min(dt, 0.05) * C.DRAWER_ANIM_SPEED * 0.6;
    t.current = target > t.current ? Math.min(target, t.current + step) : Math.max(target, t.current - step);
    const e = t.current < 0.5 ? 2 * t.current * t.current : 1 - Math.pow(-2 * t.current + 2, 2) / 2;
    if (inner.current) inner.current.position.x = e * C.DRAWER_TRAVEL;
    if (mid.current) mid.current.position.x = (e * C.DRAWER_TRAVEL) / 2;
  });

  const tex = useMemo(() => shaftTexture((C.SCREEN_W - 30) / (C.SCREEN_D - 30)), []);
  const rows = Array.from({ length: SLIDES_PER_SIDE }, (_, i) => i);
  const t3 = C.DRAWER_SLIDE_T / 3;
  const blocs: [number, number][] = [];
  for (const fx of [-0.4, 0, 0.4]) for (const fz of [-0.38, 0.38]) blocs.push([fx * C.SCREEN_W, fz * C.SCREEN_D]);
  const facadeH = OPEN_Y_TOP - OPEN_Y_BOTTOM - 4;
  const facadeX = C.DRAWER_X_MAX + C.DRAWER_FACADE_T / 2;

  return (
    <group>
      <group ref={mid}>
        {[1, -1].flatMap((side) =>
          rows.map((row) => (
            <mesh key={`${side}-${row}`} material={m.slideMoving} position={[DRAWER_X_CENTER, SLIDE_Y, slideZ(side, row, 1)]}>
              <boxGeometry args={[C.DRAWER_LEN * 0.96, C.DRAWER_SLIDE_H * 0.85, t3]} />
            </mesh>
          ))
        )}
      </group>
      <group ref={inner}>
        {[1, -1].flatMap((side) =>
          rows.map((row) => (
            <mesh key={`${side}-${row}`} material={m.slideMoving} position={[DRAWER_X_CENTER, SLIDE_Y, slideZ(side, row, 0)]}>
              <boxGeometry args={[C.DRAWER_LEN * 0.92, C.DRAWER_SLIDE_H * 0.7, t3]} />
            </mesh>
          ))
        )}
        <mesh material={m.plate} position={[DRAWER_X_CENTER, C.Y_PLATE_BOTTOM + C.DRAWER_PLATE_T / 2, 0]}>
          <boxGeometry args={[C.DRAWER_LEN, C.DRAWER_PLATE_T, C.DRAWER_PLATE_D]} />
        </mesh>
        {blocs.map(([x, z], i) => (
          <mesh key={i} material={m.rubber} position={[x, C.Y_PLATE_TOP + C.DRAWER_SILENTBLOC_H / 2, z]}>
            <cylinderGeometry args={[20, 20, C.DRAWER_SILENTBLOC_H, 20]} />
          </mesh>
        ))}
        <mesh material={m.bezel} position={[0, C.Y_SCREEN_BOTTOM + C.SCREEN_T / 2, 0]}>
          <boxGeometry args={[C.SCREEN_W, C.SCREEN_T, C.SCREEN_D]} />
        </mesh>
        <mesh position={[0, C.Y_SCREEN_TOP + 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[C.SCREEN_W - 30, C.SCREEN_D - 30]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <mesh material={m.facade} position={[facadeX, OPEN_Y_BOTTOM + 2 + facadeH / 2, 0]}>
          <boxGeometry args={[C.DRAWER_FACADE_T, facadeH, OPEN_Z - 6]} />
        </mesh>
        {/* Poignée encastrée */}
        <mesh material={m.handle} position={[facadeX + C.DRAWER_FACADE_T / 2 - 6, OPEN_Y_BOTTOM + 2 + facadeH / 2, 0]}>
          <boxGeometry args={[14, Math.min(40, facadeH * 0.5), 260]} />
        </mesh>
      </group>
    </group>
  );
}
