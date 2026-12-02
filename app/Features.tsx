"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import * as C from "./constants";
import { octRing, offsetOct, polylineTube, rectPoints, wallPlate, type Oct } from "./geometry";
import { OctPortal, ScreenPanel } from "./Portal";
import { earthTexture, skyTexture } from "./textures";
import { FLOOR_OCT } from "./FloorSystem";
import { FX } from "./fx";
import type { Materials } from "./materials";

export const WALL_OCT: Oct = { w: C.WALL_OCT_W, d: C.WALL_OCT_H, cut: C.WALL_OCT_CUT };

/* ═════════ Écran au plafond : même octogone que le sol, fût vers le haut ═════════ */
export function CeilingScreen({ m }: { m: Materials }) {
  const tex = useMemo(() => {
    const t = skyTexture((C.SCREEN_W - 20) / (C.SCREEN_D - 20));
    t.center.set(0.5, 0.5);
    return t;
  }, []);
  useFrame((_, dt) => {
    // le ciel tourne lentement, puis s'emballe pendant le trajet
    tex.rotation += Math.min(dt, 0.05) * (0.01 + FX.ride * 0.25);
    const s = 1 - FX.ride * 0.25;
    tex.repeat.set(s, s);
  });
  const y0 = C.CEIL_T + C.CEIL_TUNNEL_DEPTH + C.FLOOR_FOAM_GAP; // dalle de l'écran
  const yTop = y0 + C.CEIL_SCREEN_T;
  const beamY = yTop + 20 + 30; // poutres du portique
  const lx = C.SCREEN_W / 2 + 60;
  const lz = C.SCREEN_D / 2 + 60;
  const legH = beamY + 30 - C.CEIL_T;

  return (
    <group position={[0, C.CABIN_H, 0]}>
      <OctPortal
        m={m}
        oct={FLOOR_OCT}
        frame={C.FLOOR_FRAME}
        panelT={C.CEIL_T}
        glassT={C.CEIL_GLASS_T}
        depth={C.CEIL_TUNNEL_DEPTH}
        feltRatio={C.TUNNEL_FELT_RATIO}
        foam={C.FLOOR_FOAM_GAP}
        ledW={C.FLOOR_LED_WIDTH}
        barW={C.TUNNEL_LED_W}
        bevel={C.CEIL_BEVEL}
        wallT={C.TUNNEL_WALL}
      />
      <ScreenPanel m={m} w={C.SCREEN_W} d={C.SCREEN_D} t={C.CEIL_SCREEN_T} y0={y0} tex={tex} />
      {/* Silentblocs entre l'écran et le portique */}
      {[-0.4, 0.4].flatMap((fx) =>
        [-0.38, 0.38].map((fz) => (
          <mesh key={`${fx}${fz}`} material={m.rubber} position={[fx * C.SCREEN_W, yTop + 10, fz * C.SCREEN_D]}>
            <cylinderGeometry args={[20, 20, 20, 16]} />
          </mesh>
        ))
      )}
      {/* Portique support posé sur le toit */}
      {[1, -1].flatMap((sx) =>
        [1, -1].map((sz) => (
          <mesh key={`${sx}${sz}`} material={m.steel} position={[sx * lx, C.CEIL_T + legH / 2, sz * lz]}>
            <boxGeometry args={[50, legH, 50]} />
          </mesh>
        ))
      )}
      {[1, -1].map((sz) => (
        <mesh key={`bx${sz}`} material={m.steel} position={[0, beamY + 15, sz * lz]}>
          <boxGeometry args={[2 * lx + 50, 50, 50]} />
        </mesh>
      ))}
      {[-0.4, 0.4].map((fx) => (
        <mesh key={`bz${fx}`} material={m.steel} position={[fx * C.SCREEN_W, beamY + 15, 0]}>
          <boxGeometry args={[50, 50, 2 * lz + 50]} />
        </mesh>
      ))}
    </group>
  );
}

/* ═════════ Fenêtre murale : fût octogonal + TV OLED 77" sur chariot ═════════
   Repère : celui du portail (y = vers l'extérieur, z = vers le haut, x = le long de la paroi) */
