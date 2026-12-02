"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, PointerLockControls } from "@react-three/drei";
import * as THREE from "three";
import * as C from "./constants";
import { F, canStand, floorHeight } from "./plan";
import { FX } from "./fx";

const EYE = 1620;

/* ═════════ Promenade libre : ZQSD / WASD / flèches + souris ═════════ */
export function WalkControls({
  enabled,
  doorA,
  doorB,
  onToggleDoor,
}: {
  enabled: boolean;
  doorA: boolean;
  doorB: boolean;
  onToggleDoor: (door: "A" | "B") => void;
}) {
  const camera = useThree((s) => s.camera);
  const keys = useRef<Record<string, boolean>>({});
  const state = useRef({ doorA, doorB, onToggleDoor, enabled });
  state.current = { doorA, doorB, onToggleDoor, enabled };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === "KeyE" && state.current.enabled) {
        const p = camera.position;
        if (Math.abs(p.x) < 2000 && Math.abs(p.z) < F + 2500) state.current.onToggleDoor(p.z >= 0 ? "A" : "B");
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [camera]);

  const fwd = useRef(new THREE.Vector3());
  useFrame((_, dtRaw) => {
    if (!enabled) return;
    const dt = Math.min(dtRaw, 0.05);
    const k = keys.current;
    let f = 0;
    let s = 0;
    if (k.KeyW || k.ArrowUp) f += 1;
    if (k.KeyS || k.ArrowDown) f -= 1;
    if (k.KeyD || k.ArrowRight) s += 1;
    if (k.KeyA || k.ArrowLeft) s -= 1;
    const p = camera.position;
    if (f !== 0 || s !== 0) {
      camera.getWorldDirection(fwd.current);
      fwd.current.y = 0;
      fwd.current.normalize();
      const rx = -fwd.current.z;
      const rz = fwd.current.x;
      const len = Math.hypot(f, s);
      const speed = C.WALK_SPEED * (k.ShiftLeft || k.ShiftRight ? C.RUN_FACTOR : 1) * dt;
      const dx = ((fwd.current.x * f + rx * s) / len) * speed;
      const dz = ((fwd.current.z * f + rz * s) / len) * speed;
      const { doorA: a, doorB: b } = state.current;
      if (canStand(p.x + dx, p.z + dz, a, b)) {
        p.x += dx;
        p.z += dz;
      } else if (canStand(p.x + dx, p.z, a, b)) p.x += dx;
      else if (canStand(p.x, p.z + dz, a, b)) p.z += dz;
    }
    const target = floorHeight(p.x, p.z) + EYE;
    p.y += (target - p.y) * Math.min(1, dt * 10);
  });

  return enabled ? <PointerLockControls selector="#scene canvas" /> : null;
}

/** Position du visiteur pour le plan miniature */
export function CamTracker() {
  const camera = useThree((s) => s.camera);
  const dir = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    FX.ride += (FX.rideTarget - FX.ride) * Math.min(1, dt * 1.5);
    camera.getWorldDirection(dir.current);
    FX.cam.x = camera.position.x;
    FX.cam.z = camera.position.z;
    FX.cam.yaw = Math.atan2(dir.current.x, dir.current.z);
  });
  return null;
}

/* ═════════ Visite guidée : trajet caméra + événements ═════════ */
type V3 = [number, number, number];
type Key = { t: number; pos: V3; look: V3 };
const HD = C.CABIN_D / 2;
const YL = EYE; // œil (sol du restaurant = plancher cabine)

