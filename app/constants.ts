// ─────────────────────────────────────────────────────────────
// CONSTANTES DE LA MAQUETTE D82 — toutes les cotes sont en millimètres.
// Repère : X = largeur (parois écran / hologramme), Z = profondeur (portes),
// Y = vertical. Y = 0 : dessus du plancher fini.
// Les valeurs marquées ⚠ sont provisoires (à confirmer).
// ─────────────────────────────────────────────────────────────

// ── Cabine ──
export const CABIN_W = 2200; // ⚠ largeur intérieure (X)
export const CABIN_D = 1800; // ⚠ profondeur intérieure (Z), portes sur les faces ±Z
export const CABIN_H = 2400; // ⚠ hauteur sous plafond
export const CABIN_WALL = 80; // épaisseur des parois (double peau)
export const CEIL_T = 60; // épaisseur du plafond

// ── Portes coulissantes (2 côtés, 2 vantaux chacune) ──
export const DOOR_W = 1000; // ⚠ largeur de passage
export const DOOR_H = 2100; // ⚠ hauteur de passage
export const DOOR_LEAF_T = 30; // épaisseur d'un vantail
export const DOOR_WAVE = 70; // amplitude de la découpe ondulée centrale
export const DOOR_ANIM_SPEED = 0.8;

// ── Plancher vibrant (désolidarisé des parois et de l'écran) ──
export const FLOOR_THICKNESS = 60;
export const FLOOR_GAP = 10; // joint périphérique entre plancher et parois
export const FLOOR_SUPPORT_H = 30; // plots élastomères sous le plancher
export const FLOOR_SHAKERS = 4; // vibreurs (bass shakers) sous le plancher
export const FLOOR_VIB_AMPLITUDE = 2.5; // amplitude affichée (exagérée pour être visible)
export const FLOOR_VIB_FREQ = 9; // fréquence affichée (Hz, ralentie pour être visible)

// ── 7. Fenêtre virtuelle au sol : ouverture octogonale ──
export const FLOOR_OCT_W = 1708; // largeur (L)
export const FLOOR_OCT_D = 1377.8; // profondeur (P)
export const FLOOR_OCT_CUT = 403.55; // pans coupés à 45°
export const FLOOR_FRAME = 20; // cadre autour de l'ouverture
export const FLOOR_LED_WIDTH = 8; // ruban LED affleurant
export const FLOOR_MULLION = 70; // traverse centrale (0 = aucune)
export const FLOOR_GLASS_T = 30; // verre feuilleté trempé praticable
export const FLOOR_REBATE = 15; // appui de la feuillure sous la vitre
export const FLOOR_GASKET = 3; // joint néoprène
export const FLOOR_TUNNEL_DEPTH = 600; // ⚠ À CONFIRMER
export const FLOOR_TUNNEL_WALL = 3; // Dibond 3 mm
export const FLOOR_TUNNEL_FELT_RATIO = 1 / 3; // dernier tiers en feutrine noire
export const FLOOR_TUNNEL_LED_W = 20; // réglettes LED verticales
export const FLOOR_FOAM_GAP = 10; // joint mousse puits / écran (ne se touchent pas)

// Écran du sol (sur tiroir, posé à plat, image vers le haut)
export const SCREEN_W = 1800; // ⚠ doit couvrir 1708 × 1377,8
export const SCREEN_D = 1450;
export const SCREEN_T = 60;

// Tiroir de maintenance
export const DRAWER_SIDE = -1; // sortie côté -X (côté hologramme) ; +1 = côté écran mural
export const DRAWER_PLATE_T = 15;
export const DRAWER_SILENTBLOC_H = 20;
export const DRAWER_SLIDES = 2; // 2 ou 4 glissières télescopiques
export const DRAWER_SLIDE_H = 45;
export const DRAWER_SLIDE_T = 19;
export const DRAWER_SLIDE_LOAD_KG = 100;
export const DRAWER_FACADE_T = 20;
export const DRAWER_ANIM_SPEED = 1.2;

// Soubassement
export const SUBFLOOR_BASE_T = 30;
export const SUBFLOOR_CLEARANCE = 20;

