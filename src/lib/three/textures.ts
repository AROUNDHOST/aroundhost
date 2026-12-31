import * as THREE from "three";

export const PALETTE = {
  paper: "#F5F5F3",
  concrete: "#E8E8E6",
  carbon: "#0A0A0A",
  ink: "#171717",
  mid: "#5E5E5A",
  silver: "#C8C8C4",
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getFontStacks() {
  if (typeof window === "undefined") {
    return {
      sans: "'Archivo', 'Helvetica Neue', Arial, sans-serif",
      serif: "'Newsreader', Georgia, serif",
      mono: "'IBM Plex Mono', ui-monospace, monospace",
    };
  }
  const cs = getComputedStyle(document.documentElement);
  const sansVar = cs.getPropertyValue("--font-archivo").trim();
  const serifVar = cs.getPropertyValue("--font-newsreader").trim();
  const monoVar = cs.getPropertyValue("--font-plex-mono").trim();
  return {
    sans: sansVar ? `${sansVar}, 'Helvetica Neue', Arial, sans-serif` : "'Archivo', 'Helvetica Neue', Arial, sans-serif",
    serif: serifVar ? `${serifVar}, Georgia, serif` : "'Newsreader', Georgia, serif",
    mono: monoVar ? `${monoVar}, ui-monospace, monospace` : "'IBM Plex Mono', monospace",
  };
}

export async function ensureArtFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  const { sans, serif, mono } = getFontStacks();
  try {
    await Promise.all([
      document.fonts.load(`800 80px ${sans}`),
      document.fonts.load(`700 60px ${sans}`),
      document.fonts.load(`600 40px ${sans}`),
      document.fonts.load(`italic 400 50px ${serif}`),
      document.fonts.load(`400 40px ${serif}`),
      document.fonts.load(`400 30px ${mono}`),
      document.fonts.load(`500 30px ${mono}`),
    ]);
    await document.fonts.ready;
  } catch {
    // Fall back to system fonts if network fonts fail
  }
}

type TrackedOpts = { align?: "left" | "center" | "right" };

export function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  opts: TrackedOpts = {},
) {
  const align = opts.align ?? "center";
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  let cursor = align === "left" ? x : align === "right" ? x - total : x - total / 2;
  ctx.textAlign = "left";
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[i] + tracking;
  });
}

export function drawTrackedFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  tracking: number,
  maxWidth: number,
  baseSize: number,
  weight = 800,
  family = "sans",
  lineHeightAdjust = 0,
) {
  const stacks = getFontStacks();
  const fam = family === "mono" ? stacks.mono : family === "serif" ? stacks.serif : stacks.sans;
  let size = baseSize;
  for (let attempt = 0; attempt < 12; attempt++) {
    ctx.font = `${weight} ${size}px ${fam}`;
    const chars = Array.from(text);
    const total =
      chars.reduce((sum, c) => sum + ctx.measureText(c).width, 0) + tracking * Math.max(0, chars.length - 1);
    if (total <= maxWidth) break;
    size *= maxWidth / total * 0.97;
  }
  drawTracked(ctx, text, cx, y + lineHeightAdjust, tracking, { align: "center" });
}

export function drawBrandSymbol(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.15);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.stroke();
  const a = -Math.PI / 3;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

type CrackSegment = { x1: number; y1: number; x2: number; y2: number; w: number };

function buildCracks(w: number, h: number, seed: number, epicenters: number): { segments: CrackSegment[]; lines: number[][] } {
  const rand = mulberry32(seed);
  const segments: CrackSegment[] = [];
  const polylines: number[][] = [];

  const walk = (sx: number, sy: number, angle: number, steps: number, stepLen: number, width: number, depth: number) => {
    let x = sx;
    let y = sy;
    const pts = [x, y];
    for (let i = 0; i < steps; i++) {
      angle += (rand() - 0.5) * 0.85;
      const len = stepLen * (0.6 + rand() * 0.7);
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      const taper = Math.max(0.12, 1 - i / steps);
      segments.push({ x1: x, y1: y, x2: nx, y2: ny, w: width * taper });
      pts.push(nx, ny);
      if (depth < 2 && i > 1 && rand() < 0.22) {
        const branchAngle = angle + (rand() > 0.5 ? 1 : -1) * (0.45 + rand() * 0.65);
        walk(nx, ny, branchAngle, Math.floor(steps * 0.55), stepLen * 0.8, width * 0.65, depth + 1);
      }
      x = nx;
      y = ny;
    }
    polylines.push(pts);
  };

  for (let e = 0; e < epicenters; e++) {
    const ex = w * (0.12 + rand() * 0.76);
    const ey = h * (0.1 + rand() * 0.8);
    const rays = 4 + Math.floor(rand() * 4);
    const baseAngle = rand() * Math.PI * 2;
    for (let r = 0; r < rays; r++) {
      walk(
        ex,
        ey,
        baseAngle + (r / rays) * Math.PI * 2 + (rand() - 0.5) * 0.4,
        10 + Math.floor(rand() * 10),
        Math.min(w, h) * 0.042,
        3.6,
        0,
      );
    }
  }

  return { segments, lines: polylines };
}

