// ─────────────────────────────────────────────────────────────
// CONSTANTES DE LA MAQUETTE — toutes les cotes sont en millimètres.
// Repère : X = largeur cabine (L), Z = profondeur cabine (P), Y = vertical.
// Y = 0 correspond au dessus du plancher fini de la cabine.
// ─────────────────────────────────────────────────────────────

// ── Cabine (PROVISOIRE : à remplacer par les cotes des sections 1 à 6) ──
export const CABIN_W = 2200; // largeur intérieure (X)
export const CABIN_D = 1800; // profondeur intérieure (Z)
export const CABIN_H = 2400; // hauteur sous plafond
export const CABIN_WALL = 40; // épaisseur des parois
export const FLOOR_THICKNESS = 60; // épaisseur du plancher

// ── 7. Fenêtre virtuelle au sol : ouverture octogonale ──
export const FLOOR_OCT_W = 1708; // largeur (L)
export const FLOOR_OCT_D = 1377.8; // profondeur (P)
export const FLOOR_OCT_CUT = 403.55; // pans coupés à 45° (retrait sur chaque axe)
// → grands côtés 900,90 · six petits côtés 570,70 (calculés automatiquement)

// Cadre autour de l'ouverture
export const FLOOR_FRAME = 20; // épaisseur du cadre (par défaut 20 mm)
export const FLOOR_LED_WIDTH = 8; // largeur du ruban LED affleurant

// Vitre : verre feuilleté trempé praticable, porteur, antidérapant
export const FLOOR_GLASS_T = 30; // épaisseur (≈ 30 mm)
export const FLOOR_REBATE = 15; // largeur d'appui de la feuillure (débord sous la vitre)
export const FLOOR_GASKET = 3; // joint néoprène sous la vitre

// Puits sous le plancher
export const FLOOR_TUNNEL_DEPTH = 600; // ⚠ À CONFIRMER
export const FLOOR_TUNNEL_WALL = 3; // Dibond 3 mm
export const FLOOR_TUNNEL_FELT_RATIO = 1 / 3; // dernier tiers en feutrine noire
export const FLOOR_TUNNEL_LED_W = 20; // largeur des réglettes LED verticales

// Joint mousse entre le bas du puits et l'écran (ils ne se touchent pas)
export const FLOOR_FOAM_GAP = 10;

// Écran posé à plat, image vers le haut
// ⚠ Il doit couvrir tout l'octogone (1708 × 1377,8) : à ajuster au modèle réel.
export const SCREEN_W = 1800; // X
export const SCREEN_D = 1450; // Z
export const SCREEN_T = 60; // épaisseur

// Tiroir
export const DRAWER_PLATE_T = 15; // plateau tôle acier ou CP
export const DRAWER_SILENTBLOC_H = 20; // hauteur des silentblocs
export const DRAWER_SLIDES = 2; // 2 ou 4 glissières télescopiques
export const DRAWER_SLIDE_H = 45; // hauteur d'une glissière
export const DRAWER_SLIDE_T = 19; // épaisseur d'une glissière
export const DRAWER_SLIDE_LOAD_KG = 100; // charge mini par paire (≥ 100 kg)
export const DRAWER_FACADE_T = 20; // façade du tiroir (côté soubassement)
export const DRAWER_ANIM_SPEED = 1.2; // vitesse de l'animation d'ouverture

// Soubassement de la cabine (sous le plancher)
export const SUBFLOOR_BASE_T = 30; // fond du soubassement
export const SUBFLOOR_CLEARANCE = 20; // jeu sous les glissières

// Vue « Regard vers le bas »
export const LOOK_DOWN_HEIGHT = 1600;

// ── Valeurs dérivées (ne pas modifier) ──
export const FLOOR_OCT_LONG = FLOOR_OCT_W - 2 * FLOOR_OCT_CUT; // 900,90
export const FLOOR_OCT_SHORT = FLOOR_OCT_D - 2 * FLOOR_OCT_CUT; // 570,70
export const FLOOR_OCT_DIAG = FLOOR_OCT_CUT * Math.SQRT2; // 570,70

/** Retrait des pans coupés quand on décale l'octogone de `d` vers l'extérieur */
export const octCutOffset = (cut: number, d: number) => cut + d * (2 - Math.SQRT2);

export const FLOOR_FRAME_OUT_W = FLOOR_OCT_W + 2 * FLOOR_FRAME; // 1748
export const FLOOR_FRAME_OUT_D = FLOOR_OCT_D + 2 * FLOOR_FRAME; // 1417,8
export const FLOOR_FRAME_OUT_CUT = octCutOffset(FLOOR_OCT_CUT, FLOOR_FRAME); // 415,26
export const FLOOR_FRAME_OUT_LONG = FLOOR_FRAME_OUT_W - 2 * FLOOR_FRAME_OUT_CUT; // 917,47
export const FLOOR_FRAME_OUT_SHORT = FLOOR_FRAME_OUT_D - 2 * FLOOR_FRAME_OUT_CUT; // 587,27

// Niveaux (Y) sous le plancher
export const Y_FLOOR_TOP = 0;
export const Y_FLOOR_BOTTOM = -FLOOR_THICKNESS;
export const Y_TUNNEL_BOTTOM = Y_FLOOR_BOTTOM - FLOOR_TUNNEL_DEPTH;
export const Y_SCREEN_TOP = Y_TUNNEL_BOTTOM - FLOOR_FOAM_GAP;
export const Y_SCREEN_BOTTOM = Y_SCREEN_TOP - SCREEN_T;
export const Y_PLATE_TOP = Y_SCREEN_BOTTOM - DRAWER_SILENTBLOC_H;
export const Y_PLATE_BOTTOM = Y_PLATE_TOP - DRAWER_PLATE_T;
export const Y_SUBFLOOR_BOTTOM = Y_PLATE_BOTTOM - SUBFLOOR_CLEARANCE - SUBFLOOR_BASE_T;
export const SUBFLOOR_H = Y_FLOOR_BOTTOM - Y_SUBFLOOR_BOTTOM;

// Tiroir : le plateau va du bord gauche de l'écran jusqu'au côté +X du soubassement
export const DRAWER_X_MIN = -SCREEN_W / 2 - 50;
export const DRAWER_X_MAX = CABIN_W / 2 + CABIN_WALL - DRAWER_FACADE_T;
export const DRAWER_LEN = DRAWER_X_MAX - DRAWER_X_MIN;
/** Course du tiroir = extension totale des glissières (l'écran sort entièrement) */
export const DRAWER_TRAVEL = DRAWER_LEN;
export const DRAWER_PLATE_D = SCREEN_D + 40; // largeur du plateau (Z)
