"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as C from "./constants";
import { flatPlate, octPoints, offsetOct, rectPoints, type Oct } from "./geometry";
import { OctPortal } from "./Portal";
import { shaftTexture } from "./textures";
import { FX } from "./fx";
import type { Materials } from "./materials";

export const FLOOR_OCT: Oct = { w: C.FLOOR_OCT_W, d: C.FLOOR_OCT_D, cut: C.FLOOR_OCT_CUT };
const FRAME_OUT = offsetOct(FLOOR_OCT, C.FLOOR_FRAME);

const SLIDES_PER_SIDE = C.DRAWER_SLIDES >= 4 ? 2 : 1;
const SLIDE_ZONE = SLIDES_PER_SIDE * (C.DRAWER_SLIDE_T + 4) + 2;
export const DRAWER_OPEN_Z = C.DRAWER_PLATE_D + 2 * SLIDE_ZONE + 20;
export const DRAWER_OPEN_Y0 = C.Y_GROUND + 18;
export const DRAWER_OPEN_Y1 = C.Y_SCREEN_TOP + 3;
const DRAWER_X_CENTER = (C.DRAWER_X_MIN + C.DRAWER_X_MAX) / 2;
const PLATE_W = C.CABIN_W - 2 * C.FLOOR_GAP;
const PLATE_D = C.CABIN_D - 2 * C.FLOOR_GAP;

type Props = { m: Materials; showFloor: boolean; drawerOpen: boolean; vibrating: boolean };

export default function FloorSystem({ m, showFloor, drawerOpen, vibrating }: Props) {
  return (
    <group>
      <VibratingFloor m={m} show={showFloor} vibrating={vibrating} />
      <FloorSupports m={m} />
      {/* Tiroir : retourné pour sortir du côté choisi */}
      <group scale={[C.DRAWER_SIDE, 1, 1]}>
        <SlidesFixed m={m} />
        <Drawer m={m} open={drawerOpen} />
      </group>
    </group>
  );
}

