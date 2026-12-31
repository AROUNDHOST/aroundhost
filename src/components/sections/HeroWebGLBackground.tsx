"use client";

import { useEffect, useRef } from "react";
import { assetUrl } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/lib/useMedia";
import { createDoubleGyreEngine } from "@/lib/webgl/doubleGyreEngine";

export default function HeroWebGLBackground() {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    canvas.style.opacity = "0";
    if (reducedMotion) return;

    const engine = createDoubleGyreEngine(canvas, root);
    if (!engine) {
      // WebGL2 unavailable or shader setup failed -> static Poincaré map stays visible
      canvas.style.opacity = "0";
      return;
    }

    return () => {
      engine.destroy();
      canvas.style.opacity = "0";
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-carbon">
      {/* Static Poincaré map: default SSR paint and reduced-motion / no-WebGL2 fallback */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl("/images/hero-poincare-static.png")}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-carbon/75 via-carbon/45 to-carbon/20 lg:hidden" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-carbon/75 via-carbon/30 to-carbon/10 lg:block" />
      </div>

      {/* Live WebGL2 canvas — opaque once first frame renders, crossfades over static map */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
      />
    </div>
  );
}
