"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { octEdges, octRing, octSlab, offsetOct, type Oct } from "./geometry";
import type { Materials } from "./materials";

/**
 * Hublot octogonal + fût (tunnel) — « technologie octogone » commune au sol,
 * au plafond et à la paroi.
 * Repère local : face intérieure de la cabine en y = 0, le fût part vers +y,
 * l'ouverture est dans le plan XZ.
 */
export type PortalProps = {
  m: Materials;
  oct: Oct;
  frame: number; // largeur du cadre
  panelT: number; // épaisseur du plancher / plafond / paroi traversé(e)
  glassT: number;
  rebate?: number;
  gasket?: number;
  depth: number; // longueur du fût
  feltRatio?: number;
  foam?: number; // joint mousse en bout de fût
  ledW?: number;
  barW?: number; // réglettes LED sur les pans diagonaux
  bevel?: number; // cadre biseauté décoratif côté cabine (0 = affleurant)
  mullion?: number; // traverse centrale
  wallT?: number; // épaisseur Dibond
};

export function OctPortal({
  m,
  oct,
  frame,
  panelT,
  glassT,
  rebate = 15,
  gasket = 3,
  depth,
  feltRatio = 1 / 3,
  foam = 10,
  ledW = 8,
  barW = 20,
  bevel = 0,
  mullion = 0,
  wallT = 3,
}: PortalProps) {
  const g = useMemo(() => {
    const frameOut = offsetOct(oct, frame);
    const rebateIn = offsetOct(oct, -rebate);
    const ledgeH = Math.max(1, panelT - glassT - gasket);
    const bevelOut = offsetOct(oct, frame + bevel * 1.2);
    const ledMid = bevel > 0 ? frame + bevel * 0.6 : frame / 2;
    return {
      frame: octRing(frameOut, oct, panelT),
      bevel: bevel > 0 ? octRing(bevelOut, offsetOct(oct, -4), bevel * 0.35) : null,
      led: octRing(offsetOct(oct, ledMid + ledW / 2), offsetOct(oct, ledMid - ledW / 2), 1.5),
      ledge: octRing(oct, rebateIn, ledgeH),
      ledgeH,
      gasket: octRing(oct, rebateIn, gasket),
      glass: octSlab(oct, glassT),
      foam: octRing(offsetOct(oct, wallT + 6), offsetOct(oct, -6), foam),
      edges: octEdges(oct),
    };
  }, [oct, frame, panelT, glassT, rebate, gasket, foam, ledW, bevel, wallT]);

  const feltH = Math.max(0, depth * feltRatio);
  const dibondH = depth - feltH;
  const bevelH = bevel * 0.35;

  return (
    <group>
      {/* Cadre traversant */}
      <mesh geometry={g.frame} material={m.frame} />
      {/* Cadre biseauté décoratif (côté cabine) */}
      {g.bevel && <mesh geometry={g.bevel} material={m.trim} position={[0, -bevelH, 0]} />}
      {/* Ruban LED sur tout le pourtour */}
      <mesh geometry={g.led} material={m.led} position={[0, -bevelH - 1.2, 0]} />
      {/* Vitre affleurante, feuillure et joint néoprène */}
      <mesh geometry={g.glass} material={m.glass} renderOrder={2} />
      <mesh geometry={g.gasket} material={m.neoprene} position={[0, glassT, 0]} />
      <mesh geometry={g.ledge} material={m.frame} position={[0, glassT + gasket, 0]} />
      {mullion > 0 && (
        <mesh material={m.trim} position={[0, panelT / 2 - 1, 0]}>
          <boxGeometry args={[mullion, panelT + 2, oct.d]} />
        </mesh>
      )}

      {/* Fût octogonal en Dibond (absent si depth = 0, ex. écran du sol) */}
      {depth > 0 && g.edges.map((e) => {
        const px = e.mid[0] + (e.normal[0] * wallT) / 2;
        const pz = e.mid[1] + (e.normal[1] * wallT) / 2;
        const len = e.length + wallT;
        return (
          <group key={e.index} position={[px, 0, pz]} rotation={[0, e.rotY, 0]}>
            <mesh material={m.dibond} position={[0, panelT + dibondH / 2, 0]}>
              <boxGeometry args={[len, dibondH, wallT]} />
            </mesh>
            {/* Dernier tiers en feutrine noire mate */}
            <mesh material={m.felt} position={[0, panelT + dibondH + feltH / 2, 0]}>
              <boxGeometry args={[len, feltH, wallT + 0.5]} />
            </mesh>
            {/* Réglettes LED sur les pans diagonaux */}
            {e.diagonal && barW > 0 && (
              <mesh material={m.led} position={[0, panelT + dibondH / 2, 0]}>
                <boxGeometry args={[barW, Math.max(10, dibondH - 60), wallT + 8]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* Joint mousse en bout de fût */}
      <mesh geometry={g.foam} material={m.foam} position={[0, panelT + depth, 0]} />
    </group>
  );
}

/**
 * Écran plat dans le repère du portail : la dalle commence en y = y0,
 * l'image regarde vers la cabine (-y).
 */
export function ScreenPanel({
  m,
  w,
  d,
  t,
  y0,
  tex,
}: {
  m: Materials;
  w: number;
  d: number;
  t: number;
  y0: number;
  tex: THREE.Texture;
}) {
  return (
    <group>
      <mesh material={m.bezel} position={[0, y0 + t / 2, 0]}>
        <boxGeometry args={[w, t, d]} />
      </mesh>
      <mesh position={[0, y0 - 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 20, d - 20]} />
        <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
