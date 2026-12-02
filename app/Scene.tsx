"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import * as C from "./constants";
import Cabin from "./Cabin";
import FloorSystem from "./FloorSystem";
import Restaurant from "./Restaurant";
import Minimap from "./Minimap";
import { CamTracker, InfoMarkers, TourController, WalkControls, TOUR_LENGTH, type Info, type TourEvent } from "./Experience";
import { F } from "./plan";
import { FX } from "./fx";
import { createMaterials } from "./materials";
import { Person, look } from "./People";

type Mode = "orbit" | "walk" | "tour";
type View = "lobby" | "facade" | "inside" | "down" | "up" | "wall" | "holo" | "dining" | "overview" | "drawer";

const HW = C.CABIN_W / 2;
const YL = 1620;
const VIEWS: Record<View, { label: string; pos: [number, number, number]; target: [number, number, number]; fov: number; ceilings?: boolean }> = {
  lobby: { label: "Hall d'entrée", pos: [3000, YL + 200, F + 5800], target: [0, 1100, F], fov: 60 },
  facade: { label: "Porte A", pos: [0, YL, F + 3200], target: [0, 1100, F], fov: 55 },
  inside: { label: "Dans la cabine", pos: [0, 1620, 800], target: [0, 1250, -400], fov: 75 },
  down: { label: "Regard vers le bas", pos: [0, 1600, 0.01], target: [0, C.Y_SCREEN_TOP, 0], fov: 65 },
  up: { label: "Regard vers le haut", pos: [0, 300, 0.01], target: [0, C.Y_ROOF + 800, 0], fov: 70 },
  wall: { label: "Écran mural", pos: [-700, 1600, 0], target: [HW, C.WALL_WIN_Y, 0], fov: 60 },
  holo: { label: "Hologramme", pos: [700, 1600, 0], target: [-HW, C.HOLO_Y, 0], fov: 60 },
  dining: { label: "Salle spatiale", pos: [-4500, 2600, -F - 9500], target: [0, 600, -F - 1500], fov: 60 },
  overview: { label: "Vue d'ensemble", pos: [9000, 9000, 12000], target: [0, 0, -2000], fov: 40, ceilings: false },
  drawer: { label: "Tiroir (technique)", pos: [C.DRAWER_SIDE * (HW + 3000), 900, 2200], target: [C.DRAWER_SIDE * (HW + 600), -100, 0], fov: 50, ceilings: false },
};

type Controls = { target: THREE.Vector3; update: () => void };

function CameraRig({ view, nonce, active }: { view: View; nonce: number; active: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  useEffect(() => {
    if (!active) return;
    const v = VIEWS[view];
    camera.position.set(...v.pos);
    camera.fov = v.fov;
    camera.updateProjectionMatrix();
    if (controls && controls.target) {
      controls.target.set(...v.target);
      controls.update();
    } else camera.lookAt(...v.target);
  }, [view, nonce, camera, controls, active]);
  return null;
}

function WalkStart({ nonce }: { nonce: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    if (nonce === 0) return;
    camera.position.set(0, YL, F + 4600);
    camera.fov = 70;
    camera.updateProjectionMatrix();
    camera.lookAt(0, YL, 0);
  }, [nonce, camera]);
  return null;
}

/** Ombres : toutes les pièces portent et reçoivent l'ombre du soleil (sauf vitres et écrans) */
function ShadowSetup() {
  const scene = useThree((s) => s.scene);
  const n = useRef(0);
  useFrame(() => {
    if (n.current++ % 45 !== 0) return;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      const solid = mat && !mat.transparent && mat.type !== "MeshBasicMaterial";
      mesh.castShadow = solid;
      mesh.receiveShadow = solid;
    });
  });
  return null;
}

