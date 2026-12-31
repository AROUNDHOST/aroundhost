// WebGL2 black & white double-gyre hero background.
// Level 1: semi-Lagrangian ink advection (ping-pong framebuffers) on [0,2] x [0,1].
// Level 2: 300 particles (120 mobile), RK4 double-gyre integration, 20 phase-shifted groups,
//          each with its own buffer (texture array layer) of 30 dissolving period slots,
//          pre-computed for 30 periods at startup. Pure field (mouse never alters Poincaré).
// Level 3: 12-18 metaball bubbles (8 mobile) advected by the flow + mouse vortex, lens refraction.
// Output: #0A0A0A + #F5F5F3 halftone dots (6 CSS px pitch), brightness caps 15% text / 35% box.

export interface DoubleGyreEngineHandle {
  destroy: () => void;
}

const A = 0.1;
const EPS = 0.25;
const PERIOD = 10;
const OMEGA = (2 * Math.PI) / PERIOD;
const GROUPS = 20;
const HISTORY_PERIODS = 30;
const SUBSTEPS_PER_PERIOD = 80; // 80 / 20 = 4 steps between group sample times -> exact landing
const MAX_BUBBLES = 16;

const BG: [number, number, number] = [10, 10, 10];
const FG: [number, number, number] = [245, 245, 243];

// ---------------------------------------------------------------------------
// Shaders (GLSL ES 3.00)
// ---------------------------------------------------------------------------

const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FIELD_COMMON = `
const float PI = 3.141592653589793;
const float GYRE_A = ${A.toFixed(4)};
const float GYRE_EPS = ${EPS.toFixed(4)};
const float GYRE_OMEGA = ${OMEGA.toFixed(10)};

// Double gyre on domain [0,2] x [0,1]
vec2 gyreVelocity(vec2 p, float t) {
  float s = sin(GYRE_OMEGA * t);
  float a = GYRE_EPS * s;
  float b = 1.0 - 2.0 * GYRE_EPS * s;
  float f = a * p.x * p.x + b * p.x;
  float u = -PI * GYRE_A * sin(PI * f) * cos(PI * p.y);
  float v =  PI * GYRE_A * cos(PI * f) * sin(PI * p.y) * (2.0 * a * p.x + b);
  return vec2(u, v);
}
`;

const ADVECT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uInk;
uniform float uDt;
uniform float uTime;   // time at start of this advection step
uniform float uAspect; // css width / css height
uniform vec4 uVortex;  // xy = screen uv (y up), z = signed strength, w = radius (screen-height units)

${FIELD_COMMON}

// Divergence-free Lamb-Oseen-like swirl in screen space, converted to domain velocity
vec2 vortexDomainVel(vec2 p) {
  float strength = uVortex.z;
  if (abs(strength) < 0.0005) return vec2(0.0);
  vec2 sp = vec2(p.x * 0.5 * uAspect, p.y);
  vec2 vc = vec2(uVortex.x * uAspect, uVortex.y);
  vec2 r = sp - vc;
  float R = uVortex.w;
  float q = dot(r, r) / (R * R);
  vec2 perp = vec2(-r.y, r.x) / R;
  vec2 vSp = strength * perp * exp(-q) * 0.36;
  return vec2(2.0 * vSp.x / uAspect, vSp.y);
}

vec2 totalVel(vec2 p, float t) {
  vec2 v = gyreVelocity(p, t) + vortexDomainVel(p);
  // Soft containment inside the domain [0,2] x [0,1]
  float margin = 0.06;
  if (p.x < margin) v.x += (margin - p.x) * 2.2;
  if (p.x > 2.0 - margin) v.x -= (p.x - (2.0 - margin)) * 2.2;
  if (p.y < margin) v.y += (margin - p.y) * 3.0;
  if (p.y > 1.0 - margin) v.y -= (p.y - (1.0 - margin)) * 3.0;
  return v;
}

