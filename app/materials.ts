import * as THREE from "three";
import { floorTexture, wallTexture } from "./textures";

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
    chassis: std({ color: "#e8b51c", roughness: 0.5, metalness: 0.4 }), // châssis V1 (jaune)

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
