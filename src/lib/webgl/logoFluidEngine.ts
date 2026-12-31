// WebGL2 fluid-dynamics wordmark formation for the top bar AROUND logo.
// Ink is advected (semi-Lagrangian, ping-pong RGBA8 FBOs) through divergence-free
// curl-of-streamfunction eddies while an advection-reaction term transports the
// fluid into the typographic mask (swirled UV warp + mipmap softness relaxing to 0).
// Ends with exact #171717 letter coverage, then crossfades to the crisp DOM text.

export interface LogoFluidHooks {
  /** Called right before the fluid sequence starts (hide DOM text, lock spacing). */
  onStart: () => void;
  /** Called each frame with canvas opacity during the final handoff to DOM text. */
  onCrossfade: (canvasOpacity: number) => void;
  /** Called when finished or stopped so DOM text is fully restored. */
  onFinish: () => void;
}

export interface LogoFluidHandle {
  /** Builds/updates the letter target texture for current metrics and plays the animation. */
  play: () => void;
  destroy: () => void;
}

const DURATION = 3.45; // seconds total
const HANDOFF_START = 2.85; // crossfade from canvas to DOM black text begins here

const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const NOISE_COMMON = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Divergence-free velocity (curl of a streamfunction) in height-normalized UV space
float streamFn(vec2 q, float t) {
  float s = 0.0;
  s += sin(q.x * 11.0 + t * 2.1) * cos(q.y * 13.0 - t * 1.7);
  s += 0.65 * sin(q.x * 21.0 - t * 2.6 + q.y * 17.0) * cos(q.y * 19.0 + t * 2.2);
  s += 0.8 * vnoise(q * 7.0 + vec2(t * 0.9, -t * 0.7));
  return s;
}

vec2 curlUvVel(vec2 uv, float t, float aspect) {
  float e = 0.003;
  vec2 q = vec2(uv.x * aspect, uv.y);
  float dx = streamFn(q + vec2(e, 0.0), t) - streamFn(q - vec2(e, 0.0), t);
  float dy = streamFn(q + vec2(0.0, e), t) - streamFn(q - vec2(0.0, e), t);
  vec2 vq = vec2(dy, -dx) / (2.0 * e);
  return vec2(vq.x / aspect, vq.y);
}
`;

const ADVECT_LOGO_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uInk;
uniform sampler2D uTarget;
uniform float uDt;
uniform float uTime;
uniform float uAspect;
uniform float uSeed;

${NOISE_COMMON}

void main() {
  float t = uTime;
  float settle = smoothstep(0.25, 2.85, t);
  float earlySmoke = 1.0 - smoothstep(0.0, 1.35, t);
  float swirlAmp = mix(0.024, 0.0025, settle);

  // Semi-Lagrangian backtrace through curl eddies (3 RK2 midpoint substeps)
  vec2 pos = vUv;
  float h = -uDt / 3.0;
  float tEnd = t + uDt;
  for (int i = 0; i < 3; i++) {
    float tm = tEnd + float(i) * h + 0.5 * h;
    vec2 v1 = curlUvVel(pos, tm, uAspect) * swirlAmp;
    vec2 mid = pos + 0.5 * h * v1;
    vec2 v2 = curlUvVel(mid, tm, uAspect) * swirlAmp;
    pos += h * v2;
  }

  float prevInk = texture(uInk, clamp(pos, vec2(0.001), vec2(0.999))).r;
  if (uSeed > 0.5) {
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    float cloud = vnoise(q * 4.5 + 1.7) * 0.75 + vnoise(q * 12.0) * 0.45;
    float band = smoothstep(0.04, 0.36, vUv.y) * (1.0 - smoothstep(0.64, 0.96, vUv.y));
    prevInk = cloud * band * 1.25;
  }

  // Light dissipation early (smoke persists & stretches), stronger late (wisps clear)
  float dissip = mix(0.24, 3.2, smoothstep(1.1, 2.85, t));
  float ink = prevInk * exp(-dissip * uDt);

  // Continuous turbulent smoke injection during the opening fluid phase
  if (earlySmoke > 0.001) {
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    float n = vnoise(q * 5.5 + vec2(t * 1.3, -t * 0.8)) * 0.65
            + vnoise(q * 13.0 - t * 1.9) * 0.35;
    float band = smoothstep(0.06, 0.36, vUv.y) * (1.0 - smoothstep(0.64, 0.94, vUv.y));
    ink += smoothstep(0.36, 0.86, n) * band * earlySmoke * 3.4 * uDt;
  }

  // Typographic target: fluidly warped UVs + mipmap softness relaxing to exact glyphs
  float lod = mix(3.5, 0.0, smoothstep(0.3, 2.75, t));
  float warpAmp = (1.0 - smoothstep(0.15, 2.75, t)) * 0.16;
  vec2 warp = curlUvVel(vUv, t * 0.85 + 4.2, uAspect) * warpAmp;
  vec2 sampleUv = clamp(vUv + warp, vec2(0.002), vec2(0.998));
  float targetM = textureLod(uTarget, sampleUv, lod).r;

  // Advection-reaction transport toward letter field -> organic condensation, exact limit
  float relax = mix(0.9, 18.0, smoothstep(0.35, 2.8, t));
  ink = mix(ink, targetM, clamp(relax * uDt, 0.0, 1.0));

  outColor = vec4(clamp(ink, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const DISPLAY_LOGO_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uInk;

void main() {
  float v = texture(uInk, vUv).r;
  // Soft vignette so smoke never reaches canvas rectangle borders
  float vig = smoothstep(0.0, 0.085, vUv.x) * (1.0 - smoothstep(0.915, 1.0, vUv.x))
            * smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
  float a = clamp(smoothstep(0.03, 0.92, v), 0.0, 1.0) * vig;
  float dense = smoothstep(0.2, 0.85, v);
  // Thin smoke = grey wash; dense cores = exact text-ink #171717
  vec3 inkCol = mix(vec3(0.32, 0.32, 0.32), vec3(0.090196, 0.090196, 0.090196), dense);
  outColor = vec4(inkCol * a, a); // premultiplied alpha
}
`;

