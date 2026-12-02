import * as THREE from "three";
import { octCutOffset } from "./constants";

export type Pt = [number, number];
export type Oct = { w: number; d: number; cut: number };

/** Décale un octogone de `d` mm vers l'extérieur (négatif = vers l'intérieur) */
export function offsetOct(o: Oct, d: number): Oct {
  return { w: o.w + 2 * d, d: o.d + 2 * d, cut: octCutOffset(o.cut, d) };
}

/** 8 sommets de l'octogone (a = demi-largeur sur le 1er axe, b = demi-profondeur sur le 2e) */
export function octPoints({ w, d, cut }: Oct): Pt[] {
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

export function rectPoints(w: number, h: number, cx = 0, cy = 0): Pt[] {
  return [
    [cx + w / 2, cy - h / 2],
    [cx + w / 2, cy + h / 2],
    [cx - w / 2, cy + h / 2],
    [cx - w / 2, cy - h / 2],
  ];
}

function fillPath<T extends THREE.Path>(path: T, pts: Pt[], flipY: boolean): T {
  pts.forEach(([x, y], i) => {
    const yy = flipY ? -y : y;
    if (i === 0) path.moveTo(x, yy);
    else path.lineTo(x, yy);
  });
  path.closePath();
  return path;
}

/**
 * Plaque horizontale (plan XZ) d'épaisseur h, de y = 0 à y = h.
 * `outline` et `holes` sont donnés en (x, z).
 */
export function flatPlate(outline: Pt[], holes: Pt[][], h: number): THREE.BufferGeometry {
  const shape = fillPath(new THREE.Shape(), outline, true);
  holes.forEach((hole) => shape.holes.push(fillPath(new THREE.Path(), hole, true)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

/**
 * Plaque verticale (plan XY) d'épaisseur t, de z = -t à z = 0.
 * `outline` et `holes` sont donnés en (x, y).
 */
export function wallPlate(outline: Pt[], holes: Pt[][], t: number): THREE.BufferGeometry {
  const shape = fillPath(new THREE.Shape(), outline, false);
  holes.forEach((hole) => shape.holes.push(fillPath(new THREE.Path(), hole, false)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t);
  return g;
}

export const octSlab = (o: Oct, h: number) => flatPlate(octPoints(o), [], h);
export const octRing = (outer: Oct, inner: Oct, h: number) => flatPlate(octPoints(outer), [octPoints(inner)], h);

export type Edge = { index: number; mid: Pt; length: number; rotY: number; normal: Pt; diagonal: boolean };

export function octEdges(o: Oct): Edge[] {
  const pts = octPoints(o);
  return pts.map((p1, i) => {
    const p2 = pts[(i + 1) % pts.length];
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const length = Math.hypot(dx, dz);
    const mid: Pt = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    let normal: Pt = [dz / length, -dx / length];
    if (normal[0] * mid[0] + normal[1] * mid[1] < 0) normal = [-normal[0], -normal[1]];
    return { index: i, mid, length, rotY: -Math.atan2(dz, dx), normal, diagonal: i % 2 === 1 };
  });
}

/** Tube (ruban LED) le long d'une polyligne 3D */
export function polylineTube(points: [number, number, number][], radius: number, closed = false): THREE.BufferGeometry {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const v = points.map((p) => new THREE.Vector3(...p));
  const n = closed ? v.length : v.length - 1;
  for (let i = 0; i < n; i++) path.add(new THREE.LineCurve3(v[i], v[(i + 1) % v.length]));
  return new THREE.TubeGeometry(path, Math.max(8, n * 6), radius, 6, false);
}

/** Découpe ondulée des portes : x = f(y) */
export function doorSeam(y: number, h: number, amp: number): number {
  return -amp * Math.tanh((y - h * 0.5) / (h * 0.09));
}