/**
 * Screen-print style halftone crack field: branching fissures surrounded by a 45° halftone dot screen.
 * Drawn with crisp vector dots so there is zero shader moiré.
 */
export function drawHalftoneCracks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    seed?: number;
    epicenters?: number;
    dotPitch?: number;
    haloRadius?: number;
    dotColor?: string;
    lineColor?: string;
    maxDotScale?: number;
    region?: { x: number; y: number; w: number; h: number };
  } = {},
) {
  const pitch = opts.dotPitch ?? Math.max(7, Math.min(w, h) * 0.011);
  const halo = opts.haloRadius ?? pitch * 11;
  const maxScale = opts.maxDotScale ?? 0.46;
  const region = opts.region ?? { x: 0, y: 0, w, h };
  const { segments } = buildCracks(w, h, opts.seed ?? 71, opts.epicenters ?? 5);

  // Field sampling canvas at low resolution for fast proximity lookup
  const sampleScale = 0.25;
  const fw = Math.max(2, Math.ceil(w * sampleScale));
  const fh = Math.max(2, Math.ceil(h * sampleScale));
  const field = document.createElement("canvas");
  field.width = fw;
  field.height = fh;
  const fctx = field.getContext("2d", { willReadFrequently: true })!;
  fctx.fillStyle = "#000";
  fctx.fillRect(0, 0, fw, fh);
  fctx.strokeStyle = "#fff";
  fctx.lineCap = "round";
  for (const s of segments) {
    fctx.globalAlpha = Math.min(1, 0.45 + s.w * 0.2);
    fctx.lineWidth = Math.max(2, (s.w * 4 + halo * 0.4) * sampleScale);
    fctx.beginPath();
    fctx.moveTo(s.x1 * sampleScale, s.y1 * sampleScale);
    fctx.lineTo(s.x2 * sampleScale, s.y2 * sampleScale);
    fctx.stroke();
  }
  // Soft blur pass on field via second draw with filter if available
  const fieldBlur = document.createElement("canvas");
  fieldBlur.width = fw;
  fieldBlur.height = fh;
  const fbctx = fieldBlur.getContext("2d", { willReadFrequently: true })!;
  fbctx.filter = `blur(${Math.max(2, Math.round(halo * sampleScale * 0.55))}px)`;
  fbctx.drawImage(field, 0, 0);
  const data = fbctx.getImageData(0, 0, fw, fh).data;

  ctx.save();
  ctx.beginPath();
  ctx.rect(region.x, region.y, region.w, region.h);
  ctx.clip();

  // Fine hairline fissures
  ctx.strokeStyle = opts.lineColor ?? PALETTE.ink;
  ctx.lineCap = "round";
  for (const s of segments) {
    ctx.lineWidth = Math.max(0.7, s.w * 0.42);
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }

  // 45-degree rotated halftone grid
  ctx.fillStyle = opts.dotColor ?? PALETTE.ink;
  const diag = Math.SQRT2 * Math.max(w, h);
  const cx = region.x + region.w / 2;
  const cy = region.y + region.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const steps = Math.ceil(diag / pitch);
  for (let iy = -steps; iy <= steps; iy++) {
    const ry = iy * pitch;
    for (let ix = -steps; ix <= steps; ix++) {
      const rx = ix * pitch;
      // Inverse rotate by 45deg back into texture space
      const px = cx + (rx - ry) * Math.SQRT1_2;
      const py = cy + (rx + ry) * Math.SQRT1_2;
      if (px < region.x || px > region.x + region.w || py < region.y || py > region.y + region.h) continue;
      const fx = Math.floor(px * sampleScale);
      const fy = Math.floor(py * sampleScale);
      if (fx < 0 || fy < 0 || fx >= fw || fy >= fh) continue;
      const v = data[(fy * fw + fx) * 4] / 255;
      if (v < 0.04) continue;
      const radius = Math.sqrt(v) * pitch * maxScale;
      if (radius < 0.45) continue;
      ctx.beginPath();
      ctx.arc(px - cx, py - cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawBandLogo(ctx: CanvasRenderingContext2D, w: number, bandH: number, fontSize: number) {
  const { sans } = getFontStacks();
  ctx.fillStyle = PALETTE.carbon;
  ctx.fillRect(0, 0, w, bandH);
  ctx.font = `800 ${fontSize}px ${sans}`;
  const tracking = fontSize * 0.22;
  const text = "AROUND";
  const widths = Array.from(text).map((c) => ctx.measureText(c).width);
  const textW = widths.reduce((a, b) => a + b, 0) + tracking * 5;
  const r = fontSize * 0.34;
  const gap = fontSize * 0.55;
  const totalW = r * 2 + gap + textW;
  const startX = (w - totalW) / 2;
  drawBrandSymbol(ctx, startX + r, bandH / 2, r, PALETTE.paper);
  ctx.fillStyle = PALETTE.paper;
  drawTracked(ctx, text, startX + r * 2 + gap, bandH / 2 + fontSize * 0.355, tracking, { align: "left" });
}

function drawBarcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const rand = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  let cursor = x;
  while (cursor < x + w - 3) {
    const bw = 2 + Math.floor(rand() * 5);
    if (cursor + bw > x + w) break;
    ctx.fillRect(cursor, y, bw, h);
    cursor += bw + 2 + Math.floor(rand() * 4);
  }
  ctx.restore();
}

export function createTuckFrontCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 1434;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const { sans, serif, mono } = getFontStacks();

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  // Subtle halftone crack texture in outer side margins for tactile print depth
  drawHalftoneCracks(ctx, w, h, {
    seed: 19,
    epicenters: 3,
    dotPitch: 9,
    haloRadius: 70,
    maxDotScale: 0.36,
    lineColor: "rgba(23,23,23,0.55)",
    dotColor: "rgba(23,23,23,0.5)",
    region: { x: 0, y: 238, w: 62, h: 1150 },
  });
  drawHalftoneCracks(ctx, w, h, {
    seed: 44,
    epicenters: 3,
    dotPitch: 9,
    haloRadius: 70,
    maxDotScale: 0.36,
    lineColor: "rgba(23,23,23,0.55)",
    dotColor: "rgba(23,23,23,0.5)",
    region: { x: w - 62, y: 238, w: 62, h: 1150 },
  });

  drawBandLogo(ctx, w, 238, 108);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 270);
  ctx.lineTo(w - 76, 270);
  ctx.stroke();

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `400 23px ${mono}`;
  drawTracked(ctx, "SERIES 001 // 2500", 76, 312, 2, { align: "left" });
  drawTracked(ctx, "MILANO / IT", w - 76, 312, 2, { align: "right" });

  // Riquadro KINETIC GEOMETRY
  const rx = 76;
  const ry = 352;
  const rw = w - 152;
  const rh = 694;
  ctx.lineWidth = 4;
  ctx.strokeRect(rx, ry, rw, rh);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 14, ry + 14, rw - 28, rh - 28);

  ctx.font = `500 21px ${mono}`;
  ctx.fillStyle = PALETTE.mid;
  drawTracked(ctx, "TECHNICAL PLAYING CARDS", w / 2, ry + 68, 3);

  drawTrackedFit(ctx, "KINETIC GEOMETRY", w / 2, ry + 142, 2, rw - 96, 84, 800, "sans");

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(rx + 70, ry + 186);
  ctx.lineTo(w / 2 - 26, ry + 186);
  ctx.moveTo(w / 2 + 26, ry + 186);
  ctx.lineTo(rx + rw - 70, ry + 186);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(w / 2, ry + 186, 6, 0, Math.PI * 2);
  ctx.fill();

  // Kinetic fan geometry emblem (17 radial blades in 128° arc)
  const pivotX = w / 2;
  const pivotY = ry + 408;
  const radius = 168;
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  for (let i = 0; i < 17; i++) {
    const deg = -64 + (i / 16) * 128;
    const rad = (deg * Math.PI) / 180;
    ctx.lineWidth = i === 0 || i === 16 || i === 8 ? 2.5 : 1.4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX + Math.sin(rad) * radius, pivotY - Math.cos(rad) * radius);
    ctx.stroke();
  }
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, radius, -Math.PI / 2 - (64 * Math.PI) / 180, -Math.PI / 2 + (64 * Math.PI) / 180);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, radius * 0.62, -Math.PI / 2 - (64 * Math.PI) / 180, -Math.PI / 2 + (64 * Math.PI) / 180);
  ctx.stroke();
  ctx.fillStyle = PALETTE.carbon;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = `italic 500 50px ${serif}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.fillText("Crushed premium stock", w / 2, ry + 502);

  ctx.font = `500 40px ${mono}`;
  drawTracked(ctx, "Edition 01", w / 2, ry + 586, 4);

  // Bottom specs row
  ctx.font = `500 22px ${mono}`;
  ctx.fillStyle = PALETTE.ink;
  drawTracked(ctx, "52 + 2 CARDS", 76, 1108, 1.5, { align: "left" });
  drawTracked(ctx, "LINEN FINISH", w / 2, 1108, 1.5, { align: "center" });
  drawTracked(ctx, "0.28 MM", w - 76, 1108, 1.5, { align: "right" });

  drawBarcode(ctx, 76, 1152, 560, 96, 2500);
  ctx.font = `400 19px ${mono}`;
  drawTracked(ctx, "8 050125 000179", 76, 1272, 3, { align: "left" });

  // Circular inspection seal stamp
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(880, 1200, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(880, 1200, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `800 36px ${sans}`;
  ctx.textAlign = "center";
  ctx.fillText("01", 880, 1212);
  ctx.restore();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, 1306);
  ctx.lineTo(w - 76, 1306);
  ctx.stroke();

  ctx.font = `500 31px ${mono}`;
  ctx.fillStyle = PALETTE.ink;
  drawTracked(ctx, "Custom seal // 0001 of 2500", 76, 1366, 0.5, { align: "left" });
  ctx.font = `400 22px ${mono}`;
  drawTracked(ctx, "ITALY", w - 76, 1366, 2, { align: "right" });

  return canvas;
}

export function createTuckBackCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 1434;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const { sans, mono, serif } = getFontStacks();

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  // Halftone crack texture halo behind diagram on back
  drawHalftoneCracks(ctx, w, h, {
    seed: 88,
    epicenters: 4,
    dotPitch: 11,
    haloRadius: 130,
    maxDotScale: 0.34,
    lineColor: "rgba(23,23,23,0.35)",
    dotColor: "rgba(23,23,23,0.42)",
  });

  drawBandLogo(ctx, w, 238, 108);

  ctx.font = `800 56px ${sans}`;
  drawTracked(ctx, "ENGINEERED FOR MOTION.", w / 2, 340, 0.5);

  // 128-degree fan blueprint: 52 distinct radiating hairlines
  const px = w / 2;
  const py = 1004;
  const outerR = 490;
  ctx.save();
  // Soft paper disc behind blueprint for clean contrast
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(px, py, outerR + 38, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 52; i++) {
    const deg = -64 + (i / 51) * 128;
    const rad = (deg * Math.PI) / 180;
    ctx.strokeStyle = i % 13 === 0 || i === 51 ? PALETTE.carbon : "rgba(23,23,23,0.55)";
    ctx.lineWidth = i % 13 === 0 || i === 51 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(px + Math.sin(rad) * 56, py - Math.cos(rad) * 56);
    ctx.lineTo(px + Math.sin(rad) * outerR, py - Math.cos(rad) * outerR);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px, py, outerR, -Math.PI / 2 - (64 * Math.PI) / 180, -Math.PI / 2 + (64 * Math.PI) / 180);
  ctx.stroke();

  // Dimension arc
  const dimR = outerR + 26;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, dimR, -Math.PI / 2 - (64 * Math.PI) / 180, -Math.PI / 2 + (64 * Math.PI) / 180);
  ctx.stroke();

  ctx.font = `500 26px ${mono}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.fillText("128°", px, py - dimR - 14);
  ctx.font = `400 22px ${mono}`;
  ctx.fillText("0°", px, py - 196);
  ctx.fillText("-64°", px - 190, py - 430);
  ctx.fillText("+64°", px + 190, py - 430);

  ctx.fillStyle = PALETTE.carbon;
  ctx.beginPath();
  ctx.arc(px, py, 34, 0, Math.PI * 2);
  ctx.fill();
  drawBrandSymbol(ctx, px, py, 22, PALETTE.paper);
  ctx.restore();

  ctx.font = `italic 400 30px ${serif}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.fillText("Fifty-two cards. One continuous arc.", w / 2, 1088);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 1126);
  ctx.lineTo(w - 76, 1126);
  ctx.stroke();

  const rows: [string, string][] = [
    ["STOCK", "CRUSHED PREMIUM"],
    ["FINISH", "LINEN AIR-CUSHION"],
    ["CUT", "DIAMOND BLADE"],
  ];
  ctx.font = `400 23px ${mono}`;
  rows.forEach(([k, v], i) => {
    const yy = 1170 + i * 38;
    ctx.fillStyle = PALETTE.mid;
    drawTracked(ctx, k, 76, yy, 1.5, { align: "left" });
    ctx.fillStyle = PALETTE.ink;
    drawTracked(ctx, v, w - 76, yy, 1.5, { align: "right" });
  });

  drawBarcode(ctx, 76, 1274, 320, 70, 909);
  ctx.font = `500 28px ${mono}`;
  drawTracked(ctx, "0001 / 2500", w - 76, 1332, 1, { align: "right" });
  ctx.font = `400 21px ${mono}`;
  drawTracked(ctx, "MILANO — ITALIA", w - 76, 1366, 2, { align: "right" });

  return canvas;
}

export function createTuckSideCanvas(variant: "spine" | "plain"): HTMLCanvasElement {
  const w = 280;
  const h = 1434;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const { sans, mono } = getFontStacks();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  if (variant === "spine") {
    ctx.fillStyle = PALETTE.carbon;
    ctx.fillRect(0, 0, 52, h);
    ctx.save();
    ctx.translate(w * 0.56, h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `800 58px ${sans}`;
    drawTracked(ctx, "AROUND", -260, 20, 14);
    ctx.font = `400 26px ${mono}`;
    drawTracked(ctx, "EDITION 01", 230, 10, 4);
    ctx.restore();
    drawBrandSymbol(ctx, w * 0.56, h - 96, 30, PALETTE.ink);
  } else {
    drawHalftoneCracks(ctx, w, h, {
      seed: 31,
      epicenters: 3,
      dotPitch: 8,
      haloRadius: 85,
      maxDotScale: 0.4,
    });
    ctx.save();
    ctx.translate(w / 2, h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `700 34px ${sans}`;
    drawTracked(ctx, "KINETIC GEOMETRY", 0, 12, 5);
    ctx.restore();
    ctx.fillStyle = PALETTE.carbon;
    ctx.fillRect(0, h - 64, w, 64);
  }
  return canvas;
}

export function createLidTopCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 284;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const { sans, mono } = getFontStacks();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PALETTE.carbon;
  ctx.fillRect(0, h - 86, w, 86);
  ctx.font = `800 46px ${sans}`;
  drawTracked(ctx, "AROUND", w / 2, h - 32, 12);
  drawBrandSymbol(ctx, w / 2, 86, 42, PALETTE.ink);
  ctx.font = `500 24px ${mono}`;
  ctx.fillStyle = PALETTE.ink;
  drawTracked(ctx, "EDITION 01", w / 2 - 150, 94, 4, { align: "right" });
  drawTracked(ctx, "MILANO", w / 2 + 150, 94, 4, { align: "left" });
  return canvas;
}

export function createLidInnerCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 284;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const { sans, mono } = getFontStacks();
  ctx.fillStyle = PALETTE.concrete;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 22, w - 48, h - 44);
  ctx.fillStyle = PALETTE.ink;
  drawTrackedFit(ctx, "BREAK THE SEAL.", w / 2, 128, 1, w - 120, 62, 800, "sans");
  ctx.font = `400 24px ${mono}`;
  drawTracked(ctx, "ENGINEERED FOR MOTION // EDITION 01", w / 2, 204, 3);
  return canvas;
}

export function createSealHalfCanvas(): HTMLCanvasElement {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = PALETTE.carbon;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 68px ${getFontStacks().sans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("01", 128, 132);
  return canvas;
}

export const CARD_W = 1.26;
export const CARD_H = 1.76;
export const CARD_T = 0.0058;
export const CARD_R = 0.086;

/**
 * Dorsal design: parallel 45° diagonal lines, double frame, central AROUND Edition 01 medallion.
 */
let cachedCardBackCanvas: HTMLCanvasElement | null = null;

export function createCardBackCanvas(): HTMLCanvasElement {
  if (cachedCardBackCanvas) return cachedCardBackCanvas;
  const w = 1200;
  const h = 1676;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  const inset = 68;
  const inner = 94;

  // Clip diagonal lines inside inner frame
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(inner, inner, w - inner * 2, h - inner * 2, 46);
  ctx.clip();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(inner, inner, w - inner * 2, h - inner * 2);

  ctx.translate(w / 2, h / 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.ink;
  const pitch = 56;
  const bw = 17;
  for (let x = -1500; x <= 1500; x += pitch) {
    ctx.fillRect(x - bw / 2, -1500, bw, 3000);
  }
  ctx.restore();

  // Double frame
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, 52);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(inner, inner, w - inner * 2, h - inner * 2, 46);
  ctx.stroke();

  // Medallion halo clears stripes
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(cx, cy, 282, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(cx, cy, 268, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.stroke();

  // Instrument tick marks
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = 252;
    const r2 = i % 5 === 0 ? 263 : 258;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Solid center medallion
  ctx.fillStyle = PALETTE.carbon;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.fill();

  drawBrandSymbol(ctx, cx, cy - 96, 28, PALETTE.paper);

  const { sans, serif } = getFontStacks();
  ctx.fillStyle = PALETTE.paper;
  drawTrackedFit(ctx, "AROUND", cx, cy + 8, 8, 320, 62, 800, "sans");

  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 96, cy + 44);
  ctx.lineTo(cx + 96, cy + 44);
  ctx.stroke();

  ctx.font = `italic 400 42px ${serif}`;
  ctx.textAlign = "center";
  ctx.fillText("Edition 01", cx, cy + 106);

  cachedCardBackCanvas = canvas;
  return canvas;
}

export type SuitKind = "spades" | "hearts" | "clubs" | "diamonds";
export const SUITS: SuitKind[] = ["spades", "hearts", "clubs", "diamonds"];
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export function drawSuitShape(ctx: CanvasRenderingContext2D, suit: SuitKind, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.carbon;
  ctx.strokeStyle = PALETTE.carbon;
  ctx.beginPath();

  if (suit === "spades") {
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(16, -28, 44, -8, 44, 12);
    ctx.bezierCurveTo(44, 30, 28, 36, 14, 30);
    ctx.bezierCurveTo(8, 27, 5, 24, 4, 20);
    ctx.lineTo(12, 48);
    ctx.lineTo(-12, 48);
    ctx.lineTo(-4, 20);
    ctx.bezierCurveTo(-5, 24, -8, 27, -14, 30);
    ctx.bezierCurveTo(-28, 36, -44, 30, -44, 12);
    ctx.bezierCurveTo(-44, -8, -16, -28, 0, -52);
    ctx.closePath();
    ctx.fill();
  } else if (suit === "hearts") {
    ctx.moveTo(0, 46);
    ctx.bezierCurveTo(-14, 28, -46, 6, -46, -16);
    ctx.bezierCurveTo(-46, -38, -22, -46, -8, -34);
    ctx.bezierCurveTo(-3, -30, -1, -26, 0, -24);
    ctx.bezierCurveTo(1, -26, 3, -30, 8, -34);
    ctx.bezierCurveTo(22, -46, 46, -38, 46, -16);
    ctx.bezierCurveTo(46, 6, 14, 28, 0, 46);
    ctx.closePath();
    ctx.fill();
  } else if (suit === "clubs") {
    ctx.arc(0, -24, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-23, 10, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(23, 10, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, 8);
    ctx.lineTo(-13, 48);
    ctx.lineTo(13, 48);
    ctx.lineTo(5, 8);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.moveTo(0, -54);
    ctx.lineTo(38, 0);
    ctx.lineTo(0, 54);
    ctx.lineTo(-38, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const PIP_LAYOUTS: Record<string, [number, number][]> = {
  "2": [[0, -1], [0, 1]],
  "3": [[0, -1], [0, 0], [0, 1]],
  "4": [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  "5": [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  "6": [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  "7": [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  "8": [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [0, 0.5], [-1, 1], [1, 1]],
  "9": [[-1, -1], [1, -1], [-1, -0.33], [1, -0.33], [0, 0], [-1, 0.33], [1, 0.33], [-1, 1], [1, 1]],
  "10": [[-1, -1], [1, -1], [0, -0.66], [-1, -0.33], [1, -0.33], [-1, 0.33], [1, 0.33], [0, 0.66], [-1, 1], [1, 1]],
};

function drawCourtArt(ctx: CanvasRenderingContext2D, rank: string, suit: SuitKind, cx: number, cy: number) {
  const w = 230;
  const h = 336;
  ctx.save();
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 4;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - w / 2 + 10, cy - h / 2 + 10, w - 20, h - 20);

  // Fine diagonal background hatching inside cartouche
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - w / 2 + 12, cy - h / 2 + 12, w - 24, h - 24);
  ctx.clip();
  ctx.strokeStyle = "rgba(23,23,23,0.16)";
  ctx.lineWidth = 1.5;
  for (let i = -h; i < w + h; i += 14) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + i, cy - h / 2);
    ctx.lineTo(cx - w / 2 + i + h, cy + h / 2);
    ctx.stroke();
  }
  ctx.restore();

  // White medallion field for geometric court emblem
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = PALETTE.carbon;
  ctx.strokeStyle = PALETTE.carbon;
  if (rank === "K") {
    // Geometric crown + cross
    ctx.beginPath();
    ctx.moveTo(cx - 58, cy - 10);
    ctx.lineTo(cx - 66, cy - 54);
    ctx.lineTo(cx - 30, cy - 30);
    ctx.lineTo(cx, cy - 64);
    ctx.lineTo(cx + 30, cy - 30);
    ctx.lineTo(cx + 66, cy - 54);
    ctx.lineTo(cx + 58, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 52, cy + 4, 104, 14);
    ctx.fillRect(cx - 4, cy + 24, 8, 44);
    ctx.fillRect(cx - 18, cy + 34, 36, 8);
  } else if (rank === "Q") {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 54, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 34, Math.PI, 0);
    ctx.stroke();
    ctx.fillRect(cx - 60, cy - 4, 120, 10);
    ctx.beginPath();
    ctx.arc(cx, cy + 34, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 34, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // J — interlocking triangles
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0 + cx, cy - 54);
    ctx.lineTo(cx + 50, cy + 36);
    ctx.lineTo(cx - 50, cy + 36);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 54);
    ctx.lineTo(cx + 50, cy - 36);
    ctx.lineTo(cx - 50, cy - 36);
    ctx.closePath();
    ctx.stroke();
  }

  drawSuitShape(ctx, suit, cx, cy - h / 2 + 42, 34);
  drawSuitShape(ctx, suit, cx, cy + h / 2 - 42, 34);
  ctx.restore();
}

export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 7;
export const ATLAS_CELL_W = 418;
export const ATLAS_CELL_H = 584;

let cachedAtlasCanvas: HTMLCanvasElement | null = null;

export function createFaceAtlasCanvas(): HTMLCanvasElement {
  if (cachedAtlasCanvas) return cachedAtlasCanvas;
  const w = ATLAS_COLS * ATLAS_CELL_W;
  const h = ATLAS_ROWS * ATLAS_CELL_H;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  const { sans } = getFontStacks();

  for (let index = 0; index < 52; index++) {
    const col = index % ATLAS_COLS;
    const row = Math.floor(index / ATLAS_COLS);
    const ox = col * ATLAS_CELL_W;
    const oy = row * ATLAS_CELL_H;
    const suit = SUITS[Math.floor(index / 13)];
    const rank = RANKS[index % 13];

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, ATLAS_CELL_W - 4, ATLAS_CELL_H - 4);
    ctx.clip();
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(ox, oy, ATLAS_CELL_W, ATLAS_CELL_H);

    // Corner indices (top-left + 180° mirrored bottom-right)
    const drawCorner = () => {
      ctx.fillStyle = PALETTE.carbon;
      ctx.font = `800 ${rank === "10" ? 54 : 68}px ${sans}`;
      drawTracked(ctx, rank, ox + 38, oy + 112, rank === "10" ? -3 : 0, { align: "left" });
      drawSuitShape(ctx, suit, ox + 72, oy + 154, 42);
    };
    drawCorner();
    ctx.save();
    ctx.translate(ox + ATLAS_CELL_W / 2, oy + ATLAS_CELL_H / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-(ox + ATLAS_CELL_W / 2), -(oy + ATLAS_CELL_H / 2));
    drawCorner();
    ctx.restore();

    if (rank === "A") {
      ctx.strokeStyle = PALETTE.carbon;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox + ATLAS_CELL_W / 2, oy + ATLAS_CELL_H / 2, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + ATLAS_CELL_W / 2, oy + ATLAS_CELL_H / 2, 120, 0, Math.PI * 2);
      ctx.stroke();
      drawSuitShape(ctx, suit, ox + ATLAS_CELL_W / 2, oy + ATLAS_CELL_H / 2, 138);
    } else if (rank === "J" || rank === "Q" || rank === "K") {
      drawCourtArt(ctx, rank, suit, ox + ATLAS_CELL_W / 2, oy + ATLAS_CELL_H / 2);
    } else {
      const layout = PIP_LAYOUTS[rank] ?? [];
      const cx = ox + ATLAS_CELL_W / 2;
      const cy = oy + ATLAS_CELL_H / 2;
      for (const [gx, gy] of layout) {
        const px = cx + gx * 76;
        const py = cy + gy * 132;
        if (gy > 0.05) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.PI);
          drawSuitShape(ctx, suit, 0, 0, 56);
          ctx.restore();
        } else {
          drawSuitShape(ctx, suit, px, py, 56);
        }
      }
    }

    ctx.restore();
  }
  cachedAtlasCanvas = canvas;
  return canvas;
}

export function atlasUVTransform(cardIndex: number) {
  const col = cardIndex % ATLAS_COLS;
  const row = Math.floor(cardIndex / ATLAS_COLS);
  return { col, row, cols: ATLAS_COLS, rows: ATLAS_ROWS };
}

export function createLinenNormalCanvas(size = 256): HTMLCanvasElement {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  const data = image.data;
  const cells = 16;

  const heightAt = (u: number, v: number) => {
    // Pillow dimples from air-cushion embossing + fine linen cross weave
    const px = (u % 1) * cells;
    const py = (v % 1) * cells;
    const fx = px - Math.floor(px) - 0.5;
    const fy = py - Math.floor(py) - 0.5;
    const pillow = Math.exp(-(fx * fx + fy * fy) * 14);
    const weave = Math.sin(u * Math.PI * 2 * cells * 4) * 0.06 + Math.sin(v * Math.PI * 2 * cells * 4) * 0.06;
    return pillow + weave;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const dx = (heightAt(u + 1 / size, v) - heightAt(u - 1 / size, v)) * 1.6;
      const dy = (heightAt(u, v + 1 / size) - heightAt(u, v - 1 / size)) * 1.6;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function createInkMacroCanvas(): HTMLCanvasElement {
  const w = 1400;
  const h = 1954;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);

  // Dense soy-ink diagonal filaments
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = PALETTE.carbon;
  for (let y = -1600; y < 1600; y += 64) {
    ctx.fillRect(-1600, y, 3200, 26);
  }
  ctx.restore();

  // Paper grain micro specks in ink
  const rand = mulberry32(404);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? "rgba(245,245,243,0.18)" : "rgba(10,10,10,0.08)";
    ctx.fillRect(x, y, 1.6, 1.6);
  }

  // Frame and medallion outline printed in black
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 14;
  ctx.strokeRect(78, 78, w - 156, h - 156);
  ctx.lineWidth = 3;
  ctx.strokeRect(104, 104, w - 208, h - 208);

  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 330, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.carbon;
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 304, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.carbon;
  drawTrackedFit(ctx, "AROUND", w / 2, h / 2 - 10, 12, 480, 96, 800, "sans");
  ctx.font = `italic 400 54px ${getFontStacks().serif}`;
  ctx.textAlign = "center";
  ctx.fillText("Edition 01", w / 2, h / 2 + 88);

  return canvas;
}

export function createPaperFiberCanvas(baseColor = "#F5F5F3", seed = 77): HTMLCanvasElement {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(seed);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 2 + rand() * 9;
    const a = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.45 ? "rgba(23,23,23,0.075)" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = 0.8 + rand() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  return canvas;
}

export function toCanvasTexture(canvas: HTMLCanvasElement, anisotropy = 8, repeat = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function toDataTextureFromNormal(canvas: HTMLCanvasElement, anisotropy = 4) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}
