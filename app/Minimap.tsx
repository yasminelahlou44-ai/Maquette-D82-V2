"use client";

import { useEffect, useState } from "react";
import * as C from "./constants";
import { BAR, BENCH, CABIN, DESK, DINING, F, LOBBY, PLANTS, TABLES, type Rect } from "./plan";
import { FX } from "./fx";

const X0 = DINING.x0 - 300;
const X1 = DINING.x1 + 300;
const Z0 = DINING.z0 - 300;
const Z1 = LOBBY.z1 + 300;

const R = ({ r, fill, stroke }: { r: Rect; fill: string; stroke?: string }) => (
  <rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} fill={fill} stroke={stroke} strokeWidth={stroke ? 60 : 0} />
);

/** Plan vu de dessus (hall en bas, salle spatiale en haut) avec la position du visiteur */
export default function Minimap({ onGo }: { onGo?: (x: number, z: number) => void }) {
  const [cam, setCam] = useState({ x: 0, z: 0, yaw: 0 });
  useEffect(() => {
    const id = setInterval(() => setCam({ ...FX.cam }), 120);
    return () => clearInterval(id);
  }, []);
  const deg = (-cam.yaw * 180) / Math.PI + 180;
  const tech: Rect = { x0: DINING.x0, x1: DINING.x1, z0: -F, z1: F };
  return (
    <div className="minimap">
      <svg viewBox={`${X0} ${Z0} ${X1 - X0} ${Z1 - Z0}`} onClick={() => onGo?.(0, 0)}>
        <R r={DINING} fill="#1b2433" />
        <R r={LOBBY} fill="#d9c7a7" />
        <R r={tech} fill="#3a3f47" />
        <R r={CABIN} fill="#8fb4d9" stroke="#e8f4ff" />
        {[1, -1].map((s) => (
          <rect key={s} x={-C.DOOR_W / 2} y={s > 0 ? CABIN.z1 : -F} width={C.DOOR_W} height={F - CABIN.z1} fill={s > 0 ? "#ffd27a" : "#7fc4ff"} />
        ))}
        {TABLES.map((t, i) => (
          <circle key={i} cx={t.x} cy={t.z} r={t.r + 250} fill="#2f3f5a" />
        ))}
        {PLANTS.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.z} r={p.r} fill="#5b8a4f" />
        ))}
        <R r={DESK} fill="#8a6440" />
        <R r={BENCH} fill="#8a6440" />
        <R r={BAR} fill="#2a5a8a" />
        <text x={0} y={LOBBY.z1 - 700} textAnchor="middle" fontSize={520} fill="#5a4630">Hall (porte A)</text>
        <text x={0} y={DINING.z0 + 900} textAnchor="middle" fontSize={520} fill="#9fc2e6">Salle spatiale (porte B)</text>
        <g transform={`translate(${cam.x} ${cam.z}) rotate(${deg})`}>
          <path d="M0,-520 L330,300 L0,150 L-330,300 Z" fill="#ff7a1a" stroke="#fff" strokeWidth={60} />
        </g>
      </svg>
    </div>
  );
}