function createProgram(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string,
  names: string[],
): { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> } | null {
  const compile = (type: number, src: string): WebGLShader | null => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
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
    gl.deleteProgram(program);
    return null;
  }
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const n of names) u[n] = gl.getUniformLocation(program, n);
  return { program, u };
}

interface Fbo {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
}

export function createLogoFluidEngine(
  canvas: HTMLCanvasElement,
  wordmark: HTMLElement,
  hooks: LogoFluidHooks,
): LogoFluidHandle | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;

  const advect = createProgram(gl, FULLSCREEN_VERT, ADVECT_LOGO_FRAG, [
    "uInk",
    "uTarget",
    "uDt",
    "uTime",
    "uAspect",
    "uSeed",
  ]);
  const display = createProgram(gl, FULLSCREEN_VERT, DISPLAY_LOGO_FRAG, ["uInk"]);
  if (!advect || !display) {
    if (advect) gl.deleteProgram(advect.program);
    if (display) gl.deleteProgram(display.program);
    return null;
  }

  const vao = gl.createVertexArray();
  if (!vao) {
    gl.deleteProgram(advect.program);
    gl.deleteProgram(display.program);
    return null;
  }

  const targetTex = gl.createTexture();
  if (!targetTex) {
    gl.deleteVertexArray(vao);
    gl.deleteProgram(advect.program);
    gl.deleteProgram(display.program);
    return null;
  }

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.disable(gl.DITHER);
  gl.clearColor(0, 0, 0, 0);

  return runLogoFluid(gl, advect, display, vao, targetTex, canvas, wordmark, hooks);
}

