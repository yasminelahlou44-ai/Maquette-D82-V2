import * as THREE from "three";

// Générateur pseudo-aléatoire stable (même rendu à chaque chargement)
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function finish(c: HTMLCanvasElement, repeatMM?: number) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeatMM) {
    // Les UV des plaques extrudées sont en millimètres
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / repeatMM, 1 / repeatMM);
  }
  return t;
}

/** Parois : matière sombre veinée (aspect cuir / pierre, comme sur les rendus) */
export function wallTexture() {
  const { c, ctx } = canvas(1024, 1024);
  const r = rng(7);
  ctx.fillStyle = "#24272c";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    const x = r() * 1024;
    const y = r() * 1024;
    const len = 40 + r() * 160;
    const a = r() * Math.PI * 2;
    const light = r() > 0.5;
    ctx.strokeStyle = light ? `rgba(70,76,86,${0.15 + r() * 0.25})` : `rgba(10,11,13,${0.2 + r() * 0.3})`;
    ctx.lineWidth = 0.6 + r() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + Math.cos(a) * len * 0.3 + (r() - 0.5) * 60,
      y + Math.sin(a) * len * 0.3 + (r() - 0.5) * 60,
      x + Math.cos(a) * len * 0.7 + (r() - 0.5) * 60,
      y + Math.sin(a) * len * 0.7 + (r() - 0.5) * 60,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len
    );
    ctx.stroke();
  }
  return finish(c, 1400);
}

