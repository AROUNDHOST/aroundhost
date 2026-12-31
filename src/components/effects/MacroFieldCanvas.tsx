"use client";

import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime;
uniform float uIntensity;
uniform float uScale;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  return vec2(hash21(p), hash21(p + vec2(37.1, 91.7)));
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amp *= 0.5;
  }
  return value;
}

// 4x4 Bayer matrix for ordered dithering (no bitwise ops in GLSL ES 1.0)
float bayer4(vec2 c) {
  vec2 m = mod(floor(c), 4.0);
  float x = m.x;
  float y = m.y;
  float v = 0.0;
  if (y < 1.0) {
    v = x < 1.0 ? 0.0 : (x < 2.0 ? 8.0 : (x < 3.0 ? 2.0 : 10.0));
  } else if (y < 2.0) {
    v = x < 1.0 ? 12.0 : (x < 2.0 ? 4.0 : (x < 3.0 ? 14.0 : 6.0));
  } else if (y < 3.0) {
    v = x < 1.0 ? 3.0 : (x < 2.0 ? 11.0 : (x < 3.0 ? 1.0 : 9.0));
  } else {
    v = x < 1.0 ? 15.0 : (x < 2.0 ? 7.0 : (x < 3.0 ? 13.0 : 5.0));
  }
  return (v + 0.5) / 16.0;
}

// Warped Voronoi cell walls: membranes and vein-like boundaries
vec2 voronoiEdge(vec2 p) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = hash22(n + g);
      vec2 r = g + 0.5 + 0.42 * sin(uTime * 0.18 + 6.2831 * o) - f;
      float d = dot(r, r);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return vec2(sqrt(f1), sqrt(f2) - sqrt(f1));
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y) * uScale;
  float t = uTime * 0.06;

  // Domain-warped organic field
  vec2 q = vec2(
    fbm(p * 1.9 + vec2(0.0, t)),
    fbm(p * 1.9 + vec2(5.2, -t * 0.8))
  );
  vec2 r = vec2(
    fbm(p * 2.6 + 2.1 * q + vec2(1.7, 9.2) + t * 0.4),
    fbm(p * 2.6 + 2.1 * q + vec2(8.3, 2.8) - t * 0.35)
  );
  float body = fbm(p * 2.2 + 2.4 * r);

  // Cellular membrane walls and fine ridges
  vec2 cell = voronoiEdge(p * 3.6 + 1.1 * r);
  float membrane = smoothstep(0.13, 0.015, cell.y);
  float ridge = pow(1.0 - abs(sin(body * 11.0 + t * 0.7)), 12.0);
  float cytoplasm = smoothstep(0.42, 0.74, body) * 0.28;

  float bio = clamp(membrane * 0.85 + ridge * 0.35 + cytoplasm, 0.0, 1.0);

  // Deep-black falloff so the specimen emerges from the dark
  float vignette = smoothstep(1.25, 0.18, length(p));
  float signal = bio * vignette;

  // Macro LCD/CRT subpixel matrix: 3 shader px per cell (~5 CSS px)
  vec2 px = gl_FragCoord.xy;
  vec2 matrix = floor(px / 3.0);
  vec2 f = fract(px / 3.0);
  float subX = fract(f.x * 3.0);
  float subIdx = floor(f.x * 3.0);
  float bar = smoothstep(0.06, 0.24, subX) * smoothstep(0.94, 0.76, subX)
            * smoothstep(0.06, 0.24, f.y) * smoothstep(0.94, 0.76, f.y);
  float barGain = 0.72 + 0.28 * step(1.0, subIdx);

  // Ordered dither quantizes the luminance into tactile tonal steps
  float levels = 7.0;
  float dithered = floor(signal * levels + bayer4(matrix) - 0.5) / levels;
  float lit = dithered * bar * barGain;

  // Faint physical grid remains visible in shadow
  float deadGrid = (1.0 - bar) * 0.018;
  float grain = (hash21(px + floor(uTime * 8.0)) - 0.5) * 0.025 * lit;

  // Strictly monochrome: carbon #080808 to a restrained silver highlight
  float lum = mix(0.031, 0.62, clamp((lit + deadGrid) * uIntensity + grain, 0.0, 1.0));
  gl_FragColor = vec4(vec3(lum), 1.0);
}
`;

type Props = {
  variant?: "hero" | "anatomy";
  className?: string;
};

export default function MacroFieldCanvas({ variant = "hero", className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const positionLoc = gl.getAttribLocation(program, "aPosition");
    const resLoc = gl.getUniformLocation(program, "uRes");
    const timeLoc = gl.getUniformLocation(program, "uTime");
    const intensityLoc = gl.getUniformLocation(program, "uIntensity");
    const scaleLoc = gl.getUniformLocation(program, "uScale");

    const intensity = variant === "anatomy" ? 0.62 : 0.78;
    const scale = variant === "anatomy" ? 2.5 : 2.1;

    gl.useProgram(program);
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(intensityLoc, intensity);
    gl.uniform1f(scaleLoc, scale);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let visible = true;
    let running = false;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Sub-native backing resolution gives chunky macro LCD pixels at low GPU cost
      const width = Math.max(1, Math.round(rect.width * 0.6));
      const height = Math.max(1, Math.round(rect.height * 0.6));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(resLoc, width, height);
      }
    };

    const render = (now: number) => {
      if (!visible || document.hidden) {
        running = false;
        return;
      }
      resize();
      gl.uniform1f(timeLoc, reducedMotion.matches ? 0 : (now - startTime) * 0.001);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reducedMotion.matches) {
        raf = requestAnimationFrame(render);
      } else {
        running = false;
      }
    };

    const sync = () => {
      if (running) return;
      if (!visible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      if (!document.hidden) sync();
    };
    const onMotionChange = () => {
      cancelAnimationFrame(raf);
      running = false;
      sync();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) sync();
      },
      { rootMargin: "120px" },
    );
    observer.observe(canvas);

    const resizeObserver = new ResizeObserver(() => {
      if (reducedMotion.matches || !running) {
        resize();
        gl.uniform1f(timeLoc, reducedMotion.matches ? 0 : (performance.now() - startTime) * 0.001);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    });
    resizeObserver.observe(canvas);

    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotionChange);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotionChange);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`macro-field pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