float emitter(vec2 uv, vec2 centerDomain, float radiusScreen) {
  vec2 cUv = vec2(centerDomain.x * 0.5, centerDomain.y);
  vec2 d = (uv - cUv) * vec2(uAspect, 1.0);
  float r2 = dot(d, d);
  return exp(-r2 / (radiusScreen * radiusScreen));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 domain = vec2(vUv.x * 2.0, vUv.y);

  // Semi-Lagrangian backtrace: 4 midpoint RK2 substeps from t + dt back to t
  float h = -uDt / 4.0;
  float tEnd = uTime + uDt;
  vec2 pos = domain;
  for (int i = 0; i < 4; i++) {
    float tStart = tEnd + float(i) * h;
    float tMid = tStart + 0.5 * h;
    vec2 v1 = totalVel(pos, tMid);
    vec2 mid = pos + 0.5 * h * v1;
    vec2 v2 = totalVel(mid, tMid);
    pos += h * v2;
  }

  vec2 prevUv = vec2(pos.x * 0.5, pos.y);
  float prev = texture(uInk, clamp(prevUv, vec2(0.001), vec2(0.999))).r;

  // Fade softly near domain walls so ink never forms static border lines
  float wall = smoothstep(0.0, 0.055, pos.x) * (1.0 - smoothstep(1.945, 2.0, pos.x))
             * smoothstep(0.0, 0.055, pos.y) * (1.0 - smoothstep(0.945, 1.0, pos.y));

  // Slight dissipation (~6 s time constant -> long stretching smoke filaments)
  float ink = prev * exp(-0.16 * uDt) * mix(0.95, 1.0, wall);

  // Continuous light injection from slowly drifting sources -> folding filaments
  float t = uTime + 0.5 * uDt;
  vec2 e1 = vec2(0.42 + 0.26 * sin(0.19 * t), 0.52 + 0.26 * sin(0.15 * t + 1.2));
  vec2 e2 = vec2(1.58 + 0.26 * sin(0.17 * t + 2.4), 0.48 + 0.26 * cos(0.21 * t + 0.5));
  vec2 e3 = vec2(1.0 + 0.14 * sin(0.13 * t + 0.7), 0.5 + 0.28 * cos(0.16 * t));
  vec2 e4 = vec2(0.62 + 0.2 * cos(0.14 * t + 0.4), 0.3 + 0.18 * sin(0.21 * t + 2.0));
  vec2 e5 = vec2(1.38 + 0.2 * cos(0.16 * t + 1.7), 0.7 + 0.18 * sin(0.18 * t + 0.9));
  float inj = 1.35 * emitter(vUv, e1, 0.058)
            + 1.35 * emitter(vUv, e2, 0.058)
            + 0.95 * emitter(vUv, e3, 0.048)
            + 1.05 * emitter(vUv, e4, 0.05)
            + 1.05 * emitter(vUv, e5, 0.05);
  ink += inj * uDt;

  // Subtle ink pull along mouse vortex ring so stirring is visible even in clear water
  if (abs(uVortex.z) > 0.001) {
    vec2 sp = vec2(vUv.x * uAspect, vUv.y);
    vec2 vc = vec2(uVortex.x * uAspect, uVortex.y);
    float d = length(sp - vc) / uVortex.w;
    float rq = (d - 0.75) / 0.32;
    float ring = exp(-rq * rq);
    ink += ring * abs(uVortex.z) * 0.16 * uDt;
  }

  // Tiny dither prevents 8-bit quantization sticking (no-op quality cost on float FBOs)
  float n = (hash12(gl_FragCoord.xy + fract(uTime * 0.37) * 91.0) - 0.5) / 255.0;
  ink = max(0.0, min(ink + n * 0.35, 3.0));

  outColor = vec4(ink, 0.0, 0.0, 1.0);
}
`;

const POINCARE_VERT = `#version 300 es
precision highp float;
precision highp sampler2DArray;

uniform sampler2DArray uHist; // x: particle in group, y: 30-period ring slot, z: group (20 layers)
uniform int uPerGroup;
uniform float uTime;
uniform float uPointSize;

out float vAlpha;

void main() {
  int perLayer = uPerGroup * ${HISTORY_PERIODS};
  int g = gl_VertexID / perLayer;
  int rem = gl_VertexID - g * perLayer;
  int slot = rem / uPerGroup;
  int p = rem - slot * uPerGroup;

  vec4 h = texelFetch(uHist, ivec3(p, slot, g), 0);
  float agePeriods = (uTime - h.z) / ${PERIOD.toFixed(1)};

  if (h.w < 0.5 || agePeriods < 0.0 || agePeriods >= float(${HISTORY_PERIODS})) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    return;
  }

  float fadeOut = pow(clamp(1.0 - agePeriods / float(${HISTORY_PERIODS}), 0.0, 1.0), 1.3);
  // Gentle 0.55 s bloom-in so points never pop/flash
  float bloomIn = smoothstep(0.0, 0.055, agePeriods);
  vAlpha = fadeOut * bloomIn;

  vec2 uv = vec2(h.x * 0.5, h.y);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = uPointSize;
}
`;

const POINCARE_FRAG = `#version 300 es
precision highp float;
in float vAlpha;
out vec4 outColor;