export function WallWindow({ m }: { m: Materials }) {
  const tex = useMemo(() => earthTexture((C.WALL_TV_W - 20) / (C.WALL_TV_H - 20)), []);
  const drift = useRef(0);
  useFrame((_, dt) => {
    // pendant le trajet, la Terre s'éloigne (l'image glisse vers le bas)
    drift.current += Math.min(dt, 0.05) * FX.ride * 0.04;
    tex.offset.y = Math.min(0.3, drift.current);
    if (FX.ride < 0.02) drift.current *= 0.98;
  });
  const t = C.CABIN_WALL;
  const depth = C.WALL_TUNNEL_DEPTH;
  const y0 = t + depth + C.FLOOR_FOAM_GAP;
  const zGround = C.Y_GROUND - C.WALL_WIN_Y;
  const tunnelBottom = -(C.WALL_OCT_H / 2 + C.TUNNEL_WALL + 35);

  const g = useMemo(() => {
    const outer = offsetOct(WALL_OCT, C.TUNNEL_WALL);
    return {
      bride: octRing(offsetOct(WALL_OCT, C.TUNNEL_WALL + 70), outer, 12),
      cerce: octRing(offsetOct(WALL_OCT, C.TUNNEL_WALL + 35), outer, 18),
    };
  }, []);

  const cerces = [t + depth * 0.25, t + depth * 0.8];
  const legH = tunnelBottom - zGround - 40;

  // Chariot à roulettes
  const cartY = y0 + C.WALL_TV_T + 260;
  const cartBaseZ = zGround + 110;

  return (
    <group position={[0, C.WALL_WIN_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <OctPortal
        m={m}
        oct={WALL_OCT}
        frame={C.WALL_FRAME}
        panelT={t}
        glassT={C.WALL_GLASS_T}
        depth={depth}
        feltRatio={C.TUNNEL_FELT_RATIO}
        foam={C.FLOOR_FOAM_GAP}
        ledW={10}
        barW={C.TUNNEL_LED_W}
        bevel={C.WALL_BEVEL}
        wallT={C.TUNNEL_WALL}
      />
      {/* Bride boulonnée sur la paroi */}
      <mesh geometry={g.bride} material={m.steel} position={[0, t, 0]} />
      {/* 2 cerces en CP */}
      {cerces.map((y) => (
        <mesh key={y} geometry={g.cerce} material={m.plywood} position={[0, y, 0]} />
      ))}
      {/* Berceau à pieds réglables */}
      {cerces.map((y) => (
        <group key={`b${y}`}>
          <mesh material={m.steel} position={[0, y + 9, tunnelBottom - 20]}>
            <boxGeometry args={[520, 60, 40]} />
          </mesh>
          {[-220, 220].map((x) => (
            <group key={x}>
              <mesh material={m.steel} position={[x, y + 9, zGround + 40 + legH / 2]}>
                <boxGeometry args={[50, 50, legH]} />
              </mesh>
              <mesh material={m.rubber} position={[x, y + 9, zGround + 15]}>
                <boxGeometry args={[110, 110, 30]} />
              </mesh>
              <mesh material={m.frame} position={[x, y + 9, zGround + 35]}>
                <boxGeometry args={[20, 20, 20]} />
              </mesh>
            </group>
          ))}
          <mesh material={m.steel} position={[0, y + 9, zGround + 400]}>
            <boxGeometry args={[440, 40, 40]} />
          </mesh>
        </group>
      ))}
      {[-220, 220].map((x) => (
        <mesh key={`l${x}`} material={m.steel} position={[x, (cerces[0] + cerces[1]) / 2 + 9, zGround + 400]}>
          <boxGeometry args={[40, cerces[1] - cerces[0], 40]} />
        </mesh>
      ))}

      {/* TV OLED 77" paysage, face vers la cabine */}
      <ScreenPanel m={m} w={C.WALL_TV_W} d={C.WALL_TV_H} t={C.WALL_TV_T} y0={y0} tex={tex} />
      {/* Capot arrière (électronique et câblage) */}
      <mesh material={m.bezel} position={[0, y0 + C.WALL_TV_T + 25, -60]}>
        <boxGeometry args={[900, 50, 500]} />
      </mesh>
      {/* Chariot à roulettes (structure de l'écran découplée du fût) */}
      <mesh material={m.steel} position={[0, cartY, cartBaseZ]}>
        <boxGeometry args={[900, 560, 40]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh
            key={`${sx}${sy}`}
            material={m.rubber}
            position={[sx * 390, cartY + sy * 220, zGround + 50]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[50, 50, 40, 20]} />
          </mesh>
        ))
      )}
      {[-300, 300].map((x) => (
        <mesh key={`u${x}`} material={m.steel} position={[x, y0 + C.WALL_TV_T + 70, (cartBaseZ + 200) / 2]}>
          <boxGeometry args={[60, 60, 200 - cartBaseZ]} />
        </mesh>
      ))}
      {[-300, 300].map((x) => (
        <mesh key={`h${x}`} material={m.steel} position={[x, (y0 + C.WALL_TV_T + 70 + cartY) / 2, cartBaseZ + 30]}>
          <boxGeometry args={[40, cartY - (y0 + C.WALL_TV_T + 70), 40]} />
        </mesh>
      ))}
      {/* Silentblocs entre le chariot et la TV */}
      {[-300, 300].map((x) => (
        <mesh key={`s${x}`} material={m.rubber} position={[x, y0 + C.WALL_TV_T + 20, 150]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[25, 25, 40, 16]} />
        </mesh>
      ))}
    </group>
  );
}

