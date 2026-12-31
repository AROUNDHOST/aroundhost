"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { clamp01, deckJourney, lerp, smootherstep01 } from "@/lib/deckJourneyState";

const HomeDeckCanvas = dynamic(() => import("@/components/three/HomeDeckCanvas"), { ssr: false });

const CAMERA_Z = 10;
const FOV_DEG = 35;
const NAVBAR_H = 108;

function clampRange(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Drives the single persistent home 3D deck from real DOM stage anchors and
 * native/sticky scroll positions. Writes plain numbers into `deckJourney` and
 * updates wrapper visibility / frameloop imperatively — zero React re-renders.
 */
export default function HomeDeckJourney() {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastLoop: "always" | "demand" | "never" | null = null;
    let lastSignature = "";

    const applyFrameloop = () => {
      const nextLoop: "always" | "demand" | "never" = !deckJourney.inViewRange
        ? "never"
        : media.matches
          ? "demand"
          : "always";
      if (nextLoop !== lastLoop) {
        lastLoop = nextLoop;
        deckJourney.setFrameloop?.(nextLoop);
        if (wrapperRef.current) wrapperRef.current.dataset.deckFrameloop = nextLoop;
      }
      if (nextLoop !== "never") deckJourney.invalidate?.();
    };

    const onMediaChange = () => {
      deckJourney.reducedMotion = media.matches;
      applyFrameloop();
    };
    deckJourney.reducedMotion = media.matches;
    media.addEventListener("change", onMediaChange);

    const tick = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scrollY = window.scrollY;
      const reduced = media.matches;
      const anatomy3D = !reduced && window.matchMedia("(min-width: 768px) and (min-height: 640px)").matches;
      const stickyTop = NAVBAR_H;

      const heroAnchor = document.querySelector<HTMLElement>('[data-deck-anchor="hero"]');
      const unboxAnchor = document.querySelector<HTMLElement>('[data-deck-anchor="unbox"]');
      const unboxSection = document.getElementById("unbox");
      const stickyEl = unboxSection?.querySelector<HTMLElement>("[data-unbox-sticky]") ?? null;
      if (!heroAnchor || !unboxAnchor || !unboxSection || !stickyEl) return;

      const anatomyAnchor = anatomy3D ? document.querySelector<HTMLElement>('[data-deck-anchor="anatomy"]') : null;
      const anatomySection = anatomy3D ? document.getElementById("spec-sheet") : null;

      const visibleH = 2 * CAMERA_Z * Math.tan((FOV_DEG * Math.PI) / 360);
      const visibleW = visibleH * (vw / vh);

      const heroRect = heroAnchor.getBoundingClientRect();
      const unboxRect = unboxAnchor.getBoundingClientRect();
      const unboxSectionRect = unboxSection.getBoundingClientRect();
      const unboxTopDoc = unboxSectionRect.top + scrollY;

      // Sticky local progress 0..1 computed from real element heights
      const stickyRunway = Math.max(1, unboxSection.offsetHeight - stickyEl.offsetHeight);
      const unboxP = clamp01((scrollY - (unboxTopDoc - stickyTop)) / stickyRunway);
      const uEndScroll = unboxTopDoc - stickyTop + stickyRunway;

      let uToA = 0;
      let anatomyBottomScreen = 0;
      let anatRect = { left: unboxRect.left, top: unboxRect.top, width: unboxRect.width, height: unboxRect.height };

      if (anatomy3D && anatomySection && anatomyAnchor) {
        const parent = anatomySection.parentElement;
        const boxEl = parent && parent.classList.contains("pin-spacer") ? parent : anatomySection;
        const anatomyTopDoc = boxEl.getBoundingClientRect().top + scrollY;
        uToA = clamp01((scrollY - uEndScroll) / Math.max(1, anatomyTopDoc - uEndScroll));
        anatomyBottomScreen = anatomySection.getBoundingClientRect().bottom;
        const r = anatomyAnchor.getBoundingClientRect();
        anatRect = { left: r.left, top: r.top, width: r.width, height: r.height };
      }

      const tHU = smootherstep01(clamp01(scrollY / Math.max(1, unboxTopDoc - stickyTop * 0.4)));
      const tUA = anatomy3D ? smootherstep01(uToA) : 0;
      const anatomyBlend = anatomy3D ? smootherstep01(clamp01((uToA - 0.4) / 0.6)) : 0;

      const hx = heroRect.left + heroRect.width / 2;
      const hy = heroRect.top + heroRect.height / 2;
      const ux = unboxRect.left + unboxRect.width / 2;
      const uy = unboxRect.top + unboxRect.height / 2;
      const ax = anatRect.left + anatRect.width / 2;
      const ay = anatRect.top + anatRect.height / 2;

      const sx = lerp(lerp(hx, ux, tHU), ax, tUA);
      const sy = lerp(lerp(hy, uy, tHU), ay, tUA);
      const awPx = lerp(lerp(heroRect.width, unboxRect.width, tHU), anatRect.width, tUA);
      const ahPx = lerp(lerp(heroRect.height, unboxRect.height, tHU), anatRect.height, tUA);

      const awW = (awPx / vw) * visibleW;
      const ahW = (ahPx / vh) * visibleH;
      const fit = (localW: number, localH: number) => Math.min(awW / localW, ahW / localH) * 0.86;

      const scaleHero = clampRange(fit(1.75, 2.35), 0.35, 1.5);
      const scaleUnbox = clampRange(fit(4.2, 4.4), 0.25, 1.1);
      const scaleAnat = clampRange(fit(2.7, 5.1), 0.24, 1.0);
      const targetScale = lerp(lerp(scaleHero, scaleUnbox, tHU), scaleAnat, tUA);

      deckJourney.targetX = (sx / vw - 0.5) * visibleW;
      deckJourney.targetY = (0.5 - sy / vh) * visibleH;
      deckJourney.targetScale = targetScale;
      deckJourney.tHeroToUnbox = tHU;
      deckJourney.unboxP = unboxP;
      deckJourney.uToA = uToA;
      deckJourney.anatomyBlend = anatomyBlend;

      const inView = anatomy3D
        ? anatomyBottomScreen > vh * 0.12
        : unboxSectionRect.bottom > stickyTop + vh * 0.12;
      deckJourney.inViewRange = inView;
      applyFrameloop();

      if (wrapperRef.current) {
        const w = wrapperRef.current;
        const opacity = inView ? "1" : "0";
        const visibility = inView ? "visible" : "hidden";
        if (w.style.opacity !== opacity) w.style.opacity = opacity;
        if (w.style.visibility !== visibility) w.style.visibility = visibility;

        let stage = "hero";
        if (anatomyBlend > 0.98 && anatomy3D) stage = "anatomy";
        else if (uToA > 0.01 && anatomy3D) stage = "to-anatomy";
        else if (scrollY >= unboxTopDoc - stickyTop - vh * 0.1) stage = "unbox";
        if (w.dataset.deckStage !== stage) w.dataset.deckStage = stage;
      }

      if (reduced) {
        const sig = [
          deckJourney.targetX.toFixed(4),
          deckJourney.targetY.toFixed(4),
          deckJourney.targetScale.toFixed(4),
          unboxP.toFixed(4),
          uToA.toFixed(4),
          deckJourney.anatomyP.toFixed(4),
          deckJourney.anatomyActive,
          deckJourney.dragRotX.toFixed(3),
          deckJourney.dragRotY.toFixed(3),
        ].join("|");
        if (sig !== lastSignature) {
          lastSignature = sig;
          deckJourney.invalidate?.();
        }
      }
    };

    gsap.ticker.add(tick);
    tick();

    deckJourney.onBridgeReady = () => {
      lastLoop = null;
      applyFrameloop();
    };

    const onResize = () => {
      tick();
      deckJourney.invalidate?.();
    };
    window.addEventListener("resize", onResize);

    return () => {
      deckJourney.onBridgeReady = null;
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", onMediaChange);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      data-testid="home-deck-journey"
      data-deck-stage="hero"
      data-deck-frameloop="always"
      className="pointer-events-none fixed inset-0 z-30"
      style={{ opacity: 1, visibility: "visible" }}
    >
      <HomeDeckCanvas />
    </div>
  );
}