export const TOUR_KEYS: Key[] = [
  { t: 0, pos: [2600, 2600, F + 6000], look: [0, 1200, F] },
  { t: 5, pos: [0, YL, F + 3600], look: [0, 1300, F] },
  { t: 9, pos: [0, YL + 40, F + 2200], look: [0, 1350, 0] },
  { t: 12, pos: [0, EYE, F - 200], look: [0, 1450, -HD] },
  { t: 15, pos: [0, EYE, 200], look: [0, 1450, -HD] },
  { t: 17, pos: [0, EYE, -150], look: [0, 1350, HD] },
  { t: 20, pos: [-300, EYE, -100], look: [C.CABIN_W / 2, C.WALL_WIN_Y, 0] },
  { t: 24, pos: [-300, EYE, 0], look: [C.CABIN_W / 2, C.WALL_WIN_Y, 0] },
  { t: 27, pos: [0, 1500, 0], look: [0, 3600, -250] },
  { t: 31, pos: [0, 1500, 0], look: [0, 3600, -250] },
  { t: 34, pos: [0, EYE, 0], look: [0, -300, 180] },
  { t: 37, pos: [0, EYE, 0], look: [0, -300, 180] },
  { t: 40, pos: [300, EYE, 0], look: [-C.CABIN_W / 2, C.HOLO_Y, 0] },
  { t: 43, pos: [300, EYE, 0], look: [-C.CABIN_W / 2, C.HOLO_Y, 0] },
  { t: 46, pos: [0, EYE, 400], look: [0, 1450, -HD] },
  { t: 50, pos: [0, EYE, 200], look: [0, 1450, -HD - 1000] },
  { t: 55, pos: [0, YL + 40, -F - 2400], look: [0, 1200, -F - 7000] },
  { t: 61, pos: [2500, 3000, -F - 4000], look: [0, 600, -F - 8000] },
];

export type TourEvent =
  | { t: number; kind: "text"; text: string }
  | { t: number; kind: "door"; door: "A" | "B"; open: boolean }
  | { t: number; kind: "ride"; on: boolean };

export const TOUR_EVENTS: TourEvent[] = [
  { t: 0.5, kind: "text", text: "Restaurant D82 — le hall d'entrée" },
  { t: 6, kind: "text", text: "Sentir l'impossible." },
  { t: 8, kind: "door", door: "A", open: true },
  { t: 15.5, kind: "door", door: "A", open: false },
  { t: 17, kind: "text", text: "Fermez les yeux. Décollez." },
  { t: 19, kind: "ride", on: true },
  { t: 21, kind: "text", text: "Laissez votre corps traverser l'infini…" },
  { t: 28, kind: "text", text: "…pendant que vos sens explosent de sensations." },
  { t: 35, kind: "text", text: "Sous vos pieds : le puits — le sol vibre, l'écran reste immobile." },
  { t: 41, kind: "text", text: "Face à l'écran : l'hologramme." },
  { t: 45, kind: "ride", on: false },
  { t: 45.5, kind: "text", text: "D82 n'est pas une cabine. C'est une porte vers l'extraordinaire." },
  { t: 48, kind: "door", door: "B", open: true },
  { t: 54, kind: "text", text: "Bienvenue à bord." },
];
export const TOUR_LENGTH = TOUR_KEYS[TOUR_KEYS.length - 1].t + 1;

function cr(p0: number, p1: number, p2: number, p3: number, u: number) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
function sample(keys: Key[], t: number, field: "pos" | "look"): V3 {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
  const a = keys[Math.max(0, i - 1)][field];
  const b = keys[i][field];
  const c = keys[i + 1][field];
  const d = keys[Math.min(keys.length - 1, i + 2)][field];
  const span = keys[i + 1].t - keys[i].t;
  const u = Math.min(1, Math.max(0, (t - keys[i].t) / span));
  return [cr(a[0], b[0], c[0], d[0], u), cr(a[1], b[1], c[1], d[1], u), cr(a[2], b[2], c[2], d[2], u)];
}

