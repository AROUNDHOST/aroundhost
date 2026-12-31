"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/useMedia";
import {
  createLogoFluidEngine,
  type LogoFluidHandle,
} from "@/lib/webgl/logoFluidEngine";

export default function NavbarBrand() {
  const reducedMotion = usePrefersReducedMotion();
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<LogoFluidHandle | null>(null);

  useEffect(() => {
    const wordmark = wordmarkRef.current;
    const canvas = canvasRef.current;
    if (!wordmark || !canvas) return;

    // Default clean state: solid black DOM text, no overlay
    wordmark.style.opacity = "";
    wordmark.style.letterSpacing = "";
    canvas.style.opacity = "0";

    if (reducedMotion) return;

    let cancelled = false;
    let engine: LogoFluidHandle | null = null;
    let startTimer: ReturnType<typeof setTimeout> | null = null;

    const setup = () => {
      if (cancelled) return;
      const handle = createLogoFluidEngine(canvas, wordmark, {
        onStart() {
          const cs = getComputedStyle(wordmark);
          wordmark.style.letterSpacing = cs.letterSpacing;
          wordmark.style.opacity = "0";
          canvas.style.opacity = "1";
        },
        onCrossfade(canvasOpacity) {
          const domOpacity = 1 - canvasOpacity;
          canvas.style.opacity = String(canvasOpacity);
          wordmark.style.opacity = String(domOpacity);
        },
        onFinish() {
          wordmark.style.opacity = "";
          wordmark.style.letterSpacing = "";
          canvas.style.opacity = "0";
        },
      });
      if (!handle) return;
      engine = handle;
      engineRef.current = handle;

      // Play once shortly after load (fonts settled), then replayable on logo hover
      startTimer = setTimeout(() => {
        handle.play();
      }, 350);
    };

    // Ensure the exact computed display font is loaded before rasterizing the letter target
    if (document.fonts && document.fonts.ready) {
      const cs = getComputedStyle(wordmark);
      const loadSpec = `${cs.fontWeight || "800"} ${cs.fontSize || "28px"} ${cs.fontFamily}`;
      void Promise.all([
        document.fonts.ready,
        document.fonts.load(loadSpec, "AROUND").catch(() => []),
      ]).then(setup, setup);
    } else {
      setup();
    }

    return () => {
      cancelled = true;
      if (startTimer !== null) clearTimeout(startTimer);
      if (engine) engine.destroy();
      engineRef.current = null;
      wordmark.style.opacity = "";
      wordmark.style.letterSpacing = "";
      canvas.style.opacity = "0";
    };
  }, [reducedMotion]);

  return (
    <Link
      href="/"
      onMouseEnter={() => {
        engineRef.current?.play();
      }}
      className="group/brand relative flex items-center text-ink"
      aria-label="AROUND — home"
    >
      <span
        ref={wordmarkRef}
        className="nav-wordmark text-[20px] min-[400px]:text-[24px] md:text-[28px]"
      >
        AROUND
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0"
      />
    </Link>
  );
}
