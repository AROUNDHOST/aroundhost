// Generates a static Poincaré map + 6px halftone poster for reduced-motion / non-WebGL2 fallback.
// Pure Node (no dependencies). Run: node scripts/studio/render-poincare-static.mjs
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const W = 1600;
const H = 900;
const N = 300;
const T = 10;
const A = 0.1;
const EPS = 0.25;
const OMEGA = (2 * Math.PI) / 10;

function velocity(x, y, t, out) {
  const a = EPS * Math.sin(OMEGA * t);
  const b = 1 - 2 * EPS * Math.sin(OMEGA * t);
  const f = a * x * x + b * x;
  out[0] = -Math.PI * A * Math.sin(Math.PI * f) * Math.cos(Math.PI * y);
  out[1] = Math.PI * A * Math.cos(Math.PI * f) * Math.sin(Math.PI * y) * (2 * a * x + b);
}

const k1 = [0, 0], k2 = [0, 0], k3 = [0, 0], k4 = [0, 0];
function rk4(p, i, t, h) {
  const o = i * 2;
  const x = p[o], y = p[o + 1];
  velocity(x, y, t, k1);
  velocity(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], t + 0.5 * h, k2);
  velocity(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], t + 0.5 * h, k3);
  velocity(x + h * k3[0], y + h * k3[1], t + h, k4);
  p[o] = Math.min(1.9995, Math.max(0.0005, x + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])));
  p[o + 1] = Math.min(0.9995, Math.max(0.0005, y + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])));
}

function halton(index, base) {
  let f = 1, r = 0, i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

const particles = new Float64Array(N * 2);
for (let i = 0; i < N; i++) {
  particles[i * 2] = 0.05 + 1.9 * halton(i + 1, 2);
  particles[i * 2 + 1] = 0.05 + 0.9 * halton(i + 1, 3);
}

const density = new Float32Array(W * H);
const splat = (u, v, weight) => {
  const px = u * W - 0.5;
  const py = (1 - v) * H - 0.5;
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  for (let dy = -1; dy <= 2; dy++) {
    for (let dx = -1; dx <= 2; dx++) {
      const x = x0 + dx;
      const y = y0 + dy;
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const wx = Math.max(0, 1.2 - Math.abs(px - x));
      const wy = Math.max(0, 1.2 - Math.abs(py - y));
      density[y * W + x] += weight * wx * wy;
    }
  }
};

const PERIODS = 180;
const SUBSTEPS = 100;
const h = T / SUBSTEPS;
for (let k = 0; k < PERIODS; k++) {
  for (let s = 0; s < SUBSTEPS; s++) {
    const t = k * T + s * h;
    for (let i = 0; i < N; i++) rk4(particles, i, t, h);
  }
  for (let i = 0; i < N; i++) {
    splat(particles[i * 2] * 0.5, particles[i * 2 + 1], 1.0);
  }
}

// Light separable smoothing so island curves read cleanly through the 6px halftone screen
const tmp = new Float32Array(W * H);
const blurred = new Float32Array(W * H);
const kernel = [0.06, 0.12, 0.19, 0.26, 0.19, 0.12, 0.06];
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let k = -3; k <= 3; k++) {
      const xx = Math.min(W - 1, Math.max(0, x + k));
      sum += density[y * W + xx] * kernel[k + 3];
    }
    tmp[y * W + x] = sum;
  }
}
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let k = -3; k <= 3; k++) {
      const yy = Math.min(H - 1, Math.max(0, y + k));
      sum += tmp[yy * W + x] * kernel[k + 3];
    }
    blurred[y * W + x] = sum;
  }
}

const sampleVals = [];
for (let i = 0; i < blurred.length; i += 7) {
  if (blurred[i] > 0) sampleVals.push(blurred[i]);
}
sampleVals.sort((a, b) => a - b);
const norm = sampleVals[Math.floor(sampleVals.length * 0.985)] || 1;

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const raw = Buffer.alloc((W * 4 + 1) * H);
const pitch = 6;
const bg = [10, 10, 10];
const fg = [245, 245, 243];

for (let y = 0; y < H; y++) {
  const rowOffset = y * (W * 4 + 1);
  raw[rowOffset] = 0;
  for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W;
    const v = 1 - (y + 0.5) / H;

    const rawDensity = blurred[y * W + x] / norm;
    let lum = Math.min(1.4, Math.pow(Math.min(1, rawDensity), 0.8) * 1.25);
    lum = Math.min(1, lum);

    // Regional brightness caps: 15% left copy zone, 35% right box zone, 50% elsewhere
    const textMask = 1 - smoothstep(0.43, 0.49, u);
    const boxMask =
      smoothstep(0.47, 0.54, u) * (1 - smoothstep(0.94, 0.99, u)) *
      smoothstep(0.06, 0.14, v) * (1 - smoothstep(0.86, 0.94, v));
    let cap = 0.5;
    cap = cap + (0.35 - cap) * boxMask;
    cap = cap + (0.15 - cap) * textMask;
    const cov = Math.min(lum, cap);

    let radius;
    if (cov <= 0.8) {
      radius = Math.sqrt(cov / Math.PI) * pitch;
    } else {
      const t = (cov - 0.8) / 0.2;
      radius = (Math.sqrt(0.8 / Math.PI) + t * (0.72 - Math.sqrt(0.8 / Math.PI))) * pitch;
    }

    const cx = ((x + 0.5) % pitch) - pitch / 2;
    const cy = ((y + 0.5) % pitch) - pitch / 2;
    const dist = Math.hypot(cx, cy);
    const t = Math.min(1, Math.max(0, (radius - dist) / 0.75 + 0.5));
    const aa = t * t * (3 - 2 * t);

    const o = rowOffset + 1 + x * 4;
    raw[o] = Math.round(bg[0] + (fg[0] - bg[0]) * aa);
    raw[o + 1] = Math.round(bg[1] + (fg[1] - bg[1]) * aa);
    raw[o + 2] = Math.round(bg[2] + (fg[2] - bg[2]) * aa);
    raw[o + 3] = 255;
  }
}

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outPath = path.resolve("public/images/hero-poincare-static.png");
fs.writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${(png.length / 1024).toFixed(1)} KB)`);
