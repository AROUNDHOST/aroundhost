"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribeReducedMotion(onStoreChange: () => void) {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", onStoreChange);
  return () => mql.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => true);
}

let cachedWebGL: boolean | null = null;

function detectWebGL(): boolean {
  if (cachedWebGL !== null) return cachedWebGL;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    if (!gl) {
      cachedWebGL = false;
      return false;
    }
    const lose = gl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    cachedWebGL = true;
    return true;
  } catch {
    cachedWebGL = false;
    return false;
  }
}

/** Returns null before client detection (SSR shows static image), then true/false. */
export function useWebGLSupport() {
  const [supported, setSupported] = useState<boolean | null>(cachedWebGL);

  useEffect(() => {
    setSupported(detectWebGL());
  }, []);

  return supported;
}
