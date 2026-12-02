"use client";

// Tout le code 3D de la maquette. Les cotes sont dans app/constants.ts

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Grid, GizmoHelper, GizmoViewport, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import * as C from "./constants";
import { octCutOffset } from "./constants";

// ═════════ materials.ts ═════════
/** Matériaux partagés de la maquette (créés une seule fois) */
export function createMaterials() {
  const std = (p: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...p });

  return {
    floor: std({ color: "#3a3d42", roughness: 0.85, metalness: 0.05 }),
    frame: std({ color: "#c9ced4", roughness: 0.3, metalness: 0.9 }), // inox brossé
    led: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#ffffff",
      emissiveIntensity: 2.5,
      toneMapped: false,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: "#bfe6f2",
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    neoprene: std({ color: "#111214", roughness: 0.95 }),
    dibond: std({ color: "#e4e6e9", roughness: 0.45, metalness: 0.3 }),
    felt: std({ color: "#050505", roughness: 1 }),
    foam: std({ color: "#0b0b0c", roughness: 1 }),
    bezel: std({ color: "#121316", roughness: 0.5, metalness: 0.3 }),
    plate: std({ color: "#8d949c", roughness: 0.45, metalness: 0.75 }), // tôle acier
    rubber: std({ color: "#1b1b1b", roughness: 0.9 }),
    slideFixed: std({ color: "#a8aeb5", roughness: 0.35, metalness: 0.85 }),
    slideMoving: std({ color: "#d2d6db", roughness: 0.3, metalness: 0.9 }),
    stop: std({ color: "#d23a2a", roughness: 0.6 }),
    facade: std({ color: "#4a4f57", roughness: 0.6, metalness: 0.2 }),
    handle: std({ color: "#0f1012", roughness: 0.7 }),
    subfloor: new THREE.MeshStandardMaterial({
      color: "#9aa3ad",
      roughness: 0.8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    subfloorBase: std({ color: "#6f757d", roughness: 0.9 }),
    cabinWall: new THREE.MeshStandardMaterial({
      color: "#d8dde3",
      roughness: 0.6,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

// ═════════ octagon.ts ═════════
export type Oct = { w: number; d: number; cut: number };

/** Décale un octogone de `d` mm vers l'extérieur (négatif = vers l'intérieur) */
export function offsetOct(o: Oct, d: number): Oct {
  return { w: o.w + 2 * d, d: o.d + 2 * d, cut: octCutOffset(o.cut, d) };
}

/**
 * Les 8 sommets de l'octogone dans le plan (x, z), sens trigonométrique.
 * Arêtes : 0 petit côté +X, 1 pan, 2 grand côté +Z, 3 pan,
 *          4 petit côté -X, 5 pan, 6 grand côté -Z, 7 pan.
 */
export function octPoints({ w, d, cut }: Oct): [number, number][] {
  const a = w / 2;
  const b = d / 2;
  return [
    [a, -b + cut],
    [a, b - cut],
    [a - cut, b],
    [-a + cut, b],
    [-a, b - cut],
    [-a, -b + cut],
    [-a + cut, -b],
    [a - cut, -b],
  ];
}

function toPath<T extends THREE.Path>(path: T, pts: [number, number][]): T {
  // Le Shape est dessiné dans le plan XY puis tourné de -90° autour de X :
  // y du Shape → -z du monde. On passe donc -z pour retomber juste.
  pts.forEach(([x, z], i) => (i === 0 ? path.moveTo(x, -z) : path.lineTo(x, -z)));
  path.closePath();
  return path;
}

/** Plaque octogonale pleine d'épaisseur `h`, de y = 0 à y = h */
export function octSlab(o: Oct, h: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(toPath(new THREE.Shape(), octPoints(o)), {
    depth: h,
    bevelEnabled: false,
  });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Anneau octogonal (extérieur `outer`, trou `inner`) d'épaisseur `h`, de y = 0 à y = h */
export function octRing(outer: Oct, inner: Oct, h: number): THREE.BufferGeometry {
  const shape = toPath(new THREE.Shape(), octPoints(outer));
  shape.holes.push(toPath(new THREE.Path(), octPoints(inner)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Plaque rectangulaire w × d percée d'un octogone, épaisseur `h`, de y = 0 à y = h */
export function rectWithOctHole(w: number, d: number, hole: Oct, h: number): THREE.BufferGeometry {
  const shape = toPath(new THREE.Shape(), [
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
    [-w / 2, -d / 2],
  ]);
  shape.holes.push(toPath(new THREE.Path(), octPoints(hole)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

export type Edge = {
  index: number;
  mid: [number, number];
  length: number;
  /** rotation autour de Y pour aligner l'axe X local sur l'arête */
  rotY: number;
  /** normale sortante (x, z) */
  normal: [number, number];
  diagonal: boolean;
};

export function octEdges(o: Oct): Edge[] {
  const pts = octPoints(o);
  return pts.map((p1, i) => {
    const p2 = pts[(i + 1) % pts.length];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const length = Math.hypot(dx, dz);
    const mid: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    let normal: [number, number] = [dz / length, -dx / length];
    if (normal[0] * mid[0] + normal[1] * mid[1] < 0) normal = [-normal[0], -normal[1]];
    return { index: i, mid, length, rotY: -Math.atan2(dz, dx), normal, diagonal: i % 2 === 1 };
  });
}

// ═════════ shaftTexture.ts ═════════
/**
 * Texture de l'écran : puits d'ascenseur futuriste vu d'en haut, avec des lumières rouges.
 * Dessinée dans un canvas (aucune image externe à charger).
 */
export function createShaftTexture(ratio: number): THREE.CanvasTexture {
  const W = 1600;
  const H = Math.round(W / ratio);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const cx = W / 2;
  const cy = H / 2;

  // Fond : profondeur qui s'assombrit vers le centre
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
  bg.addColorStop(0, "#000000");
  bg.addColorStop(0.35, "#07080c");
  bg.addColorStop(1, "#1a1d24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Perspective : chaque niveau du puits est un rectangle qui rétrécit vers le centre
  const levels = 22;
  const rect = (k: number) => {
    const s = Math.pow(0.84, k); // facteur d'échelle du niveau k
    return { w: (W - 40) * s, h: (H - 40) * s, s };
  };

  // Parois : bandes de béton / métal entre deux niveaux
  for (let k = 0; k < levels; k++) {
    const r1 = rect(k);
    const r2 = rect(k + 1);
    const shade = Math.round(48 * Math.pow(0.85, k));
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.beginPath();
    ctx.rect(cx - r1.w / 2, cy - r1.h / 2, r1.w, r1.h);
    ctx.rect(cx + r2.w / 2, cy - r2.h / 2, -r2.w, r2.h); // trou (sens inverse)
    ctx.fill("evenodd");
  }

  // Lignes de niveau (dalles / poutres de palier)
  for (let k = 0; k <= levels; k++) {
    const r = rect(k);
    ctx.strokeStyle = `rgba(150,160,175,${0.55 * Math.pow(0.88, k)})`;
    ctx.lineWidth = Math.max(0.5, 4 * r.s);
    ctx.strokeRect(cx - r.w / 2, cy - r.h / 2, r.w, r.h);
  }

  // Rails de guidage et câbles qui plongent vers le point de fuite
  ctx.strokeStyle = "rgba(170,180,195,0.45)";
  ctx.lineWidth = 3;
  const r0 = rect(0);
  const rails: [number, number][] = [
    [-0.18, -0.5], [0.18, -0.5], [-0.18, 0.5], [0.18, 0.5],
    [-0.5, -0.2], [-0.5, 0.2], [0.5, -0.2], [0.5, 0.2],
  ];
  for (const [fx, fy] of rails) {
    ctx.beginPath();
    ctx.moveTo(cx + fx * r0.w, cy + fy * r0.h);
    ctx.lineTo(cx + fx * r0.w * 0.02, cy + fy * r0.h * 0.02);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(90,95,105,0.8)";
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 14, cy - r0.h * 0.08);
    ctx.lineTo(cx + i * 1.5, cy);
    ctx.stroke();
  }

  // Lumières rouges à chaque niveau (coins + milieux), avec halo
  for (let k = 1; k < levels; k++) {
    const r = rect(k);
    const size = Math.max(1.2, 11 * r.s);
    const alpha = Math.max(0.15, Math.pow(0.9, k));
    const spots: [number, number][] = [
      [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5],
      [0, -0.5], [0, 0.5], [-0.5, 0], [0.5, 0],
    ];
    for (const [fx, fy] of spots) {
      if (k % 2 === 0 && (fx === 0 || fy === 0)) continue;
      const x = cx + fx * r.w;
      const y = cy + fy * r.h;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 5);
      halo.addColorStop(0, `rgba(255,40,30,${0.55 * alpha})`);
      halo.addColorStop(1, "rgba(255,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
      ctx.fillStyle = `rgba(255,${120 + 60 * alpha},${110 + 40 * alpha},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lueur rouge très au fond
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
  glow.addColorStop(0, "rgba(255,30,20,0.35)");
  glow.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 70, cy - 70, 140, 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ═════════ Cabin.tsx ═════════
/** Cabine PROVISOIRE (parois translucides) — à remplacer par les sections 1 à 6 */
function Cabin({ m }: { m: Materials }) {
  const wt = C.CABIN_WALL;
  const h = C.CABIN_H;
  const xSide = C.CABIN_W / 2 + wt / 2;
  const zSide = C.CABIN_D / 2 + wt / 2;
  return (
    <group>
      <mesh material={m.cabinWall} position={[-xSide, h / 2, 0]}>
        <boxGeometry args={[wt, h, C.CABIN_D + 2 * wt]} />
      </mesh>
      <mesh material={m.cabinWall} position={[xSide, h / 2, 0]}>
        <boxGeometry args={[wt, h, C.CABIN_D + 2 * wt]} />
      </mesh>
      <mesh material={m.cabinWall} position={[0, h / 2, -zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
      <mesh material={m.cabinWall} position={[0, h / 2, zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
    </group>
  );
}

// ═════════ FloorWindow.tsx ═════════
// Octogones de référence
const OPENING: Oct = { w: C.FLOOR_OCT_W, d: C.FLOOR_OCT_D, cut: C.FLOOR_OCT_CUT };
const FRAME_OUT: Oct = offsetOct(OPENING, C.FLOOR_FRAME);

// Encombrement des glissières de chaque côté du plateau
const SLIDES_PER_SIDE = C.DRAWER_SLIDES >= 4 ? 2 : 1;
const SLIDE_ZONE = SLIDES_PER_SIDE * (C.DRAWER_SLIDE_T + 4) + 2;
// Ouverture dans le côté +X du soubassement (passage du tiroir)
const OPEN_Z = C.DRAWER_PLATE_D + 2 * SLIDE_ZONE + 20;
const OPEN_Y_BOTTOM = C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T + 2;
const OPEN_Y_TOP = C.Y_SCREEN_TOP + 4;
const DRAWER_X_CENTER = (C.DRAWER_X_MIN + C.DRAWER_X_MAX) / 2;
const SUB_W = C.CABIN_W + 2 * C.CABIN_WALL;
const SUB_D = C.CABIN_D + 2 * C.CABIN_WALL;

type Props = {
  m: Materials;
  showFloor: boolean;
  showSubfloor: boolean;
  showTunnel: boolean;
  drawerOpen: boolean;
  section: boolean;
};

function FloorWindow({ m, showFloor, showSubfloor, showTunnel, drawerOpen, section }: Props) {
  return (
    <group>
      {showFloor && <Floor m={m} />}
      {showTunnel && <Tunnel m={m} />}
      {showSubfloor && <Subfloor m={m} />}
      <SlidesFixed m={m} />
      <Drawer m={m} open={drawerOpen} />
      {section && <SectionLabels />}
    </group>
  );
}

/* ───────────── Plancher, cadre, LED, vitre ───────────── */
function Floor({ m }: { m: Materials }) {
  const geo = useMemo(() => {
    const ledIn = offsetOct(OPENING, (C.FLOOR_FRAME - C.FLOOR_LED_WIDTH) / 2);
    const ledOut = offsetOct(OPENING, (C.FLOOR_FRAME + C.FLOOR_LED_WIDTH) / 2);
    const rebateIn = offsetOct(OPENING, -C.FLOOR_REBATE);
    const ledgeH = C.FLOOR_THICKNESS - C.FLOOR_GLASS_T - C.FLOOR_GASKET;
    return {
      slab: rectWithOctHole(C.CABIN_W, C.CABIN_D, FRAME_OUT, C.FLOOR_THICKNESS),
      frame: octRing(FRAME_OUT, OPENING, C.FLOOR_THICKNESS - 0.5),
      led: octRing(ledOut, ledIn, 1),
      ledge: octRing(OPENING, rebateIn, ledgeH),
      ledgeH,
      gasket: octRing(OPENING, rebateIn, C.FLOOR_GASKET),
      glass: octSlab(OPENING, C.FLOOR_GLASS_T),
    };
  }, []);

  return (
    <group>
      {/* Plancher de la cabine percé de l'octogone */}
      <mesh geometry={geo.slab} material={m.floor} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
      {/* Cadre (FLOOR_FRAME) */}
      <mesh geometry={geo.frame} material={m.frame} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
      {/* Ruban LED blanc affleurant sur tout le pourtour */}
      <mesh geometry={geo.led} material={m.led} position={[0, -0.6, 0]} />
      {/* Feuillure (appui de la vitre) */}
      <mesh geometry={geo.ledge} material={m.frame} position={[0, C.Y_FLOOR_BOTTOM, 0]} />
      {/* Joint néoprène */}
      <mesh geometry={geo.gasket} material={m.neoprene} position={[0, C.Y_FLOOR_BOTTOM + geo.ledgeH, 0]} />
      {/* Vitre feuilletée trempée, à fleur du plancher */}
      <mesh geometry={geo.glass} material={m.glass} position={[0, -C.FLOOR_GLASS_T, 0]} renderOrder={2} />
    </group>
  );
}

/* ───────────── Puits octogonal en Dibond ───────────── */
function Tunnel({ m }: { m: Materials }) {
  const edges = useMemo(() => octEdges(OPENING), []);
  const feltH = C.FLOOR_TUNNEL_DEPTH * C.FLOOR_TUNNEL_FELT_RATIO;
  const dibondH = C.FLOOR_TUNNEL_DEPTH - feltH;
  const t = C.FLOOR_TUNNEL_WALL;

  const foam = useMemo(
    () => octRing(offsetOct(OPENING, t + 6), offsetOct(OPENING, -6), C.FLOOR_FOAM_GAP),
    [t]
  );

  return (
    <group>
      {edges.map((e) => {
        const px = e.mid[0] + (e.normal[0] * t) / 2;
        const pz = e.mid[1] + (e.normal[1] * t) / 2;
        // On allonge légèrement chaque panneau pour fermer les angles
        const len = e.length + t;
        return (
          <group key={e.index} position={[px, 0, pz]} rotation={[0, e.rotY, 0]}>
            {/* Dibond (2/3 haut) */}
            <mesh material={m.dibond} position={[0, C.Y_FLOOR_BOTTOM - dibondH / 2, 0]}>
              <boxGeometry args={[len, dibondH, t]} />
            </mesh>
            {/* Feutrine noire mate (dernier tiers) */}
            <mesh material={m.felt} position={[0, C.Y_TUNNEL_BOTTOM + feltH / 2, 0]}>
              <boxGeometry args={[len, feltH, t + 0.5]} />
            </mesh>
            {/* Réglette LED verticale sur les 4 pans diagonaux */}
            {e.diagonal && (
              <mesh material={m.led} position={[0, C.Y_FLOOR_BOTTOM - dibondH / 2 - 10, 0]}>
                <boxGeometry args={[C.FLOOR_TUNNEL_LED_W, dibondH - 40, t + 8]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* Joint mousse noir 10 mm entre le bas du puits et l'écran */}
      <mesh geometry={foam} material={m.foam} position={[0, C.Y_SCREEN_TOP, 0]} />
    </group>
  );
}

/* ───────────── Soubassement de la cabine ───────────── */
function Subfloor({ m }: { m: Materials }) {
  const h = C.SUBFLOOR_H;
  const yMid = (C.Y_FLOOR_BOTTOM + C.Y_SUBFLOOR_BOTTOM) / 2;
  const wt = C.CABIN_WALL;
  const xSide = C.CABIN_W / 2 + wt / 2;
  const zSide = C.CABIN_D / 2 + wt / 2;
  const yBaseTop = C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T;

  // Côté +X : paroi découpée autour de l'ouverture du tiroir
  const sideZ = (SUB_D - OPEN_Z) / 2;
  const belowH = OPEN_Y_BOTTOM - C.Y_SUBFLOOR_BOTTOM;
  const aboveH = C.Y_FLOOR_BOTTOM - OPEN_Y_TOP;

  return (
    <group>
      {/* Fond */}
      <mesh material={m.subfloorBase} position={[0, C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T / 2, 0]}>
        <boxGeometry args={[SUB_W, C.SUBFLOOR_BASE_T, SUB_D]} />
      </mesh>
      {/* Parois -X, +Z, -Z */}
      <mesh material={m.subfloor} position={[-xSide, yMid, 0]}>
        <boxGeometry args={[wt, h, SUB_D]} />
      </mesh>
      <mesh material={m.subfloor} position={[0, yMid, zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
      <mesh material={m.subfloor} position={[0, yMid, -zSide]}>
        <boxGeometry args={[C.CABIN_W, h, wt]} />
      </mesh>
      {/* Paroi +X avec l'ouverture du tiroir */}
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
      {/* Repère du dessus du fond (pour la lecture) */}
      <Line
        points={[
          [-SUB_W / 2, yBaseTop + 0.5, -SUB_D / 2],
          [SUB_W / 2, yBaseTop + 0.5, -SUB_D / 2],
          [SUB_W / 2, yBaseTop + 0.5, SUB_D / 2],
          [-SUB_W / 2, yBaseTop + 0.5, SUB_D / 2],
          [-SUB_W / 2, yBaseTop + 0.5, -SUB_D / 2],
        ]}
        color="#6f757d"
        lineWidth={1}
      />
    </group>
  );
}

/* ───────────── Glissières : partie fixe (côté soubassement) ───────────── */
function slideZ(side: number, row: number, layer: number) {
  // layer : 0 = membre intérieur (plateau), 1 = intermédiaire, 2 = fixe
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
            {/* Butée de fin de course (fond) */}
            <mesh material={m.stop} position={[C.DRAWER_X_MIN - 9, SLIDE_Y, slideZ(side, row, 1)]}>
              <boxGeometry args={[18, C.DRAWER_SLIDE_H * 0.8, (2 * C.DRAWER_SLIDE_T) / 3]} />
            </mesh>
            {/* Équerres de fixation sur le fond du soubassement */}
            {[0.1, 0.5, 0.9].map((f) => {
              const x = C.DRAWER_X_MIN + f * C.DRAWER_LEN;
              const top = SLIDE_Y - C.DRAWER_SLIDE_H / 2;
              const bottom = C.Y_SUBFLOOR_BOTTOM + C.SUBFLOOR_BASE_T;
              const hh = Math.max(1, top - bottom);
              return (
                <mesh
                  key={f}
                  material={m.slideFixed}
                  position={[x, bottom + hh / 2, slideZ(side, row, 2) + side * t3]}
                >
                  <boxGeometry args={[40, hh, t3 * 2]} />
                </mesh>
              );
            })}
          </group>
        ))
      )}
    </group>
  );
}

/* ───────────── Tiroir mobile : plateau, silentblocs, écran, façade ───────────── */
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

  const tex = useMemo(() => createShaftTexture((C.SCREEN_W - 30) / (C.SCREEN_D - 30)), []);
  const rows = Array.from({ length: SLIDES_PER_SIDE }, (_, i) => i);
  const t3 = C.DRAWER_SLIDE_T / 3;

  // Silentblocs : grille 3 × 2 sous l'écran
  const blocs: [number, number][] = [];
  for (const fx of [-0.4, 0, 0.4]) for (const fz of [-0.38, 0.38]) blocs.push([fx * C.SCREEN_W, fz * C.SCREEN_D]);

  const facadeH = OPEN_Y_TOP - OPEN_Y_BOTTOM - 4;
  const facadeX = C.DRAWER_X_MAX + C.DRAWER_FACADE_T / 2;

  return (
    <group>
      {/* Membres intermédiaires des glissières (mi-course) */}
      <group ref={mid}>
        {[1, -1].flatMap((side) =>
          rows.map((row) => (
            <mesh
              key={`${side}-${row}`}
              material={m.slideMoving}
              position={[DRAWER_X_CENTER, SLIDE_Y, slideZ(side, row, 1)]}
            >
              <boxGeometry args={[C.DRAWER_LEN * 0.96, C.DRAWER_SLIDE_H * 0.85, t3]} />
            </mesh>
          ))
        )}
      </group>

      {/* Partie qui sort entièrement */}
      <group ref={inner}>
        {/* Membres intérieurs des glissières */}
        {[1, -1].flatMap((side) =>
          rows.map((row) => (
            <mesh
              key={`${side}-${row}`}
              material={m.slideMoving}
              position={[DRAWER_X_CENTER, SLIDE_Y, slideZ(side, row, 0)]}
            >
              <boxGeometry args={[C.DRAWER_LEN * 0.92, C.DRAWER_SLIDE_H * 0.7, t3]} />
            </mesh>
          ))
        )}

        {/* Plateau tôle acier / CP */}
        <mesh material={m.plate} position={[DRAWER_X_CENTER, C.Y_PLATE_BOTTOM + C.DRAWER_PLATE_T / 2, 0]}>
          <boxGeometry args={[C.DRAWER_LEN, C.DRAWER_PLATE_T, C.DRAWER_PLATE_D]} />
        </mesh>

        {/* Silentblocs */}
        {blocs.map(([x, z], i) => (
          <mesh key={i} material={m.rubber} position={[x, C.Y_PLATE_TOP + C.DRAWER_SILENTBLOC_H / 2, z]}>
            <cylinderGeometry args={[20, 20, C.DRAWER_SILENTBLOC_H, 20]} />
          </mesh>
        ))}

        {/* Écran à plat, image vers le haut */}
        <mesh material={m.bezel} position={[0, C.Y_SCREEN_BOTTOM + C.SCREEN_T / 2, 0]}>
          <boxGeometry args={[C.SCREEN_W, C.SCREEN_T, C.SCREEN_D]} />
        </mesh>
        <mesh position={[0, C.Y_SCREEN_TOP + 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[C.SCREEN_W - 30, C.SCREEN_D - 30]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>

        {/* Façade du tiroir (affleure le côté du soubassement) */}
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

/* ───────────── Étiquettes de la vue en coupe ───────────── */
function Tag({ position, children }: { position: [number, number, number]; children: React.ReactNode }) {
  return (
    <Html position={position} style={{ pointerEvents: "none" }}>
      <div className="tag">{children}</div>
    </Html>
  );
}

function SectionLabels() {
  const xr = C.FLOOR_OCT_W / 2; // bord +X de l'ouverture
  const feltH = C.FLOOR_TUNNEL_DEPTH * C.FLOOR_TUNNEL_FELT_RATIO;
  const xDim = xr + 120;
  return (
    <group>
      {/* Cote de la vitre */}
      <Line points={[[xDim, 0, 0], [xDim, -C.FLOOR_GLASS_T, 0]]} color="#ff7a1a" lineWidth={2} />
      <Line points={[[xr - 60, 0, 0], [xDim + 20, 0, 0]]} color="#ff7a1a" lineWidth={1} />
      <Line points={[[xr - 60, -C.FLOOR_GLASS_T, 0], [xDim + 20, -C.FLOOR_GLASS_T, 0]]} color="#ff7a1a" lineWidth={1} />
      <Tag position={[xDim + 40, 40, 0]}>
        <strong>Verre feuilleté trempé · {C.FLOOR_GLASS_T} mm</strong>
        <span>praticable, porteur, antidérapant · feuillure + joint néoprène</span>
      </Tag>
      <Tag position={[-xr - 400, 60, 0]}>
        <strong>Cadre {C.FLOOR_FRAME} mm + ruban LED</strong>
        <span>affleurant au sol</span>
      </Tag>
      <Tag position={[xr + 40, C.Y_FLOOR_BOTTOM - 150, 0]}>
        <strong>Puits Dibond · {C.FLOOR_TUNNEL_DEPTH} mm</strong>
        <span>réglettes LED sur les 4 pans diagonaux</span>
      </Tag>
      <Tag position={[xr + 40, C.Y_TUNNEL_BOTTOM + feltH / 2, 0]}>
        <strong>Feutrine noire mate</strong>
        <span>dernier tiers du puits</span>
      </Tag>
      <Tag position={[-xr - 500, C.Y_SCREEN_TOP + 20, 0]}>
        <strong>Joint mousse {C.FLOOR_FOAM_GAP} mm</strong>
        <span>le puits ne touche pas l'écran</span>
      </Tag>
      <Tag position={[-C.SCREEN_W / 2 - 500, C.Y_SCREEN_BOTTOM - 40, 0]}>
        <strong>Écran {C.SCREEN_W} × {C.SCREEN_D}</strong>
        <span>sur silentblocs, plateau acier/CP</span>
      </Tag>
      <Tag position={[C.CABIN_W / 2 + 120, C.Y_PLATE_BOTTOM - 60, 0]}>
        <strong>Tiroir · {C.DRAWER_SLIDES} glissières</strong>
        <span>extension totale · ≥ {C.DRAWER_SLIDE_LOAD_KG} kg · poignée encastrée</span>
      </Tag>
    </group>
  );
}

// ═════════ Scene.tsx ═════════
type View = "general" | "down" | "drawer";

const VIEWS: Record<View, { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
  general: { pos: [3600, 2600, 4200], target: [0, -300, 0], fov: 45 },
  // Caméra à LOOK_DOWN_HEIGHT au-dessus du hublot, orientée vers le bas
  down: { pos: [0, C.LOOK_DOWN_HEIGHT, 0.01], target: [0, C.Y_SCREEN_TOP, 0], fov: 55 },
  drawer: { pos: [C.CABIN_W / 2 + 3400, 600, 2200], target: [C.CABIN_W / 2 + 600, C.Y_PLATE_TOP, 0], fov: 45 },
};

type Controls = { target: THREE.Vector3; update: () => void };

function CameraRig({ view, nonce }: { view: View; nonce: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  useEffect(() => {
    const v = VIEWS[view];
    camera.position.set(...v.pos);
    camera.fov = v.fov;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.set(...v.target);
      controls.update();
    } else {
      camera.lookAt(...v.target);
    }
  }, [view, nonce, camera, controls]);
  return null;
}

/** Vue en coupe : on coupe tout ce qui est devant le plan Z = 0 */
function SectionPlane({ enabled }: { enabled: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.clippingPlanes = enabled ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)] : [];
  }, [enabled, gl]);
  return null;
}

const fmt = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

export default function Scene() {
  const m = useMemo(() => createMaterials(), []);
  const [view, setView] = useState<View>("general");
  const [nonce, setNonce] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showFloor, setShowFloor] = useState(true);
  const [showCabin, setShowCabin] = useState(true);
  const [showSubfloor, setShowSubfloor] = useState(true);
  const [showTunnel, setShowTunnel] = useState(true);
  const [section, setSection] = useState(false);

  const goto = (v: View) => {
    setView(v);
    setNonce((n) => n + 1);
  };

  return (
    <div className="wrap">
      <Canvas camera={{ position: VIEWS.general.pos, fov: 45, near: 5, far: 80000 }} dpr={[1, 2]}>
        <color attach="background" args={["#eef1f4"]} />
        <hemisphereLight args={["#ffffff", "#8899aa", 1.1]} />
        <directionalLight position={[4000, 8000, 3000]} intensity={1.8} />
        <directionalLight position={[-3000, 2000, -4000]} intensity={0.5} />

        {showCabin && <Cabin m={m} />}
        <FloorWindow
          m={m}
          showFloor={showFloor}
          showSubfloor={showSubfloor}
          showTunnel={showTunnel}
          drawerOpen={drawerOpen}
          section={section}
        />

        <Grid
          position={[0, C.Y_SUBFLOOR_BOTTOM - 1, 0]}
          args={[20000, 20000]}
          cellSize={100}
          sectionSize={1000}
          cellColor="#c8cdd3"
          sectionColor="#9aa3ad"
          fadeDistance={18000}
          infiniteGrid
        />

        <OrbitControls makeDefault />
        <CameraRig view={view} nonce={nonce} />
        <SectionPlane enabled={section} />
        <GizmoHelper alignment="bottom-right" margin={[70, 70]}>
          <GizmoViewport labelColor="white" axisHeadScale={0.9} />
        </GizmoHelper>
      </Canvas>

      <aside className="panel">
        <h1>7. Fenêtre virtuelle au sol</h1>
        <p className="sub">Hublot octogonal, puits et écran sur tiroir</p>

        <button className="primary" onClick={() => setDrawerOpen((o) => !o)}>
          {drawerOpen ? "Fermer le tiroir" : "Ouvrir le tiroir"}
        </button>

        <h2>Vues</h2>
        <div className="row">
          <button className={view === "general" ? "on" : ""} onClick={() => goto("general")}>Générale</button>
          <button className={view === "down" ? "on" : ""} onClick={() => goto("down")}>Regard vers le bas</button>
          <button className={view === "drawer" ? "on" : ""} onClick={() => goto("drawer")}>Tiroir</button>
        </div>

        <h2>Afficher</h2>
        <label><input type="checkbox" checked={showFloor} onChange={(e) => setShowFloor(e.target.checked)} /> Plancher</label>
        <label><input type="checkbox" checked={showCabin} onChange={(e) => setShowCabin(e.target.checked)} /> Parois cabine</label>
        <label><input type="checkbox" checked={showSubfloor} onChange={(e) => setShowSubfloor(e.target.checked)} /> Soubassement</label>
        <label><input type="checkbox" checked={showTunnel} onChange={(e) => setShowTunnel(e.target.checked)} /> Puits</label>
        <label><input type="checkbox" checked={section} onChange={(e) => setSection(e.target.checked)} /> Vue en coupe</label>

        <h2>Cotes</h2>
        <ul className="dims">
          <li>Ouverture {fmt(C.FLOOR_OCT_W)} × {fmt(C.FLOOR_OCT_D)}</li>
          <li>Pans 45° {fmt(C.FLOOR_OCT_CUT)} · grands côtés {fmt(C.FLOOR_OCT_LONG)} · petits {fmt(C.FLOOR_OCT_DIAG)}</li>
          <li>Cadre {C.FLOOR_FRAME} → {fmt(C.FLOOR_FRAME_OUT_W)} × {fmt(C.FLOOR_FRAME_OUT_D)} (pans {fmt(C.FLOOR_FRAME_OUT_CUT)})</li>
          <li>Vitre {C.FLOOR_GLASS_T} mm · puits {C.FLOOR_TUNNEL_DEPTH} mm (à confirmer)</li>
        </ul>
        <p className="hint">Clic gauche : tourner · Molette : zoom · Clic droit : déplacer</p>
      </aside>
    </div>
  );
}