function runLogoFluid(
  gl: WebGL2RenderingContext,
  advect: { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> },
  display: { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> },
  vao: WebGLVertexArrayObject,
  targetTex: WebGLTexture,
  canvas: HTMLCanvasElement,
  wordmark: HTMLElement,
  hooks: LogoFluidHooks,
): LogoFluidHandle {
  let simW = 2;
  let simH = 2;
  let aspect = 1;
  let pair: [Fbo, Fbo] | null = null;
  const sourceCanvas = document.createElement("canvas");
  const sourceCtx = sourceCanvas.getContext("2d");

  function makeFbo(w: number, h: number): Fbo | null {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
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
    return { tex, fbo };
  }

  function drawLetterTarget(cssW: number, cssH: number): void {
    if (!sourceCtx) return;
    sourceCanvas.width = simW;
    sourceCanvas.height = simH;
    const ctx = sourceCtx;

    const scaleX = simW / cssW;
    const scaleY = simH / cssH;
    const cs = getComputedStyle(wordmark);
    const cssFontSize = parseFloat(cs.fontSize) || 24;
    const fs = cssFontSize * scaleY;
    let ls = parseFloat(cs.letterSpacing);
    if (!Number.isFinite(ls)) ls = cssFontSize * 0.3;
    ls *= scaleX;

    ctx.clearRect(0, 0, simW, simH);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, simW, simH);
    ctx.fillStyle = "#fff";
    ctx.font = `${cs.fontWeight || "800"} ${fs}px ${cs.fontFamily}`;
    if ("letterSpacing" in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // Exact DOM glyph-0 X and CSS baseline Y so canvas letters land on the DOM letters
    const wordRect = wordmark.getBoundingClientRect();
    const canvasCssLeft = wordRect.left + wordRect.width / 2 - cssW / 2;
    const canvasCssTop = wordRect.top + wordRect.height / 2 - cssH / 2;
    const startX = (wordRect.left - canvasCssLeft) * scaleX;

    const metrics = ctx.measureText("AROUND");
    let cssLineHeight = parseFloat(cs.lineHeight);
    if (!Number.isFinite(cssLineHeight)) cssLineHeight = cssFontSize;
    const fontAscent = metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent || fs * 0.8;
    const fontDescent = metrics.fontBoundingBoxDescent || fs * 0.2;
    const baselineFromSpanTopCss =
      (cssLineHeight - (fontAscent + fontDescent) / scaleY) / 2 + fontAscent / scaleY;
    const baselineY = ((wordRect.top - canvasCssTop) + baselineFromSpanTopCss) * scaleY;

    const chars = Array.from("AROUND");
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    let x = startX;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, baselineY);
      x += widths[i] + ls;
    }

    gl.bindTexture(gl.TEXTURE_2D, targetTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  function prepareBuffers(): boolean {
    // Match DOM span center (canvas is centered on the brand link, which wraps the span)
    const rect = wordmark.getBoundingClientRect();
    const cssW = Math.max(120, Math.ceil(rect.width + 72));
    const cssH = Math.min(64, Math.max(56, Math.ceil(rect.height + 32)));
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    simW = cssW * 2;
    simH = cssH * 2;
    canvas.width = simW;
    canvas.height = simH;
    aspect = cssW / cssH;

    drawLetterTarget(cssW, cssH);

    if (pair) {
      for (const f of pair) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
      }
    }
    const a = makeFbo(simW, simH);
    const b = makeFbo(simW, simH);
    if (!a || !b) return false;
    pair = [a, b];
    return true;
  }

  function advectStep(dt: number, t: number, seed: boolean): void {
    if (!pair) return;
    const src = pair[0];
    const dst = pair[1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, simW, simH);
    gl.disable(gl.BLEND);
    gl.useProgram(advect.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(advect.u.uInk, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, targetTex);
    gl.uniform1i(advect.u.uTarget, 1);
    gl.uniform1f(advect.u.uDt, dt);
    gl.uniform1f(advect.u.uTime, t);
    gl.uniform1f(advect.u.uAspect, aspect);
    gl.uniform1f(advect.u.uSeed, seed ? 1 : 0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pair = [dst, src];
  }

  function renderFrame(): void {
    if (!pair) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(display.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pair[0].tex);
    gl.uniform1i(display.u.uInk, 0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let rafId = 0;
  let running = false;
  let playing = false;
  let elapsed = 0;
  let lastTs = 0;
  let lastStartTs = -10000;
  let destroyed = false;
  let pendingStart = false;

  function stopAndRestore(): void {
    pendingStart = false;
    if (rafId !== 0) cancelAnimationFrame(rafId);
    rafId = 0;
    playing = false;
    running = false;
    canvas.style.opacity = "0";
    hooks.onFinish();
  }

  function tick(now: number): void {
    rafId = 0;
    if (destroyed || !playing) return;
    if (document.hidden) {
      // Pause cleanly while tab is hidden, resume without time jump
      lastTs = 0;
      running = false;
      return;
    }
    const dt = lastTs === 0 ? 1 / 60 : Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsed += dt;

    const sub = dt > 0.024 ? 2 : 1;
    for (let i = 0; i < sub; i++) {
      advectStep(dt / sub, elapsed - dt + (dt * i) / sub, false);
    }
    renderFrame();

    if (elapsed >= HANDOFF_START) {
      const k = Math.min(1, (elapsed - HANDOFF_START) / (DURATION - HANDOFF_START));
      const smooth = k * k * (3 - 2 * k);
      hooks.onCrossfade(1 - smooth);
    }

    if (elapsed >= DURATION) {
      stopAndRestore();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function startPlayback(): void {
    if (destroyed || playing || !pendingStart) return;
    pendingStart = false;
    lastStartTs = performance.now();

    if (!prepareBuffers()) {
      canvas.style.opacity = "0";
      return;
    }

    // Pre-roll smoke turbulence so frame 1 already shows curled ink filaments
    advectStep(0.03, 0, true);
    advectStep(0.04, 0.03, false);
    advectStep(0.04, 0.07, false);

    elapsed = 0.11;
    lastTs = 0;
    playing = true;
    running = true;

    hooks.onStart();
    renderFrame();
    rafId = requestAnimationFrame(tick);
  }

  function playNow(): void {
    if (destroyed || playing || pendingStart) return;
    const now = performance.now();
    if (now - lastStartTs < 4200) return;

    pendingStart = true;
    const cs = getComputedStyle(wordmark);
    const loadSpec = `${cs.fontWeight || "800"} ${cs.fontSize || "24px"} ${cs.fontFamily}`;
    if (document.fonts && document.fonts.load) {
      document.fonts.load(loadSpec, "AROUND").then(startPlayback, startPlayback);
    } else {
      startPlayback();
    }
  }

  function onVisibility(): void {
    if (document.hidden) {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
    } else if (playing && !running && !destroyed) {
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }
  document.addEventListener("visibilitychange", onVisibility);

  return {
    play() {
      playNow();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopAndRestore();
      document.removeEventListener("visibilitychange", onVisibility);
      if (pair) {
        for (const f of pair) {
          gl.deleteFramebuffer(f.fbo);
          gl.deleteTexture(f.tex);
        }
      }
      gl.deleteTexture(targetTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(advect.program);
      gl.deleteProgram(display.program);
    },
  };
}
