"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";

export default function Preloader({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let alreadyLoaded = false;
    try {
      alreadyLoaded = sessionStorage.getItem("vortex-loaded") === "1";
    } catch {
      // Ignore storage access errors
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (alreadyLoaded || reducedMotion) return;

    const ctx = gsap.context(() => {
      const counter = { value: 0 };
      gsap.to(counter, {
        value: 100,
        delay: 0.12,
        duration: 1.25,
        ease: "power2.inOut",
        onStart: () => setVisible(true),
        onUpdate: () => {
          if (countRef.current) {
            countRef.current.textContent = String(Math.round(counter.value)).padStart(3, "0");
          }
        },
        onComplete: () => {
          const tl = gsap.timeline({
            onComplete: () => {
              setVisible(false);
              try {
                sessionStorage.setItem("vortex-loaded", "1");
              } catch {
                // Ignore storage access errors
              }
            },
          });
          tl.to(".preloader-panel-left", { xPercent: -100, duration: 0.9, ease: "expo.inOut" }, 0);
          tl.to(".preloader-panel-right", { xPercent: 100, duration: 0.9, ease: "expo.inOut" }, 0);
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      {visible && (
        <div ref={rootRef} className="fixed inset-0 z-[100] flex overflow-hidden text-paper">
          <div className="preloader-panel-left absolute inset-y-0 left-0 w-1/2 bg-carbon" />
          <div className="preloader-panel-right absolute inset-y-0 right-0 w-1/2 bg-carbon" />
          <div className="relative z-10 m-auto text-center">
            <p ref={countRef} className="font-mono text-6xl font-light md:text-8xl">000</p>
            <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">LAT 45.4642° N // LON 9.1900° E</p>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