/* ───────── Plancher mobile : dalle + hublot + vibreurs ───────── */
function VibratingFloor({ m, show, vibrating }: { m: Materials; show: boolean; vibrating: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const amp = useRef(0);
  const slab = useMemo(
    () => flatPlate(rectPoints(PLATE_W, PLATE_D), [octPoints(FRAME_OUT)], C.FLOOR_THICKNESS),
    []
  );

  useFrame(({ clock }, dt) => {
    const target = vibrating ? 1 : 0;
    amp.current += (target - amp.current) * Math.min(1, dt * 4);
    const t = clock.elapsedTime;
    const w = 2 * Math.PI * C.FLOOR_VIB_FREQ;
    const y = C.FLOOR_VIB_AMPLITUDE * amp.current * (0.65 * Math.sin(w * t) + 0.35 * Math.sin(w * 1.73 * t + 1));
    if (ref.current) ref.current.position.y = y;
  });

  const sx = PLATE_W / 2 - 300;
  const sz = PLATE_D / 2 - 300;
  const shakers: [number, number][] =
    C.FLOOR_SHAKERS >= 4 ? [[sx, sz], [-sx, sz], [sx, -sz], [-sx, -sz]] : [[0, sz], [0, -sz]];

  return (
    <group ref={ref}>
      {show && (
        <>
          <mesh geometry={slab} material={m.floor} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
          {/* Hublot du sol, sans fût : l'écran est juste dessous */}
          <group rotation={[Math.PI, 0, 0]}>
            <OctPortal
              m={m}
              oct={FLOOR_OCT}
              frame={C.FLOOR_FRAME}
              panelT={C.FLOOR_THICKNESS}
              glassT={C.FLOOR_GLASS_T}
              rebate={C.FLOOR_REBATE}
              gasket={C.FLOOR_GASKET}
              depth={0}
              foam={C.FLOOR_FOAM_GAP}
              ledW={C.FLOOR_LED_WIDTH}
              mullion={C.FLOOR_MULLION}
              wallT={C.TUNNEL_WALL}
            />
          </group>
        </>
      )}
      {/* Vibreurs (bass shakers) sous la dalle */}
      {shakers.map(([x, z], i) => (
        <group key={i} position={[x, C.Y_FLOOR_BOTTOM, z]}>
          <mesh material={m.shaker} position={[0, -32, 0]}>
            <cylinderGeometry args={[70, 70, 50, 28]} />
          </mesh>
          <mesh material={m.steel} position={[0, -4, 0]}>
            <cylinderGeometry args={[90, 90, 8, 28]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ───────── Supports fixes : traverses + plots élastomères + joint périphérique ───────── */
function FloorSupports({ m }: { m: Materials }) {
  const yPlot = C.Y_FLOOR_BOTTOM - C.FLOOR_SUPPORT_H / 2;
  const beamTop = C.Y_FLOOR_BOTTOM - C.FLOOR_SUPPORT_H;
  const beamH = beamTop - C.Y_GROUND;
  const bz = PLATE_D / 2 - 50;
  const plots: [number, number][] = [];
  for (const fx of [-0.92, -0.46, 0, 0.46, 0.92]) for (const s of [1, -1]) plots.push([(fx * PLATE_W) / 2, s * bz]);

  const joint = useMemo(
    () => flatPlate(rectPoints(C.CABIN_W, C.CABIN_D), [rectPoints(PLATE_W, PLATE_D)], C.FLOOR_THICKNESS - 2),
    []
  );

  return (
    <group>
      {/* Traverses du cadre de base (parallèles aux portes, hors du passage du tiroir) */}
      {[1, -1].map((s) => (
        <mesh key={s} material={m.frameSteel} position={[0, C.Y_GROUND + beamH / 2, s * bz]}>
          <boxGeometry args={[C.CABIN_W, beamH, 60]} />
        </mesh>
      ))}
      {plots.map(([x, z], i) => (
        <mesh key={i} material={m.rubber} position={[x, yPlot, z]}>
          <cylinderGeometry args={[30, 34, C.FLOOR_SUPPORT_H, 16]} />
        </mesh>
      ))}
      <mesh geometry={joint} material={m.neoprene} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
    </group>
  );
}

/* ───────── Glissières : partie fixe ───────── */
function slideZ(side: number, row: number, layer: number) {
  const t = C.DRAWER_SLIDE_T;
  const base = C.DRAWER_PLATE_D / 2 + 2 + row * (t + 4);
  return side * (base + (t / 3) * (layer + 0.5));
}
const SLIDE_Y = C.Y_PLATE_BOTTOM + C.DRAWER_SLIDE_H / 2 - 8;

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
            <mesh material={m.stop} position={[C.DRAWER_X_MIN - 9, SLIDE_Y, slideZ(side, row, 1)]}>
              <boxGeometry args={[18, C.DRAWER_SLIDE_H * 0.8, (2 * C.DRAWER_SLIDE_T) / 3]} />
            </mesh>
            {/* Support de glissière sur le fond */}
            <mesh material={m.frameSteel} position={[DRAWER_X_CENTER, (C.Y_GROUND + SLIDE_Y - C.DRAWER_SLIDE_H / 2) / 2, slideZ(side, row, 2) + side * 12]}>
              <boxGeometry args={[C.DRAWER_LEN, SLIDE_Y - C.DRAWER_SLIDE_H / 2 - C.Y_GROUND, 20]} />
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
  const zoom = useRef(0);
  const tex = useMemo(() => shaftTexture((C.SCREEN_W - 20) / (C.SCREEN_D - 20)), []);

  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    const step = Math.min(dt, 0.05) * C.DRAWER_ANIM_SPEED * 0.6;
    t.current = target > t.current ? Math.min(target, t.current + step) : Math.max(target, t.current - step);
    const e = t.current < 0.5 ? 2 * t.current * t.current : 1 - Math.pow(-2 * t.current + 2, 2) / 2;
    if (inner.current) inner.current.position.x = e * C.DRAWER_TRAVEL;
    if (mid.current) mid.current.position.x = (e * C.DRAWER_TRAVEL) / 2;
    // Pendant le trajet : on « tombe » dans le puits (zoom en boucle)
    zoom.current = (zoom.current + Math.min(dt, 0.05) * (0.04 + FX.ride * 0.9)) % 1;
    const s = Math.pow(0.84, zoom.current);
    tex.repeat.set(s, s);
    tex.offset.set((1 - s) / 2, (1 - s) / 2);
  });

  const rows = Array.from({ length: SLIDES_PER_SIDE }, (_, i) => i);
  const t3 = C.DRAWER_SLIDE_T / 3;
  const blocs: [number, number][] = [];
  for (const fx of [-0.4, 0, 0.4]) for (const fz of [-0.38, 0.38]) blocs.push([fx * C.SCREEN_W, fz * C.SCREEN_D]);
  const facadeH = DRAWER_OPEN_Y1 - DRAWER_OPEN_Y0 - 4;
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
          <planeGeometry args={[C.SCREEN_W - 20, C.SCREEN_D - 20]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <mesh material={m.facade} position={[facadeX, DRAWER_OPEN_Y0 + 2 + facadeH / 2, 0]}>
          <boxGeometry args={[C.DRAWER_FACADE_T, facadeH, DRAWER_OPEN_Z - 6]} />
        </mesh>
        <mesh material={m.handle} position={[facadeX + C.DRAWER_FACADE_T / 2 - 5, DRAWER_OPEN_Y0 + 2 + facadeH / 2, 0]}>
          <boxGeometry args={[12, Math.min(30, facadeH * 0.4), 260]} />
        </mesh>
      </group>
    </group>
  );
}
