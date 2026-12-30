export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep01(t: number) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Mutable, non-React state shared between the scroll controller (gsap.ticker)
 * and the single persistent home 3D canvas (useFrame).
 * Written at scroll/frame rate without triggering React re-renders.
 */
export const deckJourney = {
  targetX: 0,
  targetY: 0,
  targetScale: 1,
  tHeroToUnbox: 0,
  uToA: 0,
  unboxP: 0,
  anatomyBlend: 0,
  anatomyP: 0,
  anatomyActive: 0,
  dragRotX: 0,
  dragRotY: 0,
  reducedMotion: false,
  inViewRange: true,
  invalidate: null as (() => void) | null,
  setFrameloop: null as ((mode: "always" | "demand" | "never") => void) | null,
  onBridgeReady: null as (() => void) | null,
};