// ── Écran au plafond : même octogone que le sol ──
export const CEIL_TUNNEL_DEPTH = 600; // ⚠ À CONFIRMER
export const CEIL_BEVEL = 45; // cadre biseauté décoratif côté cabine
export const CEIL_GLASS_T = 12; // vitre triplex

// ── Fenêtre murale (paroi +X) : fût octogonal + TV OLED 77" ──
export const WALL_OCT_W = 900; // ⚠ largeur de l'ouverture
export const WALL_OCT_H = 900; // ⚠ hauteur de l'ouverture
export const WALL_OCT_CUT = 263.6; // octogone régulier
export const WALL_WIN_Y = 1450; // ⚠ hauteur du centre du hublot
export const WALL_FRAME = 30;
export const WALL_BEVEL = 45; // cadre biseauté décoratif
export const WALL_GLASS_T = 12; // vitre triplex sécurisée
export const WALL_TUNNEL_DEPTH = 800; // ⚠ longueur du fût Dibond
export const WALL_TV_W = 1705; // TV OLED 77" paysage (surface utile)
export const WALL_TV_H = 960;
export const WALL_TV_T = 50;

// ── Hologramme (paroi -X, en face de l'écran mural) ──
export const HOLO_W = 900; // ⚠
export const HOLO_H = 1200; // ⚠
export const HOLO_Y = 1450; // centre
export const HOLO_DEPTH = 300; // profondeur de la niche

// ── Vues ──
export const LOOK_DOWN_HEIGHT = 1600;
export const EYE_HEIGHT = 1600;

// ─────────────── Valeurs dérivées (ne pas modifier) ───────────────
export const octCutOffset = (cut: number, d: number) => cut + d * (2 - Math.SQRT2);

export const FLOOR_OCT_LONG = FLOOR_OCT_W - 2 * FLOOR_OCT_CUT; // 900,90
export const FLOOR_OCT_DIAG = FLOOR_OCT_CUT * Math.SQRT2; // 570,70
export const FLOOR_FRAME_OUT_W = FLOOR_OCT_W + 2 * FLOOR_FRAME; // 1748
export const FLOOR_FRAME_OUT_D = FLOOR_OCT_D + 2 * FLOOR_FRAME; // 1417,8
export const FLOOR_FRAME_OUT_CUT = octCutOffset(FLOOR_OCT_CUT, FLOOR_FRAME); // 415,26

export const Y_FLOOR_BOTTOM = -FLOOR_THICKNESS;
export const Y_TUNNEL_BOTTOM = Y_FLOOR_BOTTOM - FLOOR_TUNNEL_DEPTH;
export const Y_SCREEN_TOP = Y_TUNNEL_BOTTOM - FLOOR_FOAM_GAP;
export const Y_SCREEN_BOTTOM = Y_SCREEN_TOP - SCREEN_T;
export const Y_PLATE_TOP = Y_SCREEN_BOTTOM - DRAWER_SILENTBLOC_H;
export const Y_PLATE_BOTTOM = Y_PLATE_TOP - DRAWER_PLATE_T;
export const Y_SUBFLOOR_BOTTOM = Y_PLATE_BOTTOM - SUBFLOOR_CLEARANCE - SUBFLOOR_BASE_T;
export const Y_GROUND = Y_SUBFLOOR_BOTTOM;
export const SUBFLOOR_H = Y_FLOOR_BOTTOM - Y_SUBFLOOR_BOTTOM;
export const Y_ROOF = CABIN_H + CEIL_T;

// Tiroir (repère local : sortie vers +X, puis retourné selon DRAWER_SIDE)
export const DRAWER_X_MIN = -SCREEN_W / 2 - 50;
export const DRAWER_X_MAX = CABIN_W / 2 + CABIN_WALL - DRAWER_FACADE_T;
export const DRAWER_LEN = DRAWER_X_MAX - DRAWER_X_MIN;
export const DRAWER_TRAVEL = DRAWER_LEN; // extension totale
export const DRAWER_PLATE_D = SCREEN_D + 40;