void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  float w = exp(-3.2 * r2) * (1.0 - r2);
  outColor = vec4(vAlpha * w * 0.55, 0.0, 0.0, 0.0);
}
`;

const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

const float PI = 3.141592653589793;

uniform sampler2D uInk;
uniform sampler2D uPoincare;
uniform float uAspect;
uniform float uDpr;
uniform int uBubbleCount;
uniform vec4 uBubbles[${MAX_BUBBLES}]; // xy = screen uv, z = radius (screen-height units), w = seed
uniform vec4 uTextRect; // u0, v0, u1, v1 (bottom-up UV)
uniform vec4 uBoxRect;

// Mask is exactly 1.0 across [r.x, r.z] x [r.y, r.w] and feathers ONLY outside the rect,
// guaranteeing the cap holds strictly behind every glyph and across the whole box area.
float rectMask(vec2 uv, vec4 r, float feather) {
  float mx = smoothstep(r.x - feather, r.x, uv.x)
           * (1.0 - smoothstep(r.z, r.z + feather, uv.x));
  float my = smoothstep(r.y - feather, r.y, uv.y)
           * (1.0 - smoothstep(r.w, r.w + feather, uv.y));
  return mx * my;
}

void main() {
  // Level 3: metaball field & analytic gradient (compact support -> merges & separates)
  float field = 0.0;
  vec2 grad = vec2(0.0);
  for (int i = 0; i < ${MAX_BUBBLES}; i++) {
    if (i >= uBubbleCount) break;
    vec4 b = uBubbles[i];
    float R = b.z;
    float S = R * 2.35;
    vec2 d = (vUv - b.xy) * vec2(uAspect, 1.0);
    float d2 = dot(d, d);
    if (d2 < S * S) {
      float q = max(0.0, 1.0 - d2 / (S * S));
      float k = 1.8205 * b.w; // b.w carries per-bubble field scale (see CPU)
      field += k * q * q * q;
      grad += (-6.0 * k * q * q / (S * S)) * d;
    }
  }

  float inside = smoothstep(0.96, 1.04, field);
  // Thin light border at isosurface field = 1
  float rimBand = (field - 1.0) / 0.07;
  float rim = exp(-rimBand * rimBand);

  // Lens refraction: interior almost transparent, shifts underlying ink & points slightly
  vec2 lensUv = clamp(vUv + grad * (0.00016 * inside), vec2(0.002), vec2(0.998));

  float inkRaw = texture(uInk, lensUv).r;
  float poinRaw = texture(uPoincare, lensUv).r;

  float smokeLum = (1.0 - exp(-inkRaw * 2.2)) * 0.62;
  float poinLum = (1.0 - exp(-poinRaw * 3.2)) * 0.95;

  // Screen blend smoke + Poincaré, plus crisp thin bubble rims and faint interior lens body
  float lum = smokeLum + poinLum - smokeLum * poinLum;
  lum += rim * 0.62 + inside * 0.012;
  lum = 1.0 - exp(-lum * 1.08);

  // Regional brightness caps (dot area coverage == mean luminance in AM screening):
  // <= 15% behind text, <= 35% around 3D box, ambient <= 52% elsewhere. No bright flashes.
  float cap = 0.52;
  float boxM = rectMask(vUv, uBoxRect, 0.055);
  cap = mix(cap, 0.35, boxM);
  float textM = rectMask(vUv, uTextRect, 0.04);
  cap = mix(cap, 0.15, textM);

  float cov = min(max(lum, 0.0), cap);

  // Halftone screen: 6 CSS px pitch, exact #0A0A0A background and #F5F5F3 dots
  float pitch = 6.0 * uDpr;
  vec2 cell = mod(gl_FragCoord.xy, pitch) - pitch * 0.5;
  float dist = length(cell);
  float radius = sqrt(cov / PI) * pitch;
  float aa = max(0.45 * uDpr, radius * 0.12);
  float dotMask = (1.0 - smoothstep(radius - aa, radius + aa, dist)) * smoothstep(0.0, 0.025, cov);

  vec3 bg = vec3(${(BG[0] / 255).toFixed(5)}, ${(BG[1] / 255).toFixed(5)}, ${(BG[2] / 255).toFixed(5)});
  vec3 fg = vec3(${(FG[0] / 255).toFixed(5)}, ${(FG[1] / 255).toFixed(5)}, ${(FG[2] / 255).toFixed(5)});
  outColor = vec4(mix(bg, fg, dotMask), 1.0);
}
`;

// ---------------------------------------------------------------------------
// CPU math helpers
// ---------------------------------------------------------------------------

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

function gyreVel(x: number, y: number, t: number, out: [number, number]): void {
  const s = Math.sin(OMEGA * t);
  const a = EPS * s;
  const b = 1 - 2 * EPS * s;
  const f = a * x * x + b * x;
  out[0] = -Math.PI * A * Math.sin(Math.PI * f) * Math.cos(Math.PI * y);
  out[1] = Math.PI * A * Math.cos(Math.PI * f) * Math.sin(Math.PI * y) * (2 * a * x + b);
}

