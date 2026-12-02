// ─────────────────────────────────────────────────────────────
// CONSTANTES DE LA MAQUETTE D82 — toutes les cotes sont en millimètres.
// Repère : X = largeur (faces de 2880 : portes), Z = profondeur (faces de 2515),
// Y = vertical. Y = 0 : dessus du plancher fini de la cabine.
// Les valeurs marquées ⚠ sont à confirmer.
// ─────────────────────────────────────────────────────────────

// ── Châssis V1 (relevé sur photo) ──
export const FRAME_L = 2880; // longueur extérieure (faces à portes)
export const FRAME_P = 2515; // profondeur extérieure
export const FRAME_H = 2385; // hauteur totale
export const PROFILE = 80; // section des profilés
export const BASE_H = 170; // hauteur du cadre de base (plancher + écran + tiroir)
export const DOOR_POST_OFFSET = 730; // montant de porte à 73 cm du montant d'angle

// ── Cabine (intérieur) ──
export const CABIN_WALL = PROFILE; // parois logées dans l'épaisseur du châssis
export const CABIN_W = FRAME_L - 2 * PROFILE; // 2720 (X)
export const CABIN_D = FRAME_P - 2 * PROFILE; // 2355 (Z), portes sur les faces ±Z
export const CEIL_T = PROFILE; // plafond dans l'épaisseur de la traverse haute
export const CABIN_H = FRAME_H - BASE_H - CEIL_T; // 2135 sous plafond

// ── Portes coulissantes (2 côtés, 2 vantaux chacune) ──
export const DOOR_W = FRAME_L - 2 * (PROFILE + DOOR_POST_OFFSET + PROFILE); // 1100
export const DOOR_H = 2000; // ⚠
export const DOOR_LEAF_T = 30;
export const DOOR_WAVE = 70; // amplitude de la découpe ondulée
export const DOOR_ANIM_SPEED = 0.8;

// ── Colonnes d'enceintes (prismes triangulaires dans les 4 coins) ──
export const SPEAKER_LEG = 300; // ⚠ longueur le long de chaque paroi
export const SPEAKER_GAP = 10; // jeu au-dessus du plancher vibrant (colonnes fixées aux parois)

// ── Plancher vibrant (désolidarisé des parois et de l'écran) ──
export const FLOOR_THICKNESS = 60;
export const FLOOR_GAP = 10; // joint périphérique
export const FLOOR_SUPPORT_H = 20; // plots élastomères
export const FLOOR_SHAKERS = 4; // vibreurs (bass shakers)
export const FLOOR_VIB_AMPLITUDE = 2.5; // amplitude affichée (exagérée)
export const FLOOR_VIB_FREQ = 9; // fréquence affichée (ralentie)

// ── Fenêtre au sol : octogone, écran juste dessous (pas de fût) ──
export const FLOOR_OCT_W = 1708;
export const FLOOR_OCT_D = 1377.8;
export const FLOOR_OCT_CUT = 403.55;
export const FLOOR_FRAME = 20;
export const FLOOR_LED_WIDTH = 8;
export const FLOOR_MULLION = 70; // traverse centrale (0 = aucune)
export const FLOOR_GLASS_T = 30; // verre feuilleté trempé praticable
export const FLOOR_REBATE = 15;
export const FLOOR_GASKET = 3;
export const FLOOR_FOAM_GAP = 10; // joint mousse plancher / écran (ne se touchent pas)

// Écran du sol (sur tiroir, image vers le haut)
export const SCREEN_W = 1800; // ⚠ doit couvrir 1708 × 1377,8
export const SCREEN_D = 1450;
export const SCREEN_T = 45; // dalle fine

// Tiroir de maintenance (dans le cadre de base)
export const DRAWER_SIDE = -1; // sort côté -X (côté hologramme)
export const DRAWER_PLATE_T = 12;
export const DRAWER_SILENTBLOC_H = 15;
export const DRAWER_SLIDES = 2;
export const DRAWER_SLIDE_H = 35;
export const DRAWER_SLIDE_T = 13;
export const DRAWER_SLIDE_LOAD_KG = 100;
export const DRAWER_FACADE_T = 20;
export const DRAWER_ANIM_SPEED = 1.2;

// ── Fûts octogonaux (paroi et plafond) ──
export const TUNNEL_WALL = 3; // Dibond 3 mm
export const TUNNEL_FELT_RATIO = 1 / 3; // dernier tiers en feutrine noire
export const TUNNEL_LED_W = 20;

// Écran au plafond : même octogone que le sol
export const CEIL_TUNNEL_DEPTH = 600; // ⚠
export const CEIL_BEVEL = 45;
export const CEIL_GLASS_T = 12;
export const CEIL_SCREEN_T = 60;

// Fenêtre murale (paroi +X) + TV OLED 77"
export const WALL_OCT_W = 900; // ⚠
export const WALL_OCT_H = 900; // ⚠
export const WALL_OCT_CUT = 263.6;
export const WALL_WIN_Y = 1250; // ⚠ centre du hublot
export const WALL_FRAME = 30;
export const WALL_BEVEL = 45;
export const WALL_GLASS_T = 12;
export const WALL_TUNNEL_DEPTH = 800; // ⚠
export const WALL_TV_W = 1705;
export const WALL_TV_H = 960;
export const WALL_TV_T = 50;

// Hologramme (paroi -X)
export const HOLO_W = 900; // ⚠
export const HOLO_H = 1100; // ⚠
export const HOLO_Y = 1250;
export const HOLO_DEPTH = 300;

// ── Vues ──
export const EYE_HEIGHT = 1600;

// ── Restaurant (environnement de la visite) ──
export const RESTO_H = 3800; // hauteur sous plafond (depuis le sol du restaurant)
export const TECH_HALF_W = 3700; // demi-largeur du local technique autour de la cabine
export const LOBBY_W = 10000; // hall d'entrée (monde réel), côté porte A (+Z)
export const LOBBY_D = 6500;
export const DINING_W = 14000; // salle spatiale, côté porte B (-Z)
export const DINING_D = 11000;
export const RAMP_L = 1800; // distance de la file d'attente devant la porte A
export const WALK_SPEED = 1400; // mm/s
export const RUN_FACTOR = 2;
export const PLAYER_RADIUS = 260;

// ─────────────── Valeurs dérivées (ne pas modifier) ───────────────
export const octCutOffset = (cut: number, d: number) => cut + d * (2 - Math.SQRT2);

export const Y_FLOOR_BOTTOM = -FLOOR_THICKNESS;
export const Y_SCREEN_TOP = Y_FLOOR_BOTTOM - FLOOR_FOAM_GAP;
export const Y_SCREEN_BOTTOM = Y_SCREEN_TOP - SCREEN_T;
export const Y_PLATE_TOP = Y_SCREEN_BOTTOM - DRAWER_SILENTBLOC_H;
export const Y_PLATE_BOTTOM = Y_PLATE_TOP - DRAWER_PLATE_T;
export const Y_GROUND = -BASE_H; // dessous du cadre de base (encastré sous le sol du restaurant)
export const Y_ROOF = CABIN_H + CEIL_T;
export const FACADE_Z = CABIN_D / 2 + CABIN_WALL; // plan des façades (faces à portes)

export const DRAWER_X_MIN = -SCREEN_W / 2 - 40;
export const DRAWER_X_MAX = CABIN_W / 2 + CABIN_WALL - DRAWER_FACADE_T;
export const DRAWER_LEN = DRAWER_X_MAX - DRAWER_X_MIN;
export const DRAWER_TRAVEL = DRAWER_LEN;
export const DRAWER_PLATE_D = SCREEN_D + 30;