export function TourController({
  active,
  onEvent,
  onEnd,
}: {
  active: boolean;
  onEvent: (e: TourEvent) => void;
  onEnd: () => void;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const start = useRef<number | null>(null);
  const last = useRef(-1);
  const cb = useRef({ onEvent, onEnd });
  cb.current = { onEvent, onEnd };

  useFrame(({ clock }) => {
    if (!active) {
      start.current = null;
      return;
    }
    if (start.current === null) {
      start.current = clock.elapsedTime;
      last.current = -1;
      camera.fov = 65;
      camera.updateProjectionMatrix();
    }
    const t = clock.elapsedTime - start.current;
    const pos = sample(TOUR_KEYS, t, "pos");
    const look = sample(TOUR_KEYS, t, "look");
    camera.position.set(...pos);
    camera.lookAt(...look);
    for (const e of TOUR_EVENTS) if (e.t > last.current && e.t <= t) cb.current.onEvent(e);
    last.current = t;
    if (t >= TOUR_LENGTH) cb.current.onEnd();
  });
  return null;
}

/* ═════════ Points d'information ═════════ */
export type Info = { id: string; title: string; text: string; pos: V3 };

export const INFOS: Info[] = [
  {
    id: "floor",
    title: "Fenêtre au sol",
    text: `Octogone ${C.FLOOR_OCT_W} × ${C.FLOOR_OCT_D} mm, verre feuilleté trempé ${C.FLOOR_GLASS_T} mm praticable et antidérapant, ruban LED affleurant. L'écran est posé juste dessous, sur un tiroir, séparé du plancher par un joint mousse de ${C.FLOOR_FOAM_GAP} mm : le sol vibre, l'écran non.`,
    pos: [600, 120, 300],
  },
  {
    id: "drawer",
    title: "Tiroir de maintenance",
    text: `L'écran du sol repose sur des silentblocs, sur un plateau monté sur ${C.DRAWER_SLIDES} glissières télescopiques à extension totale (≥ ${C.DRAWER_SLIDE_LOAD_KG} kg). Il sort par le côté du cadre de base (170 mm).`,
    pos: [C.DRAWER_SIDE * (C.FRAME_L / 2 + 300), 200, 0],
  },
  {
    id: "vib",
    title: "Plancher vibrant",
    text: `La dalle repose sur des plots élastomères avec ${C.FLOOR_SHAKERS} vibreurs (bass shakers). Joint périphérique de ${C.FLOOR_GAP} mm : les parois, les colonnes et l'écran restent fixes.`,
    pos: [-800, 120, -700],
  },
  {
    id: "wall",
    title: "Écran mural",
    text: `Hublot octogonal ${C.WALL_OCT_W} × ${C.WALL_OCT_H} mm, fût Dibond de ${C.WALL_TUNNEL_DEPTH} mm (LED, dernier tiers en feutrine noire), TV OLED 77" sur chariot à roulettes, découplée par un joint mousse.`,
    pos: [C.CABIN_W / 2 - 120, C.WALL_WIN_Y + 600, 0],
  },
  {
    id: "ceil",
    title: "Écran au plafond",
    text: `Même octogone que le sol (${C.FLOOR_OCT_W} × ${C.FLOOR_OCT_D} mm), fût de ${C.CEIL_TUNNEL_DEPTH} mm vers le haut, écran posé sur un portique au-dessus de la cabine.`,
    pos: [0, C.CABIN_H - 150, 500],
  },
  {
    id: "holo",
    title: "Hologramme",
    text: "Niche lumineuse dans la paroi opposée à l'écran mural, avec un projecteur et une vitre holographique.",
    pos: [-C.CABIN_W / 2 + 120, C.HOLO_Y + C.HOLO_H / 2 + 120, 0],
  },
  {
    id: "spk",
    title: "Colonnes d'enceintes",
    text: `4 prismes triangulaires du sol au plafond, angle droit dans chaque coin (${C.SPEAKER_LEG} mm le long de chaque paroi). Enceintes derrière la toile de la face à 45°.`,
    pos: [C.CABIN_W / 2 - 160, 1800, C.CABIN_D / 2 - 160],
  },
  {
    id: "doors",
    title: "Portes coulissantes A et B",
    text: `Deux portes de ${C.DOOR_W} × ${C.DOOR_H} mm à 2 vantaux, découpe ondulée et contour LED. A : depuis le hall (monde réel). B : vers la salle spatiale.`,
    pos: [0, C.DOOR_H + 250, F + 80],
  },
];

export function InfoMarkers({ onSelect }: { onSelect: (i: Info) => void }) {
  return (
    <group>
      {INFOS.map((i) => (
        <Html key={i.id} position={i.pos} center zIndexRange={[20, 0]}>
          <button className="info-dot" onClick={() => onSelect(i)} title={i.title}>
            i
          </button>
        </Html>
      ))}
    </group>
  );
}