/** Soleil de plein jour + sol extérieur + ciel */
function Daylight() {
  return (
    <>
      <color attach="background" args={["#a9cbe8"]} />
      <fog attach="fog" args={["#cfe0ef", 40000, 140000]} />
      <directionalLight
        castShadow
        position={[14000, 22000, 10000]}
        color="#fff4e2"
        intensity={2.2}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-17000}
        shadow-camera-right={17000}
        shadow-camera-top={17000}
        shadow-camera-bottom={-17000}
        shadow-camera-near={1000}
        shadow-camera-far={70000}
        shadow-bias={-0.0004}
        shadow-normalBias={20}
      />
      <hemisphereLight args={["#cfe3ff", "#d8cbb4", 0.22]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C.Y_GROUND - 2, -2500]} receiveShadow>
        <planeGeometry args={[400000, 400000]} />
        <meshStandardMaterial color="#e3d8c5" roughness={0.95} />
      </mesh>
    </>
  );
}

function SectionPlane({ enabled }: { enabled: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.clippingPlanes = enabled ? [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)] : [];
  }, [enabled, gl]);
  return null;
}

function Tag({ p, title, sub }: { p: [number, number, number]; title: string; sub?: string }) {
  return (
    <Html position={p} style={{ pointerEvents: "none" }} zIndexRange={[10, 0]}>
      <div className="tag">
        <strong>{title}</strong>
        {sub && <span>{sub}</span>}
      </div>
    </Html>
  );
}

function Labels() {
  return (
    <group>
      <Tag p={[0, -60, 900]} title="Cadre de base 170 mm" sub="plancher vibrant + écran + tiroir" />
      <Tag p={[C.DRAWER_SIDE * (HW + 1200), 0, 0]} title="Tiroir de maintenance" sub="écran du sol, fixe" />
      <Tag p={[0, C.Y_ROOF + 700, 0]} title="Écran plafond" sub={`fût octogonal ${C.CEIL_TUNNEL_DEPTH} mm`} />
      <Tag p={[HW + 700, C.WALL_WIN_Y + 700, 0]} title={'Écran mural — TV 77"'} sub={`fût ${C.WALL_TUNNEL_DEPTH} mm, berceau + chariot`} />
      <Tag p={[-HW - 300, C.HOLO_Y + 750, 0]} title="Hologramme" />
      <Tag p={[0, C.FRAME_H, F]} title="Châssis V1" sub={`${C.FRAME_L} × ${C.FRAME_P} × ${C.FRAME_H} mm`} />
    </group>
  );
}