interface ProgramInfo {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface RenderTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

function createProgramInfo(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string,
  uniformNames: string[],
): ProgramInfo | null {
  const compile = (type: number, src: string): WebGLShader | null => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("DoubleGyre shader compile error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("DoubleGyre program link error:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    uniforms[name] =
      gl.getUniformLocation(program, name) ??
      gl.getUniformLocation(program, `${name}[0]`);
  }
  return { program, uniforms };
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export function createDoubleGyreEngine(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
): DoubleGyreEngineHandle | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("EXT_color_buffer_half_float");

  const advectProg = createProgramInfo(gl, FULLSCREEN_VERT, ADVECT_FRAG, [
    "uInk",
    "uDt",
    "uTime",
    "uAspect",
    "uVortex",
  ]);
  const poincareProg = createProgramInfo(gl, POINCARE_VERT, POINCARE_FRAG, [
    "uHist",
    "uPerGroup",
    "uTime",
    "uPointSize",
  ]);
  const compositeProg = createProgramInfo(gl, FULLSCREEN_VERT, COMPOSITE_FRAG, [
    "uInk",
    "uPoincare",
    "uAspect",
    "uDpr",
    "uBubbleCount",
    "uBubbles",
    "uTextRect",
    "uBoxRect",
  ]);

  if (!advectProg || !poincareProg || !compositeProg) {
    if (advectProg) gl.deleteProgram(advectProg.program);
    if (poincareProg) gl.deleteProgram(poincareProg.program);
    if (compositeProg) gl.deleteProgram(compositeProg.program);
    return null;
  }

  const vao = gl.createVertexArray();
  if (!vao) {
    gl.deleteProgram(advectProg.program);
    gl.deleteProgram(poincareProg.program);
    gl.deleteProgram(compositeProg.program);
    return null;
  }

  // Separate layer (buffer) per group, 30 ring slots (periods), P particles per slot
  const perGroup = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches ? 6 : 15;
  const histTex = gl.createTexture();
  if (!histTex) {
    gl.deleteVertexArray(vao);
    gl.deleteProgram(advectProg.program);
    gl.deleteProgram(poincareProg.program);
    gl.deleteProgram(compositeProg.program);
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, histTex);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    gl.RGBA32F,
    perGroup,
    HISTORY_PERIODS,
    GROUPS,
    0,
    gl.RGBA,
    gl.FLOAT,
    null,
  );

  return initDoubleGyreScene({
    gl,
    vao,
    histTex,
    advectProg,
    poincareProg,
    compositeProg,
    canvas,
    root,
  });
}

interface EngineDeps {
  gl: WebGL2RenderingContext;
  vao: WebGLVertexArrayObject;
  histTex: WebGLTexture;
  advectProg: ProgramInfo;
  poincareProg: ProgramInfo;
  compositeProg: ProgramInfo;
  canvas: HTMLCanvasElement;
  root: HTMLElement;
}

