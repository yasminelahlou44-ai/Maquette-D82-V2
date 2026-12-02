"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Grid, Html } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import * as C from "./constants";
import Cabin from "./Cabin";
import FloorSystem from "./FloorSystem";
import { createMaterials } from "./materials";

type View = "inside" | "outside" | "down" | "up" | "wall" | "holo" | "drawer" | "door";

const WX = C.CABIN_W / 2;
const VIEWS: Record<View, { label: string; pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
  inside: { label: "Intérieur", pos: [0, C.EYE_HEIGHT, 780], target: [0, 1350, -300], fov: 72 },
  outside: { label: "Extérieur", pos: [5200, 3600, 6400], target: [0, 700, 0], fov: 40 },
  down: { label: "Regard vers le bas", pos: [0, C.LOOK_DOWN_HEIGHT, 0.01], target: [0, C.Y_SCREEN_TOP, 0], fov: 60 },
  up: { label: "Regard vers le haut", pos: [0, 300, 0.01], target: [0, C.Y_ROOF + 600, 0], fov: 65 },
  wall: { label: "Écran mural", pos: [-650, 1500, 0], target: [WX, 1450, 0], fov: 60 },
  holo: { label: "Hologramme", pos: [650, 1500, 0], target: [-WX, 1450, 0], fov: 60 },
  drawer: { label: "Tiroir", pos: [C.DRAWER_SIDE * (WX + 3400), 500, 2300], target: [C.DRAWER_SIDE * (WX + 700), C.Y_PLATE_TOP, 0], fov: 45 },
  door: { label: "Porte", pos: [0, 1500, C.CABIN_D / 2 + 3600], target: [0, 1100, 0], fov: 45 },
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

/** Vue en coupe : on retire tout ce qui est devant le plan Z = 0 */
function SectionPlane({ enabled }: { enabled: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.clippingPlanes = enabled ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)] : [];
  }, [enabled, gl]);
  return null;
}

function Tag({ p, title, sub }: { p: [number, number, number]; title: string; sub?: string }) {
  return (
    <Html position={p} style={{ pointerEvents: "none" }}>
      <div className="tag">
        <strong>{title}</strong>
        {sub && <span>{sub}</span>}
      </div>
    </Html>
  );
}

function Labels() {
  const s = C.DRAWER_SIDE;
  return (
    <group>
      <Tag p={[0, 20, -300]} title={`Fenêtre au sol ${C.FLOOR_OCT_W} × ${C.FLOOR_OCT_D}`} sub={`verre feuilleté ${C.FLOOR_GLASS_T} mm, ruban LED`} />
      <Tag p={[700, -350, -400]} title={`Puits Dibond ${C.FLOOR_TUNNEL_DEPTH} mm`} sub="LED diagonales, feutrine au dernier tiers" />
      <Tag p={[s * (WX + 900), C.Y_PLATE_TOP, 0]} title="Tiroir de maintenance" sub={`écran fixe (ne vibre pas), ${C.DRAWER_SLIDES} glissières ≥ ${C.DRAWER_SLIDE_LOAD_KG} kg`} />
      <Tag p={[-700, -180, 700]} title="Plancher vibrant" sub={`${C.FLOOR_SHAKERS} vibreurs, plots élastomères, joint ${C.FLOOR_GAP} mm`} />
      <Tag p={[0, C.Y_ROOF + 500, 0]} title="Écran plafond" sub={`même octogone que le sol, fût ${C.CEIL_TUNNEL_DEPTH} mm`} />
      <Tag p={[WX + 500, C.WALL_WIN_Y + 600, 0]} title={'Écran mural — TV OLED 77"'} sub={`fût octogonal ${C.WALL_TUNNEL_DEPTH} mm, berceau + chariot`} />
      <Tag p={[-WX - 200, C.HOLO_Y + C.HOLO_H / 2 + 120, 0]} title="Hologramme" sub="niche avec projecteur" />
      <Tag p={[0, C.DOOR_H + 250, -C.CABIN_D / 2]} title="Porte B" sub="2 vantaux coulissants" />
      <Tag p={[0, C.DOOR_H + 250, C.CABIN_D / 2]} title="Porte A" sub="2 vantaux coulissants" />
    </group>
  );
}

const fmt = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