/* ═════════ Hologramme (paroi d'en face) — repère de la paroi : cabine vers +z ═════════ */
export function Hologram({ m }: { m: Materials }) {
  const spin = useRef<THREE.Group>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const t = C.CABIN_WALL;
  const back = -t - C.HOLO_DEPTH;
  const cz = -t - C.HOLO_DEPTH * 0.5;

  useFrame(({ clock }) => {
    const s = clock.elapsedTime;
    if (spin.current) {
      spin.current.rotation.y = s * 0.4;
      spin.current.position.y = C.HOLO_Y + 40 + Math.sin(s * 1.3) * 12;
    }
    if (ring1.current) ring1.current.rotation.z = s * 0.7;
    if (ring2.current) ring2.current.rotation.z = -s * 0.5;
  });

  const g = useMemo(() => {
    const trim = wallPlate(
      rectPoints(C.HOLO_W + 120, C.HOLO_H + 120, 0, C.HOLO_Y),
      [rectPoints(C.HOLO_W, C.HOLO_H, 0, C.HOLO_Y)],
      25
    );
    const a = C.HOLO_W / 2 + 35;
    const b = C.HOLO_H / 2 + 35;
    const c = 90;
    const y = C.HOLO_Y;
    const led = polylineTube(
      [
        [-a + c, y - b, 2],
        [a - c, y - b, 2],
        [a, y - b + c, 2],
        [a, y + b - c, 2],
        [a - c, y + b, 2],
        [-a + c, y + b, 2],
        [-a, y + b - c, 2],
        [-a, y - b + c, 2],
      ],
      5,
      true
    );
    return { trim, led };
  }, []);

  const W = C.HOLO_W;
  const H = C.HOLO_H;
  const D = C.HOLO_DEPTH;
  const yb = C.HOLO_Y - H / 2;

  return (
    <group>
      {/* Niche */}
      <mesh material={m.holoBack} position={[0, C.HOLO_Y, back - 10]}>
        <boxGeometry args={[W + 20, H + 20, 20]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`v${s}`} material={m.holoBack} position={[s * (W / 2 + 5), C.HOLO_Y, -t - D / 2]}>
          <boxGeometry args={[10, H, D]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`h${s}`} material={m.holoBack} position={[0, C.HOLO_Y + s * (H / 2 + 5), -t - D / 2]}>
          <boxGeometry args={[W + 20, 10, D]} />
        </mesh>
      ))}
      {/* Encadrement + LED */}
      <mesh geometry={g.trim} material={m.trim} position={[0, 0, 25]} />
      <mesh geometry={g.led} material={m.led} position={[0, 0, 25]} />

      {/* Projecteur au pied de la niche + faisceau */}
      <mesh material={m.steel} position={[0, yb + 30, cz]}>
        <cylinderGeometry args={[110, 130, 60, 32]} />
      </mesh>
      <mesh material={m.led} position={[0, yb + 62, cz]}>
        <cylinderGeometry args={[80, 80, 4, 32]} />
      </mesh>
      <mesh material={m.holoFill} position={[0, yb + 64 + 230, cz]}>
        <cylinderGeometry args={[240, 80, 460, 32, 1, true]} />
      </mesh>

      {/* Hologramme : planète filaire + anneaux */}
      <group ref={spin} position={[0, C.HOLO_Y + 40, cz]}>
        <mesh material={m.holo}>
          <icosahedronGeometry args={[230, 2]} />
        </mesh>
        <mesh material={m.holoFill}>
          <sphereGeometry args={[220, 32, 16]} />
        </mesh>
        <mesh ref={ring1} material={m.holo} rotation={[Math.PI / 2.4, 0, 0]}>
          <torusGeometry args={[330, 3, 6, 96]} />
        </mesh>
        <mesh ref={ring2} material={m.holo} rotation={[Math.PI / 1.8, 0.4, 0]}>
          <torusGeometry args={[380, 2, 6, 96]} />
        </mesh>
      </group>
      <pointLight position={[0, C.HOLO_Y, cz + 50]} color="#4fd6ff" intensity={0.6} distance={1800} decay={0} />

      {/* Vitre holographique */}
      <mesh material={m.glass} position={[0, C.HOLO_Y, -10]}>
        <boxGeometry args={[W, H, 6]} />
      </mesh>
    </group>
  );
}