function initDoubleGyreScene(deps: EngineDeps): DoubleGyreEngineHandle {
  const { gl, vao, histTex, advectProg, poincareProg, compositeProg, canvas, root } = deps;
  let useHalfFloat = true;

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.STENCIL_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DITHER);
  gl.clearColor(BG[0] / 255, BG[1] / 255, BG[2] / 255, 1);

  // --- Particle configuration (20 groups: 15 each = 300 desktop, 6 each = 120 mobile) ---
  const isMobile = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
  const perGroup = isMobile ? 6 : 15;
  const particleCount = perGroup * GROUPS;
  const bubbleCount = isMobile ? 8 : 16;

  const particles = new Float32Array(particleCount * 2);
  for (let i = 0; i < particleCount; i++) {
    particles[i * 2] = 0.04 + 1.92 * halton(i + 1, 2);
    particles[i * 2 + 1] = 0.04 + 0.92 * halton(i + 1, 3);
  }

  const k1: [number, number] = [0, 0];
  const k2: [number, number] = [0, 0];
  const k3: [number, number] = [0, 0];
  const k4: [number, number] = [0, 0];

  function rk4Particle(p: Float32Array, idx: number, t: number, h: number): void {
    const o = idx * 2;
    const x = p[o];
    const y = p[o + 1];
    gyreVel(x, y, t, k1);
    gyreVel(x + 0.5 * h * k1[0], y + 0.5 * h * k1[1], t + 0.5 * h, k2);
    gyreVel(x + 0.5 * h * k2[0], y + 0.5 * h * k2[1], t + 0.5 * h, k3);
    gyreVel(x + h * k3[0], y + h * k3[1], t + h, k4);
    p[o] = clamp(x + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), 0.0005, 1.9995);
    p[o + 1] = clamp(y + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]), 0.0005, 0.9995);
  }

  const groupPhase = Array.from({ length: GROUPS }, (_, g) => (g * PERIOD) / GROUPS);
  const nextSampleM = new Int32Array(GROUPS);
  const layerFloats = HISTORY_PERIODS * perGroup * 4;
  const histData = new Float32Array(GROUPS * layerFloats);
  let simTime = 0;

  function recordGroup(g: number, sampleTime: number): void {
    const m = Math.round((sampleTime - groupPhase[g]) / PERIOD);
    const slot = ((m % HISTORY_PERIODS) + HISTORY_PERIODS) % HISTORY_PERIODS;
    const startIdx = g * perGroup;
    const base = g * layerFloats + slot * perGroup * 4;
    for (let j = 0; j < perGroup; j++) {
      const pi = (startIdx + j) * 2;
      const so = base + j * 4;
      histData[so] = particles[pi];
      histData[so + 1] = particles[pi + 1];
      histData[so + 2] = sampleTime;
      histData[so + 3] = 1;
    }
    // Upload only group g's separate buffer (its layer of the texture array)
    const layerView = histData.subarray(g * layerFloats, (g + 1) * layerFloats);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, histTex);
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      0,
      0,
      g,
      perGroup,
      HISTORY_PERIODS,
      1,
      gl.RGBA,
      gl.FLOAT,
      layerView,
    );
  }

  function integratePureField(fromT: number, toT: number): void {
    let t = fromT;
    const maxH = PERIOD / SUBSTEPS_PER_PERIOD;
    while (t < toT - 1e-9) {
      const h = Math.min(maxH, toT - t);
      for (let i = 0; i < particleCount; i++) rk4Particle(particles, i, t, h);
      t += h;
    }
  }

  // Integrates all 300 particles with RK4; records each group's sample at its exact phase time.
  // Uses ONLY the pure double gyre field (never the mouse vortex).
  function advancePoincare(targetTime: number): void {
    while (true) {
      let tNext = targetTime;
      const hits: number[] = [];
      for (let g = 0; g < GROUPS; g++) {
        const ts = groupPhase[g] + nextSampleM[g] * PERIOD;
        if (ts <= targetTime + 1e-7) {
          if (ts < tNext - 1e-7) {
            tNext = ts;
            hits.length = 0;
            hits.push(g);
          } else if (Math.abs(ts - tNext) <= 1e-7) {
            hits.push(g);
          }
        }
      }
      integratePureField(simTime, tNext);
      simTime = tNext;
      if (hits.length === 0) break;
      for (const g of hits) {
        recordGroup(g, groupPhase[g] + nextSampleM[g] * PERIOD);
        nextSampleM[g] += 1;
      }
    }
  }

  function resetPoincarePrecompute(): void {
    for (let i = 0; i < particleCount; i++) {
      particles[i * 2] = 0.04 + 1.92 * halton(i + 1, 2);
      particles[i * 2 + 1] = 0.04 + 0.92 * halton(i + 1, 3);
    }
    simTime = -HISTORY_PERIODS * PERIOD;
    for (let g = 0; g < GROUPS; g++) {
      nextSampleM[g] = Math.ceil((simTime - groupPhase[g] - 1e-7) / PERIOD);
    }
    advancePoincare(0);
    simTime = 0;
    for (let g = 0; g < GROUPS; g++) {
      nextSampleM[g] = Math.floor((simTime - groupPhase[g] + 1e-6) / PERIOD) + 1;
    }
  }

  // --- Bubbles ---
  interface Bubble {
    x: number;
    y: number;
    r: number;
    seed: number;
    scale: number;
  }
  const bubbles: Bubble[] = [];
  function initBubbles(): void {
    bubbles.length = 0;
    for (let i = 0; i < bubbleCount; i++) {
      bubbles.push({
        x: 0.14 + 1.72 * halton(i + 3, 5),
        y: 0.16 + 0.68 * halton(i + 7, 7),
        r: 0.03 + 0.021 * halton(i + 11, 11),
        seed: i * 1.618,
        scale: 1,
      });
    }
  }
  initBubbles();

  const bubbleUniformData = new Float32Array(MAX_BUBBLES * 4);
  const nextBX = new Float32Array(bubbleCount);
  const nextBY = new Float32Array(bubbleCount);
  const bv: [number, number] = [0, 0];

  // Adds vortex velocity into out (call after gyreVel so flow + vortex sum)
  function addBubbleVortexVel(x: number, y: number, aspect: number, out: [number, number]): void {
    const strength = vortexSpin * vortexPower;
    if (Math.abs(strength) < 0.0005) return;
    const spx = x * 0.5 * aspect;
    const spy = y;
    const vcx = uVortexX * aspect;
    const vcy = uVortexY;
    const rx = spx - vcx;
    const ry = spy - vcy;
    const R = VORTEX_RADIUS;
    const q = (rx * rx + ry * ry) / (R * R);
    const env = Math.exp(-q);
    const vspx = strength * (-ry / R) * env * 0.36;
    const vspy = strength * (rx / R) * env * 0.36;
    out[0] += (2 * vspx) / aspect;
    out[1] += vspy;
  }

  function stepBubbles(dt: number, t: number, aspect: number): void {
    // Advect bubbles with flow + vortex (RK2 midpoint), plus gentle pair separation
    // so groups merge and separate continuously instead of collapsing forever.
    const nextX = nextBX;
    const nextY = nextBY;
    for (let i = 0; i < bubbleCount; i++) {
      const b = bubbles[i];
      const driftX = 0.012 * Math.sin(t * 0.23 + b.seed);
      const driftY = 0.014 * Math.cos(t * 0.19 + b.seed * 1.7);

      gyreVel(b.x, b.y, t, bv);
      addBubbleVortexVel(b.x, b.y, aspect, bv);
      const v1x = bv[0] + driftX;
      const v1y = bv[1] + driftY;

      const mx = b.x + 0.5 * dt * v1x;
      const my = b.y + 0.5 * dt * v1y;
      gyreVel(mx, my, t + 0.5 * dt, bv);
      addBubbleVortexVel(mx, my, aspect, bv);
      const v2x = bv[0] + driftX;
      const v2y = bv[1] + driftY;

      nextX[i] = b.x + dt * v2x;
      nextY[i] = b.y + dt * v2y;
    }

    // Soft pairwise repulsion in aspect-corrected space (keeps metaballs lively)
    for (let i = 0; i < bubbleCount; i++) {
      for (let j = i + 1; j < bubbleCount; j++) {
        const dx = (nextX[j] - nextX[i]) * 0.5 * aspect;
        const dy = nextY[j] - nextY[i];
        const dist = Math.hypot(dx, dy) + 1e-5;
        const minSep = (bubbles[i].r + bubbles[j].r) * 1.25;
        if (dist < minSep) {
          const push = (minSep - dist) * 0.65;
          const ux = (dx / dist) * push;
          const uy = (dy / dist) * push;
          nextX[i] -= ux / (0.5 * aspect);
          nextX[j] += ux / (0.5 * aspect);
          nextY[i] -= uy;
          nextY[j] += uy;
        }
      }
    }

    for (let i = 0; i < bubbleCount; i++) {
      const b = bubbles[i];
      // Soft spring containment inside safe domain box -> no popping at borders
      const marginX = 0.13;
      const marginY = 0.14;
      if (nextX[i] < marginX) nextX[i] += (marginX - nextX[i]) * 0.35;
      if (nextX[i] > 2 - marginX) nextX[i] -= (nextX[i] - (2 - marginX)) * 0.35;
      if (nextY[i] < marginY) nextY[i] += (marginY - nextY[i]) * 0.35;
      if (nextY[i] > 1 - marginY) nextY[i] -= (nextY[i] - (1 - marginY)) * 0.35;
      b.x = nextX[i];
      b.y = nextY[i];
    }
  }

  // --- Render targets ---
  let simW = 2;
  let simH = 2;
  let simScale = 0.5;
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let aspect = 1;
  let inkRead: RenderTarget | null = null;
  let inkWrite: RenderTarget | null = null;
  let poincareTarget: RenderTarget | null = null;

  function createRenderTarget(w: number, h: number, linear: boolean): RenderTarget | null {
    const build = (halfFloat: boolean): RenderTarget | null => {
      const tex = gl.createTexture();
      const fbo = gl.createFramebuffer();
      if (!tex || !fbo) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const internalFormat = halfFloat ? gl.RGBA16F : gl.RGBA8;
      const type = halfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) {
        gl.deleteTexture(tex);
        gl.deleteFramebuffer(fbo);
        return null;
      }
      return { fbo, tex, w, h };
    };

    if (useHalfFloat) {
      const rt = build(true);
      if (rt) return rt;
      useHalfFloat = false;
    }
    return build(false);
  }

  function destroyRenderTarget(rt: RenderTarget | null): void {
    if (!rt) return;
    gl.deleteFramebuffer(rt.fbo);
    gl.deleteTexture(rt.tex);
  }

  function renderInkStep(dt: number, tStart: number, vortexSigned: number): void {
    if (!inkRead || !inkWrite) return;
    const src = inkRead;
    const dst = inkWrite;

    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.disable(gl.BLEND);
    gl.useProgram(advectProg.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(advectProg.uniforms.uInk, 0);
    gl.uniform1f(advectProg.uniforms.uDt, dt);
    gl.uniform1f(advectProg.uniforms.uTime, tStart);
    gl.uniform1f(advectProg.uniforms.uAspect, aspect);
    gl.uniform4f(
      advectProg.uniforms.uVortex,
      uVortexX,
      uVortexY,
      vortexSigned,
      VORTEX_RADIUS,
    );
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    inkRead = dst;
    inkWrite = src;
  }

  function prewarmInk(): void {
    if (!inkRead || !inkWrite) return;
    gl.clearColor(0, 0, 0, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, inkRead.fbo);
    gl.viewport(0, 0, inkRead.w, inkRead.h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, inkWrite.fbo);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.clearColor(BG[0] / 255, BG[1] / 255, BG[2] / 255, 1);

    // ~12 s simulated pre-roll so stretched/folded smoke filaments already fill both gyres on frame 1
    const warmSteps = 120;
    const warmDt = 0.1;
    for (let i = 0; i < warmSteps; i++) {
      renderInkStep(warmDt, -warmSteps * warmDt + i * warmDt, 0);
    }
  }

  function measureRectUV(
    el: HTMLElement | null,
    rootRect: DOMRect,
    fallback: [number, number, number, number],
  ): [number, number, number, number] {
    if (!el || rootRect.width < 1 || rootRect.height < 1) return fallback;
    const r = el.getBoundingClientRect();
    // Outward padding so plateau covers beyond text glyph bounds (feather stays outside)
    const padU = el.dataset.heroCopy !== undefined ? 0.022 : 0.012;
    const padV = el.dataset.heroCopy !== undefined ? 0.02 : 0.015;
    const u0 = clamp((r.left - rootRect.left) / rootRect.width - padU, 0, 1);
    const u1 = clamp((r.right - rootRect.left) / rootRect.width + padU, 0, 1);
    const v1 = clamp(1 - (r.top - rootRect.top) / rootRect.height + padV, 0, 1);
    const v0 = clamp(1 - (r.bottom - rootRect.top) / rootRect.height - padV, 0, 1);
    if (u1 <= u0 || v1 <= v0) return fallback;
    return [u0, v0, u1, v1];
  }

  let textRect: [number, number, number, number] = [0.04, 0.2, 0.44, 0.85];
  let boxRect: [number, number, number, number] = [0.52, 0.12, 0.96, 0.88];

  function updateRects(): void {
    const rootRect = root.getBoundingClientRect();
    const scope: ParentNode = root.closest("section") ?? root.parentElement ?? root;
    const copyEl =
      scope.querySelector<HTMLElement>("[data-hero-copy]") ??
      scope.querySelector<HTMLElement>("h1")?.closest<HTMLElement>("div") ??
      null;
    const boxEl = scope.querySelector<HTMLElement>('[data-deck-anchor="hero"]') ?? null;

    const isNarrow = rootRect.width < 1024;
    textRect = measureRectUV(
      copyEl,
      rootRect,
      isNarrow ? [0.02, 0.46, 0.98, 0.98] : [0.03, 0.16, 0.45, 0.88],
    );
    boxRect = measureRectUV(
      boxEl,
      rootRect,
      isNarrow ? [0.04, 0.04, 0.96, 0.44] : [0.5, 0.1, 0.98, 0.9],
    );
  }

  function allocateTargets(): void {
    const rect = root.getBoundingClientRect();
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    aspect = cssW / cssH;

    const coarse = window.matchMedia("(pointer: coarse)").matches || cssW < 768;
    const maxDpr = coarse ? 1.25 : 1.5;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.max(2, Math.round(cssW * dpr));
    canvas.height = Math.max(2, Math.round(cssH * dpr));

    // Half-resolution simulation, capped to keep fill-rate tiny on ultrawide monitors
    const maxSimW = coarse ? 640 : 1024;
    simScale = Math.min(0.5, maxSimW / cssW);
    simW = Math.max(2, Math.round(cssW * simScale));
    simH = Math.max(2, Math.round(cssH * simScale));

    destroyRenderTarget(inkRead);
    destroyRenderTarget(inkWrite);
    destroyRenderTarget(poincareTarget);
    inkRead = createRenderTarget(simW, simH, true);
    inkWrite = createRenderTarget(simW, simH, true);
    poincareTarget = createRenderTarget(simW, simH, true);

    prewarmInk();
    updateRects();
  }

  // --- Mouse / touch vortex (decays in ~1.5 s, never touches Poincaré) ---
  const VORTEX_RADIUS = 0.085; // in screen-height units
  let uVortexX = 0.5;
  let uVortexY = 0.5;
  let vortexTargetX = 0.5;
  let vortexTargetY = 0.5;
  let vortexPower = 0; // magnitude, decays exponentially
  let vortexSpin = 1; // +1 / -1 swirl direction
  let lastPointerU = 0.5;
  let lastPointerV = 0.5;
  let lastPointerMoveTs = 0;

  function pointerToUV(clientX: number, clientY: number): [number, number] | null {
    const r = root.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    const u = (clientX - r.left) / r.width;
    const v = 1 - (clientY - r.top) / r.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    return [u, v];
  }

  function onPointerMove(e: PointerEvent): void {
    const uv = pointerToUV(e.clientX, e.clientY);
    if (!uv) return;
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastPointerMoveTs) / 1000);
    const aspectNow = cssW / cssH;
    const dx = (uv[0] - lastPointerU) * aspectNow;
    const dy = uv[1] - lastPointerV;
    const speed = Math.hypot(dx, dy) / dt;

    if (Math.abs(dx) > 0.001) {
      vortexSpin = dx >= 0 ? 1 : -1;
    }

    vortexTargetX = uv[0];
    vortexTargetY = uv[1];
    vortexPower = Math.min(1.45, Math.max(vortexPower, Math.min(1.45, speed * 1.35)));
    lastPointerU = uv[0];
    lastPointerV = uv[1];
    lastPointerMoveTs = now;
  }

  function onPointerDown(e: PointerEvent): void {
    const uv = pointerToUV(e.clientX, e.clientY);
    if (!uv) return;
    uVortexX = vortexTargetX = uv[0];
    uVortexY = vortexTargetY = uv[1];
    lastPointerU = uv[0];
    lastPointerV = uv[1];
    lastPointerMoveTs = performance.now();
    vortexSpin = -vortexSpin;
    vortexPower = Math.max(vortexPower, 0.95);
  }

  function updateVortex(dt: number): void {
    const follow = 1 - Math.exp(-dt * 16);
    uVortexX += (vortexTargetX - uVortexX) * follow;
    uVortexY += (vortexTargetY - uVortexY) * follow;
    // Exponential decay with 0.45 s time constant -> < 4% after 1.5 s (off within 1-2 s)
    vortexPower *= Math.exp(-dt * 2.25);
    if (vortexPower < 0.0015) vortexPower = 0;
  }

  // --- Draw passes ---
  function drawPoincare(): void {
    if (!poincareTarget) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, poincareTarget.fbo);
    gl.viewport(0, 0, poincareTarget.w, poincareTarget.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.clearColor(BG[0] / 255, BG[1] / 255, BG[2] / 255, 1);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(poincareProg.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, histTex);
    gl.uniform1i(poincareProg.uniforms.uHist, 0);
    gl.uniform1i(poincareProg.uniforms.uPerGroup, perGroup);
    gl.uniform1f(poincareProg.uniforms.uTime, simTime);
    gl.uniform1f(poincareProg.uniforms.uPointSize, Math.max(2.0, 9.0 * (simH / cssH)));
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS, 0, particleCount * HISTORY_PERIODS);
    gl.disable(gl.BLEND);
  }

  function drawComposite(): void {
    for (let i = 0; i < bubbleCount; i++) {
      const b = bubbles[i];
      const o = i * 4;
      bubbleUniformData[o] = b.x * 0.5;
      bubbleUniformData[o + 1] = b.y;
      bubbleUniformData[o + 2] = b.r;
      bubbleUniformData[o + 3] = 1.0; // per-bubble field scale (1.0 -> isolated edge at radius R)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(compositeProg.program);
    const u = compositeProg.uniforms;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, inkRead ? inkRead.tex : null);
    gl.uniform1i(u.uInk, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, poincareTarget ? poincareTarget.tex : null);
    gl.uniform1i(u.uPoincare, 1);

    gl.uniform1f(u.uAspect, aspect);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1i(u.uBubbleCount, bubbleCount);
    gl.uniform4fv(u.uBubbles, bubbleUniformData);
    gl.uniform4fv(u.uTextRect, textRect);
    gl.uniform4fv(u.uBoxRect, boxRect);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // --- Lifecycle, loop, visibility & viewport gating ---
  let rafId = 0;
  let lastFrameTs = 0;
  let lastRenderTs = 0;
  let inView = true;
  let pageVisible = !document.hidden;
  let contextLost = false;
  let destroyed = false;
  let firstFrameShown = false;
  let resizeRaf = 0;

  resetPoincarePrecompute();
  allocateTargets();
  stepBubbles(0.016, 0, aspect);

  function frame(now: number): void {
    rafId = 0;
    if (destroyed || contextLost || !inView || !pageVisible) return;

    // Mobile 30 fps cap (skip frames but integrate with real elapsed time)
    const minInterval = isMobile ? 1000 / 30 - 1.5 : 0;
    if (minInterval > 0 && lastRenderTs !== 0 && now - lastRenderTs < minInterval) {
      rafId = requestAnimationFrame(frame);
      return;
    }

    const rawDt = lastFrameTs === 0 ? 1 / 60 : (now - lastFrameTs) / 1000;
    lastFrameTs = now;
    lastRenderTs = now;
    const dt = clamp(rawDt, 0.001, 0.05);

    // Advance ink (split large dt into 2 substeps for crisp semi-Lagrangian filaments)
    updateVortex(dt);
    const signedStrength = vortexSpin * vortexPower;
    const subSteps = dt > 0.028 ? 2 : 1;
    for (let s = 0; s < subSteps; s++) {
      renderInkStep(dt / subSteps, simTime + (dt * s) / subSteps, signedStrength);
    }

    // Advance Poincaré particles & record samples at exact group phases (pure field)
    advancePoincare(simTime + dt);
    simTime += dt;

    // Advect bubbles with flow + vortex
    stepBubbles(dt, simTime, aspect);

    drawPoincare();
    drawComposite();

    if (!firstFrameShown) {
      firstFrameShown = true;
      // Crossfade live canvas in over the static poster only once pixels are on screen
      requestAnimationFrame(() => {
        if (!destroyed && !contextLost) {
          canvas.style.opacity = "1";
        }
      });
    }

    rafId = requestAnimationFrame(frame);
  }

  function syncLoop(): void {
    const shouldRun = !destroyed && !contextLost && inView && pageVisible;
    if (shouldRun && rafId === 0) {
      lastFrameTs = 0; // prevents time jump after pause
      rafId = requestAnimationFrame(frame);
    } else if (!shouldRun && rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onVisibilityChange(): void {
    pageVisible = !document.hidden;
    syncLoop();
  }

  function onContextLost(e: Event): void {
    e.preventDefault();
    contextLost = true;
    canvas.style.opacity = "0";
    syncLoop();
  }

  const resizeObserver = new ResizeObserver(() => {
    if (resizeRaf !== 0) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (destroyed || contextLost) return;
      allocateTargets();
      drawPoincare();
      drawComposite();
    });
  });

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === root) {
          inView = entry.isIntersecting;
        }
      }
      syncLoop();
    },
    { threshold: 0.01 },
  );

  intersectionObserver.observe(root);
  resizeObserver.observe(root);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  canvas.addEventListener("webglcontextlost", onContextLost);

  // Re-measure DOM zones after fonts settle (layout widths can shift slightly)
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      if (!destroyed) updateRects();
    });
  }

  syncLoop();

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      if (resizeRaf !== 0) cancelAnimationFrame(resizeRaf);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);

      destroyRenderTarget(inkRead);
      destroyRenderTarget(inkWrite);
      destroyRenderTarget(poincareTarget);
      gl.deleteTexture(histTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(advectProg.program);
      gl.deleteProgram(poincareProg.program);
      gl.deleteProgram(compositeProg.program);
    },
  };
}