export default function Scene() {
  const m = useMemo(() => createMaterials(), []);
  const [mode, setMode] = useState<Mode>("orbit");
  const [view, setView] = useState<View>("lobby");
  const [nonce, setNonce] = useState(0);
  const [walkNonce, setWalkNonce] = useState(0);
  const [doorA, setDoorA] = useState(false);
  const [doorB, setDoorB] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [vibrating, setVibrating] = useState(false);
  const [riding, setRiding] = useState(false);
  const [technical, setTechnical] = useState(false);
  const [showCeilings, setShowCeilings] = useState(true);
  const [showCabinCeiling, setShowCabinCeiling] = useState(true);
  const [showFloor, setShowFloor] = useState(true);
  const [section, setSection] = useState(false);
  const [infos, setInfos] = useState(false);
  const [info, setInfo] = useState<Info | null>(null);
  const [glow, setGlow] = useState(true);
  const [subtitle, setSubtitle] = useState("");
  const [showPeople, setShowPeople] = useState(true);
  const [passengers, setPassengers] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const setRide = useCallback((on: boolean) => {
    FX.rideTarget = on ? 1 : 0;
    setRiding(on);
    setVibrating(on);
  }, []);

  const goto = (v: View) => {
    setMode("orbit");
    setView(v);
    setNonce((n) => n + 1);
    setShowCeilings(VIEWS[v].ceilings !== false && !technical);
  };

  const startWalk = () => {
    setMode("walk");
    setWalkNonce((n) => n + 1);
    setShowCeilings(!technical);
  };

  const startTour = () => {
    clearTimers();
    setRide(false);
    setDoorA(false);
    setDoorB(false);
    setDrawerOpen(false);
    setTechnical(false);
    setSection(false);
    setShowCeilings(true);
    setShowFloor(true);
    setShowCabinCeiling(true);
    setInfo(null);
    setMode("tour");
  };

  const endTour = useCallback(() => {
    setMode("orbit");
    setSubtitle("");
    setView("dining");
    setNonce((n) => n + 1);
  }, []);

  const onTourEvent = useCallback(
    (e: TourEvent) => {
      if (e.kind === "text") setSubtitle(e.text);
      if (e.kind === "door") (e.door === "A" ? setDoorA : setDoorB)(e.open);
      if (e.kind === "ride") setRide(e.on);
    },
    [setRide]
  );

  // « Lancer l'expérience » : portes fermées, trajet de 15 s, puis ouverture de la porte B
  const launchRide = () => {
    clearTimers();
    setDoorA(false);
    setDoorB(false);
    setSubtitle("Fermez les yeux. Décollez.");
    timers.current.push(window.setTimeout(() => setRide(true), 1500));
    timers.current.push(window.setTimeout(() => setSubtitle("Laissez votre corps traverser l'infini…"), 5000));
    timers.current.push(window.setTimeout(() => setSubtitle("…pendant que vos sens explosent de sensations."), 10000));
    timers.current.push(
      window.setTimeout(() => {
        setRide(false);
        setSubtitle("D82 n'est pas une cabine. C'est une porte vers l'extraordinaire.");
      }, 16500)
    );
    timers.current.push(window.setTimeout(() => setDoorB(true), 18500));
    timers.current.push(window.setTimeout(() => setSubtitle(""), 22000));
  };

  const toggleTechnical = () => {
    const t = !technical;
    setTechnical(t);
    setShowCeilings(!t);
    setInfos(t || infos);
  };

  const toggleDoor = useCallback((d: "A" | "B") => (d === "A" ? setDoorA : setDoorB)((o) => !o), []);

  return (
    <div className="wrap">
      <div id="scene" className="scene">
        <Canvas shadows camera={{ position: VIEWS.lobby.pos, fov: 60, near: 5, far: 200000 }} dpr={[1, 2]}>
          {/* Plein jour : soleil avec ombres (le toit et les parois laissent la cabine dans l'ombre) */}
          <Daylight />
          <ShadowSetup />

          <Restaurant m={m} showFacades={!technical} showCeilings={showCeilings} showPeople={showPeople} />
          {passengers && mode !== "tour" && (
            <group>
              <Person pose="stand" l={look(40)} position={[-750, 0, -450]} rotation={0.6} phase={1} />
              <Person pose="stand" l={look(41)} position={[-850, 0, 350]} rotation={1.2} phase={2} />
              <Person pose="stand" l={look(43)} scale={0.7} position={[-450, 0, 650]} rotation={2.4} phase={3} />
              <Person pose="stand" l={look(44)} position={[800, 0, -500]} rotation={-0.7} phase={4} />
              <Person pose="stand" l={look(46)} position={[850, 0, 400]} rotation={-1.6} phase={5} />
              <Person pose="stand" l={look(47)} scale={0.75} position={[450, 0, -800]} rotation={-0.2} phase={6} />
            </group>
          )}
          <Cabin
            m={m}
            showWalls
            showFront
            showCeiling={showCabinCeiling}
            technical={technical}
            frontOpen={doorA}
            backOpen={doorB}
          />
          <FloorSystem m={m} showFloor={showFloor} drawerOpen={drawerOpen} vibrating={vibrating} />
          {technical && <Labels />}
          {infos && mode !== "tour" && <InfoMarkers onSelect={setInfo} />}

          {mode === "orbit" && <OrbitControls makeDefault />}
          <CameraRig view={view} nonce={nonce} active={mode === "orbit"} />
          <WalkControls enabled={mode === "walk"} doorA={doorA} doorB={doorB} onToggleDoor={toggleDoor} />
          <WalkStart nonce={walkNonce} />
          <TourController active={mode === "tour"} onEvent={onTourEvent} onEnd={endTour} />
          <CamTracker />
          <SectionPlane enabled={section} />
          {glow && (
            <EffectComposer>
              <Bloom mipmapBlur luminanceThreshold={1} intensity={0.9} radius={0.7} />
            </EffectComposer>
          )}
        </Canvas>
      </div>

      <aside className="panel">
        <div className="brand">
          <h1>D82 — Ascenseur spatial</h1>
          <p className="sub">Restaurant gastronomique · visite 3D</p>
        </div>

        <button className="primary" onClick={mode === "tour" ? endTour : startTour}>
          {mode === "tour" ? "■ Arrêter la visite" : `▶ Visite guidée (${Math.round(TOUR_LENGTH)} s)`}
        </button>
        <button className={`wide ${mode === "walk" ? "on" : ""}`} onClick={startWalk}>
          🚶 Se promener (ZQSD + souris)
        </button>

        <h2>Points de vue</h2>
        <div className="grid">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <button key={v} className={mode === "orbit" && view === v ? "on" : ""} onClick={() => goto(v)}>
              {VIEWS[v].label}
            </button>
          ))}
        </div>

        <h2>Expérience</h2>
        <button className="wide accent" onClick={launchRide} disabled={mode === "tour"}>
          🚀 Lancer le trajet
        </button>
        <div className="grid">
          <button className={doorA ? "on" : ""} onClick={() => setDoorA((o) => !o)}>
            {doorA ? "Fermer porte A" : "Ouvrir porte A"}
          </button>
          <button className={doorB ? "on" : ""} onClick={() => setDoorB((o) => !o)}>
            {doorB ? "Fermer porte B" : "Ouvrir porte B"}
          </button>
          <button className={vibrating ? "on" : ""} onClick={() => setVibrating((v) => !v)}>
            {vibrating ? "Stop vibration" : "Faire vibrer le sol"}
          </button>
          <button className={drawerOpen ? "on" : ""} onClick={() => setDrawerOpen((o) => !o)}>
            {drawerOpen ? "Fermer le tiroir" : "Ouvrir le tiroir"}
          </button>
        </div>

        <h2>Affichage</h2>
        <button className={`wide ${technical ? "on" : ""}`} onClick={toggleTechnical}>
          🔧 Mode technique
        </button>
        <button className={`wide ${infos ? "on" : ""}`} onClick={() => setInfos((v) => !v)}>
          ⓘ Points d&apos;information
        </button>
        <label><input type="checkbox" checked={showPeople} onChange={(e) => setShowPeople(e.target.checked)} /> Clients du restaurant</label>
        <label><input type="checkbox" checked={passengers} onChange={(e) => setPassengers(e.target.checked)} /> Passagers dans la cabine</label>
        <label><input type="checkbox" checked={showCeilings} onChange={(e) => setShowCeilings(e.target.checked)} /> Plafonds du restaurant</label>
        <label><input type="checkbox" checked={showCabinCeiling} onChange={(e) => setShowCabinCeiling(e.target.checked)} /> Plafond de la cabine</label>
        <label><input type="checkbox" checked={showFloor} onChange={(e) => setShowFloor(e.target.checked)} /> Plancher de la cabine</label>
        <label><input type="checkbox" checked={section} onChange={(e) => setSection(e.target.checked)} /> Vue en coupe</label>
        <label><input type="checkbox" checked={glow} onChange={(e) => setGlow(e.target.checked)} /> Halo des LED</label>

        <p className="hint">
          <b>Promenade :</b> cliquer dans la vue, puis <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou flèches pour
          avancer, souris pour regarder, <kbd>Maj</kbd> pour courir, <kbd>E</kbd> pour ouvrir / fermer la porte la plus
          proche, <kbd>Échap</kbd> pour libérer la souris.
          <br />
          <b>Vues :</b> clic gauche tourner · molette zoom · clic droit déplacer.
        </p>
        <p className="hint small">
          Cabine intérieure {C.CABIN_W} × {C.CABIN_D} × {C.CABIN_H} mm · châssis {C.FRAME_L} × {C.FRAME_P} × {C.FRAME_H} mm
        </p>
      </aside>

      <Minimap />

      {subtitle && (
        <div className="subtitle" key={subtitle}>
          {subtitle}
        </div>
      )}
      {riding && <div className="ride-badge">● Trajet en cours</div>}

      {info && (
        <div className="info-card">
          <button className="close" onClick={() => setInfo(null)}>×</button>
          <h3>{info.title}</h3>
          <p>{info.text}</p>
        </div>
      )}
      {mode === "walk" && <div className="crosshair" />}
    </div>
  );
}