/** Sol : marbre noir rayé de fines veines claires */
export function floorTexture() {
  const { c, ctx } = canvas(1024, 1024);
  const r = rng(21);
  const g = ctx.createLinearGradient(0, 0, 1024, 1024);
  g.addColorStop(0, "#1b1d21");
  g.addColorStop(1, "#23262b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    let x = r() * 1024;
    let y = r() * 1024;
    ctx.strokeStyle = `rgba(200,205,215,${0.05 + r() * 0.18})`;
    ctx.lineWidth = 0.4 + r() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const a = -0.6 + r() * 0.5;
    for (let k = 0; k < 6; k++) {
      x += Math.cos(a + (r() - 0.5) * 0.8) * (10 + r() * 30);
      y += Math.sin(a + (r() - 0.5) * 0.8) * (10 + r() * 30);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return finish(c, 1200);
}

/** Écran du sol : puits d'ascenseur futuriste vu d'en haut, lumières rouges */
export function shaftTexture(ratio: number) {
  const W = 1600;
  const H = Math.round(W / ratio);
  const { c, ctx } = canvas(W, H);
  const cx = W / 2;
  const cy = H / 2;
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
  bg.addColorStop(0, "#000");
  bg.addColorStop(0.35, "#07080c");
  bg.addColorStop(1, "#1a1d24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const levels = 22;
  const rect = (k: number) => {
    const s = Math.pow(0.84, k);
    return { w: (W - 40) * s, h: (H - 40) * s, s };
  };
  for (let k = 0; k < levels; k++) {
    const r1 = rect(k);
    const r2 = rect(k + 1);
    const shade = Math.round(48 * Math.pow(0.85, k));
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.beginPath();
    ctx.rect(cx - r1.w / 2, cy - r1.h / 2, r1.w, r1.h);
    ctx.rect(cx - r2.w / 2, cy - r2.h / 2, r2.w, r2.h);
    ctx.fill("evenodd");
  }
  for (let k = 0; k <= levels; k++) {
    const r = rect(k);
    ctx.strokeStyle = `rgba(150,160,175,${0.55 * Math.pow(0.88, k)})`;
    ctx.lineWidth = Math.max(0.5, 4 * r.s);
    ctx.strokeRect(cx - r.w / 2, cy - r.h / 2, r.w, r.h);
  }
  // Garde-corps jaunes et rails
  const r0 = rect(0);
  ctx.strokeStyle = "rgba(190,150,60,0.45)";
  ctx.lineWidth = 3;
  for (const [fx, fy] of [[-0.3, -0.5], [0.3, 0.5], [-0.5, 0.25], [0.5, -0.25]] as [number, number][]) {
    ctx.beginPath();
    ctx.moveTo(cx + fx * r0.w, cy + fy * r0.h);
    ctx.lineTo(cx + fx * r0.w * 0.05, cy + fy * r0.h * 0.05);
    ctx.stroke();
  }
  for (let k = 1; k < levels; k++) {
    const r = rect(k);
    const size = Math.max(1.2, 11 * r.s);
    const alpha = Math.max(0.15, Math.pow(0.9, k));
    const spots: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, -0.5], [0, 0.5], [-0.5, 0], [0.5, 0]];
    for (const [fx, fy] of spots) {
      if (k % 2 === 0 && (fx === 0 || fy === 0)) continue;
      const x = cx + fx * r.w;
      const y = cy + fy * r.h;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 5);
      halo.addColorStop(0, `rgba(255,40,30,${0.55 * alpha})`);
      halo.addColorStop(1, "rgba(255,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
      ctx.fillStyle = `rgba(255,${120 + 60 * alpha},${110 + 40 * alpha},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finish(c);
}

function stars(ctx: CanvasRenderingContext2D, W: number, H: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const s = r() < 0.97 ? 0.4 + r() * 1.1 : 1.5 + r() * 1.8;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.65})`;
    ctx.beginPath();
    ctx.arc(r() * W, r() * H, s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Écran du plafond : ciel étoilé et Voie lactée */
export function skyTexture(ratio: number) {
  const W = 1600;
  const H = Math.round(W / ratio);
  const { c, ctx } = canvas(W, H);
  const r = rng(99);
  ctx.fillStyle = "#03050b";
  ctx.fillRect(0, 0, W, H);
  // Bande de la Voie lactée (diagonale)
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.35);
  for (let i = 0; i < 1400; i++) {
    const x = (r() - 0.5) * W * 1.4;
    const y = (r() + r() + r() - 1.5) * H * 0.12;
    const rad = 8 + r() * 40;
    const warm = r() > 0.6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, warm ? "rgba(220,170,120,0.05)" : "rgba(150,170,220,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 160; i++) {
    const x = (r() - 0.5) * W * 1.3;
    const y = (r() - 0.5) * H * 0.08;
    ctx.fillStyle = `rgba(20,12,10,${0.2 + r() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 20 + r() * 60, 4 + r() * 10, r(), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(255,250,240,${0.3 + r() * 0.6})`;
    ctx.fillRect((r() - 0.5) * W * 1.4, (r() + r() - 1) * H * 0.14, 1.2, 1.2);
  }
  ctx.restore();
  stars(ctx, W, H, 1800, 5);
  return finish(c);
}

/** Écran mural : la Terre vue depuis l'orbite */
export function earthTexture(ratio: number) {
  const W = 1600;
  const H = Math.round(W / ratio);
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = "#020309";
  ctx.fillRect(0, 0, W, H);
  stars(ctx, W, H, 1200, 11);
  const R = W * 0.9;
  const cx = W * 0.35;
  const cy = H + R * 0.72;
  // Atmosphère
  const atm = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.08);
  atm.addColorStop(0, "rgba(120,190,255,0.9)");
  atm.addColorStop(1, "rgba(40,90,255,0)");
  ctx.fillStyle = atm;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.08, 0, Math.PI * 2);
  ctx.fill();
  // Planète
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.6, R * 0.2, cx, cy, R);
  g.addColorStop(0, "#5aa8e8");
  g.addColorStop(0.6, "#1e5fa8");
  g.addColorStop(1, "#0a2350");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // Nuages
  const r = rng(3);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 260; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 1.6;
    const d = R * (0.8 + r() * 0.2);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    ctx.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 20 + r() * 80, 6 + r() * 16, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return finish(c);
}

/** Hall d'entrée : parquet chêne clair */
export function woodTexture() {
  const { c, ctx } = canvas(1024, 1024);
  const r = rng(42);
  const plankW = 128;
  for (let x = 0; x < 1024; x += plankW) {
    let y = -Math.floor(r() * 400);
    while (y < 1024) {
      const len = 300 + r() * 400;
      const base = 165 + r() * 30;
      ctx.fillStyle = `rgb(${base + 25},${base - 5},${base - 50})`;
      ctx.fillRect(x, y, plankW, len);
      for (let k = 0; k < 14; k++) {
        ctx.strokeStyle = `rgba(110,70,30,${0.06 + r() * 0.1})`;
        ctx.lineWidth = 1 + r() * 2;
        ctx.beginPath();
        const gx = x + r() * plankW;
        ctx.moveTo(gx, y);
        ctx.bezierCurveTo(gx + (r() - 0.5) * 20, y + len / 3, gx + (r() - 0.5) * 20, y + (2 * len) / 3, gx + (r() - 0.5) * 10, y + len);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(60,40,20,0.5)";
      ctx.fillRect(x, y, plankW, 2);
      y += len;
    }
    ctx.fillStyle = "rgba(60,40,20,0.5)";
    ctx.fillRect(x, 0, 2, 1024);
  }
  return finish(c, 2400);
}

/** Salle spatiale : dalles sombres avec joints lumineux discrets */
export function spaceFloorTexture() {
  const { c, ctx } = canvas(1024, 1024);
  const r = rng(77);
  ctx.fillStyle = "#14171c";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const v = 18 + r() * 8;
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(i * 256 + 2, j * 256 + 2, 252, 252);
    }
  ctx.strokeStyle = "rgba(90,170,255,0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 256, 0);
    ctx.lineTo(i * 256, 1024);
    ctx.moveTo(0, i * 256);
    ctx.lineTo(1024, i * 256);
    ctx.stroke();
  }
  return finish(c, 2400);
}

/** Panneau de signalétique (texte lumineux) */
export function signTexture(lines: string[], color = "#e8f4ff", bg = "rgba(0,0,0,0)") {
  const { c, ctx } = canvas(1024, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const n = lines.length;
  lines.forEach((l, i) => {
    const size = i === 0 ? 120 : 52;
    ctx.font = `${i === 0 ? 700 : 400} ${size}px system-ui, sans-serif`;
    ctx.fillText(l, 512, n === 1 ? 128 : 100 + i * 100 - (i === 0 ? 10 : 0));
  });
  const t = finish(c);
  return t;
}