export default function Scene() {
  const m = useMemo(() => createMaterials(), []);
  const [view, setView] = useState<View>("inside");
  const [nonce, setNonce] = useState(0);
  const [frontOpen, setFrontOpen] = useState(false);
  const [backOpen, setBackOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [vibrating, setVibrating] = useState(false);
  const [showWalls, setShowWalls] = useState(true);
  const [showFront, setShowFront] = useState(true);
  const [showCeiling, setShowCeiling] = useState(true);
  const [showFloor, setShowFloor] = useState(true);
  const [showSubfloor, setShowSubfloor] = useState(true);
  const [showChassis, setShowChassis] = useState(true);
  const [section, setSection] = useState(false);
  const [labels, setLabels] = useState(false);
  const [glow, setGlow] = useState(true);

  const goto = (v: View) => {
    setView(v);
    setNonce((n) => n + 1);
  };

  return (
    <div className="wrap">
      <Canvas camera={{ position: VIEWS.inside.pos, fov: 72, near: 5, far: 80000 }} dpr={[1, 2]}>
        <color attach="background" args={["#0d0f13"]} />
        <hemisphereLight args={["#cfd8e6", "#20242b", 0.35]} />
        <directionalLight position={[4000, 8000, 3000]} intensity={0.9} />
        <directionalLight position={[-3000, 2000, -4000]} intensity={0.3} />

        <Cabin
          m={m}
          showWalls={showWalls}
          showFront={showFront}
          showCeiling={showCeiling}
          showChassis={showChassis}
          frontOpen={frontOpen}
          backOpen={backOpen}
        />
        <FloorSystem m={m} showFloor={showFloor} showSubfloor={showSubfloor} drawerOpen={drawerOpen} vibrating={vibrating} />
        {labels && <Labels />}

        <Grid
          position={[0, C.Y_GROUND - 1, 0]}
          args={[30000, 30000]}
          cellSize={100}
          sectionSize={1000}
          cellColor="#2a2f37"
          sectionColor="#3c4450"
          fadeDistance={22000}
          infiniteGrid
        />

        <OrbitControls makeDefault />
        <CameraRig view={view} nonce={nonce} />
        <SectionPlane enabled={section} />
        {glow && (
          <EffectComposer>
            <Bloom mipmapBlur luminanceThreshold={1} intensity={0.9} radius={0.7} />
          </EffectComposer>
        )}
      </Canvas>

      <aside className="panel">
        <h1>D82 — Ascenseur immersif</h1>
        <p className="sub">Maquette 3D interactive</p>

        <h2>Actions</h2>
        <div className="row">
          <button className={frontOpen ? "on" : ""} onClick={() => setFrontOpen((o) => !o)}>
            {frontOpen ? "Fermer porte A" : "Ouvrir porte A"}
          </button>
          <button className={backOpen ? "on" : ""} onClick={() => setBackOpen((o) => !o)}>
            {backOpen ? "Fermer porte B" : "Ouvrir porte B"}
          </button>
          <button className={drawerOpen ? "on" : ""} onClick={() => setDrawerOpen((o) => !o)}>
            {drawerOpen ? "Fermer le tiroir" : "Ouvrir le tiroir"}
          </button>
          <button className={vibrating ? "on" : ""} onClick={() => setVibrating((v) => !v)}>
            {vibrating ? "Arrêter la vibration" : "Faire vibrer le sol"}
          </button>
        </div>

        <h2>Vues</h2>
        <div className="row">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <button key={v} className={view === v ? "on" : ""} onClick={() => goto(v)}>
              {VIEWS[v].label}
            </button>
          ))}
        </div>

        <h2>Afficher</h2>
        <label><input type="checkbox" checked={showWalls} onChange={(e) => setShowWalls(e.target.checked)} /> Parois et portes</label>
        <label><input type="checkbox" checked={showFront} onChange={(e) => setShowFront(e.target.checked)} /> Paroi avant (porte A)</label>
        <label><input type="checkbox" checked={showCeiling} onChange={(e) => setShowCeiling(e.target.checked)} /> Plafond et écran plafond</label>
        <label><input type="checkbox" checked={showFloor} onChange={(e) => setShowFloor(e.target.checked)} /> Plancher</label>
        <label><input type="checkbox" checked={showSubfloor} onChange={(e) => setShowSubfloor(e.target.checked)} /> Soubassement</label>
        <label><input type="checkbox" checked={showChassis} onChange={(e) => setShowChassis(e.target.checked)} /> Châssis V1</label>
        <label><input type="checkbox" checked={section} onChange={(e) => setSection(e.target.checked)} /> Vue en coupe</label>
        <label><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Étiquettes</label>
        <label><input type="checkbox" checked={glow} onChange={(e) => setGlow(e.target.checked)} /> Halo des LED</label>

        <h2>Cotes principales</h2>
        <ul className="dims">
          <li>Cabine {fmt(C.CABIN_W)} × {fmt(C.CABIN_D)} × {fmt(C.CABIN_H)} (provisoire)</li>
          <li>Portes {fmt(C.DOOR_W)} × {fmt(C.DOOR_H)}</li>
          <li>Sol / plafond : octogone {fmt(C.FLOOR_OCT_W)} × {fmt(C.FLOOR_OCT_D)}</li>
          <li>Hublot mural {fmt(C.WALL_OCT_W)} × {fmt(C.WALL_OCT_H)}, TV 77&quot;</li>
        </ul>
        <p className="hint">Clic gauche : tourner · Molette : zoom · Clic droit : déplacer</p>
      </aside>
    </div>
  );
}
