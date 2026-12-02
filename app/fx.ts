// État partagé de l'expérience (lu image par image par les composants 3D)
export const FX = {
  /** 0 = repos, 1 = trajet en cours (écrans animés, lumière tamisée) */
  ride: 0,
  rideTarget: 0,
  /** position et orientation du visiteur (pour le plan miniature) */
  cam: { x: 0, z: 0, yaw: 0 },
};
