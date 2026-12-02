// Plan du restaurant : zones praticables et obstacles (utilisé par la promenade et le plan miniature)
import * as C from "./constants";

export const F = C.FACADE_Z; // plan des façades
export const CLAD = 60; // épaisseur du parement des façades
export const Y_TOP = C.RESTO_H; // plafond du restaurant (sol du restaurant = plancher de la cabine)

export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Circle = { x: number; z: number; r: number };

export const LOBBY: Rect = { x0: -C.LOBBY_W / 2, x1: C.LOBBY_W / 2, z0: F + CLAD, z1: F + C.LOBBY_D };
export const DINING: Rect = { x0: -C.DINING_W / 2, x1: C.DINING_W / 2, z0: -F - C.DINING_D, z1: -F - CLAD };
export const CABIN: Rect = { x0: -C.CABIN_W / 2, x1: C.CABIN_W / 2, z0: -C.CABIN_D / 2, z1: C.CABIN_D / 2 };

// Tables rondes de la salle spatiale (allée centrale libre devant la porte B)
export const TABLES: Circle[] = [];
for (const x of [-4950, -2650, 2650, 4950])
  for (const z of [-F - 2600, -F - 5000, -F - 7400]) TABLES.push({ x, z, r: 500 });
for (const x of [-1300, 1300]) TABLES.push({ x, z: -F - 8600, r: 500 });

// Mobilier du hall
export const DESK: Rect = { x0: -3900, x1: -2500, z0: F + 3600, z1: F + 4300 };
export const BAR: Rect = { x0: C.DINING_W / 2 - 850, x1: C.DINING_W / 2 - 400, z0: -F - 9000, z1: -F - 2400 };
export const PLANTS: Circle[] = [
  { x: -C.LOBBY_W / 2 + 500, z: F + 600, r: 300 },
  { x: C.LOBBY_W / 2 - 500, z: F + 600, r: 300 },
  { x: -C.LOBBY_W / 2 + 500, z: F + C.LOBBY_D - 600, r: 300 },
  { x: C.LOBBY_W / 2 - 500, z: F + C.LOBBY_D - 600, r: 300 },
];
export const BENCH: Rect = { x0: 2600, x1: 4200, z0: F + 4200, z1: F + 4700 };

/** Hauteur du sol : le restaurant est au niveau du plancher de la cabine (cadre de base encastré) */
export function floorHeight(_x: number, _z: number): number {
  return 0;
}

const inRect = (r: Rect, x: number, z: number, m: number) => x >= r.x0 + m && x <= r.x1 - m && z >= r.z0 + m && z <= r.z1 - m;
const hitRect = (r: Rect, x: number, z: number, m: number) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const hitCircle = (c: Circle, x: number, z: number, m: number) => Math.hypot(x - c.x, z - c.z) < c.r + m;

/** Le visiteur peut-il se tenir ici ? */
export function canStand(x: number, z: number, doorA: boolean, doorB: boolean): boolean {
  const r = C.PLAYER_RADIUS;
  const halfDoor = C.DOOR_W / 2 - r;
  let ok =
    inRect(LOBBY, x, z, r) ||
    inRect(DINING, x, z, r) ||
    inRect(CABIN, x, z, r) ||
    (doorA && Math.abs(x) <= halfDoor && z >= C.CABIN_D / 2 - r - 1 && z <= F + CLAD + r + 1) ||
    (doorB && Math.abs(x) <= halfDoor && z <= -C.CABIN_D / 2 + r + 1 && z >= -F - CLAD - r - 1);
  if (!ok) return false;
  // colonnes d'enceintes dans les coins de la cabine
  if (inRect(CABIN, x, z, 0)) {
    const dx = C.CABIN_W / 2 - Math.abs(x);
    const dz = C.CABIN_D / 2 - Math.abs(z);
    if (dx + dz < C.SPEAKER_LEG + r * Math.SQRT2) ok = false;
  }
  if (TABLES.some((t) => hitCircle(t, x, z, r + 300))) return false;
  if (PLANTS.some((p) => hitCircle(p, x, z, r))) return false;
  if ([DESK, BAR, BENCH].some((b) => hitRect(b, x, z, r))) return false;
  return ok;
}
