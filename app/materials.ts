import * as THREE from "three";
import { floorTexture, herringboneTexture, marbleTexture, spaceFloorTexture, wallTexture, woodTexture } from "./textures";

/** Matériaux partagés de la maquette (créés une seule fois) */
export function createMaterials() {
  const std = (p: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...p });
  const glow = (color: string, intensity: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, toneMapped: false });

  const wallMap = wallTexture();
  const floorMap = floorTexture();

  return {
    // Cabine
    wall: std({ map: wallMap, color: "#ffffff", roughness: 0.7, metalness: 0.15 }),
    ceiling: std({ map: wallMap, color: "#d0d4da", roughness: 0.75, metalness: 0.1 }),
    floor: std({ map: floorMap, color: "#ffffff", roughness: 0.35, metalness: 0.2 }),
    door: std({ map: wallMap, color: "#c4c8ce", roughness: 0.55, metalness: 0.35 }),
    trim: std({ color: "#8e949c", roughness: 0.3, metalness: 0.85 }), // encadrements gris métal
    frame: std({ color: "#c9ced4", roughness: 0.3, metalness: 0.9 }), // inox brossé
    exterior: std({ color: "#3b3f45", roughness: 0.8, metalness: 0.1 }),
    frameSteel: std({ color: "#1d1f23", roughness: 0.55, metalness: 0.6 }), // châssis V1 (acier noir)
    speaker: std({ color: "#16181c", roughness: 0.95, metalness: 0 }), // toile acoustique
    speakerCone: std({ color: "#0b0c0e", roughness: 0.6, metalness: 0.3 }),

    // Restaurant
    lobbyFloor: std({ map: woodTexture(), color: "#ffffff", roughness: 0.55 }),
    lobbyWall: std({ color: "#ece6dc", roughness: 0.9 }),
    lobbyCeil: std({ color: "#f4f1eb", roughness: 0.95 }),
    wood: std({ color: "#a8784a", roughness: 0.6 }),
    plant: std({ color: "#3f7a3a", roughness: 0.8 }),
    pot: std({ color: "#d8d2c6", roughness: 0.7 }),
    spaceFloor: std({ map: spaceFloorTexture(), color: "#ffffff", roughness: 0.3, metalness: 0.3 }),
    spaceWall: std({ color: "#1a1e26", roughness: 0.6, metalness: 0.3 }),
    spaceCeil: std({ color: "#0b0d12", roughness: 0.9 }),
    table: std({ color: "#e9edf2", roughness: 0.25, metalness: 0.2 }),
    chair: std({ color: "#2b3140", roughness: 0.5, metalness: 0.4 }),
    cladding: std({ map: wallMap, color: "#9aa0a8", roughness: 0.6, metalness: 0.3 }),
    ledBlue: glow("#4aa8ff", 2.6),

    // Restaurant chic
    marble: std({ map: marbleTexture(), color: "#ffffff", roughness: 0.25, metalness: 0.05 }),
    parquet: std({ map: herringboneTexture(), color: "#ffffff", roughness: 0.45 }),
    darkWood: std({ color: "#3b2416", roughness: 0.45, metalness: 0.05 }),
    panel: std({ color: "#2c3a33", roughness: 0.6 }), // boiseries vert sapin
    cream: std({ color: "#efe7da", roughness: 0.85 }),
    brass: std({ color: "#c9a25a", roughness: 0.28, metalness: 1 }),
    velvetGreen: std({ color: "#1f4a3d", roughness: 0.9 }),
    velvetRed: std({ color: "#6e1f2a", roughness: 0.9 }),
    cloth: std({ color: "#f7f5f0", roughness: 0.95 }), // nappes
    porcelain: std({ color: "#ffffff", roughness: 0.2 }),
    wineGlass: new THREE.MeshStandardMaterial({ color: "#e8f2ff", roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }),
    lampGlow: glow("#ffd9a0", 2.2),

    // Lumière
    led: glow("#eaf4ff", 3.2),
    ledSoft: glow("#dfeeff", 1.6),
    ledRed: glow("#ff3020", 3),

    // Fenêtres / écrans
    glass: new THREE.MeshStandardMaterial({
      color: "#bfe6f2",
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    neoprene: std({ color: "#111214", roughness: 0.95 }),
    dibond: std({ color: "#3a3d42", roughness: 0.45, metalness: 0.5 }),
    felt: std({ color: "#050505", roughness: 1 }),
    foam: std({ color: "#0b0b0c", roughness: 1 }),
    bezel: std({ color: "#121316", roughness: 0.5, metalness: 0.3 }),
    plywood: std({ color: "#c8a46e", roughness: 0.85 }), // cerces en CP

    // Mécanique
    plate: std({ color: "#8d949c", roughness: 0.45, metalness: 0.75 }),
    steel: std({ color: "#5d636b", roughness: 0.5, metalness: 0.7 }),
    rubber: std({ color: "#1b1b1b", roughness: 0.9 }),
    shaker: std({ color: "#2a2e35", roughness: 0.4, metalness: 0.6 }),
    slideFixed: std({ color: "#a8aeb5", roughness: 0.35, metalness: 0.85 }),
    slideMoving: std({ color: "#d2d6db", roughness: 0.3, metalness: 0.9 }),
    stop: std({ color: "#d23a2a", roughness: 0.6 }),
    facade: std({ color: "#4a4f57", roughness: 0.6, metalness: 0.2 }),
    handle: std({ color: "#0f1012", roughness: 0.7 }),
    subfloor: new THREE.MeshStandardMaterial({
      color: "#9aa3ad",
      roughness: 0.8,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    subfloorBase: std({ color: "#6f757d", roughness: 0.9 }),

    // Hologramme
    holo: new THREE.MeshBasicMaterial({
      color: "#5fe3ff",
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    holoFill: new THREE.MeshBasicMaterial({
      color: "#1aa7ff",
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
    holoBack: std({ color: "#07090d", roughness: 0.9 }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
