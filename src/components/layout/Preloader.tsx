"use client";

import { useEffect, useState } from "react";
import { gsap } from "gsap";

export default function Preloader({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("vortex-loaded")) {
      setVisible(false);
      return;
    }
    setVisible(true);
    let value = 0;
    const counter = { value: 0 };
    const timer = window.setTimeout(() => {
      gsap.to(counter, {
        value: 100,
        duration: 1.25,
        ease: "power2.inOut",
        onUpdate: () => {
          value = Math.round(counter.value);
          const el = document.querySelector("[data-preload-count]");
          if (el) el.textContent = String(value).padStart(3, "0");
        },
        onComplete: () => {
          gsap.to(".preloader-panel-left", { xPercent: -100, duration: 0.9, ease: "expo.inOut" });
          gsap.to(".preloader-panel-right", { xPercent: 100, duration: 0.9, ease: "expo.inOut", onComplete: () => {
            setVisible(false);
            sessionStorage.setItem("vortex-loaded", "1");
          } });
        },
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      {visible && (
        <div className="fixed inset-0 z-[100] flex overflow-hidden text-paper">
          <div className="preloader-panel-left absolute inset-y-0 left-0 w-1/2 bg-carbon" />
          <div className="preloader-panel-right absolute inset-y-0 right-0 w-1/2 bg-carbon" />
          <div className="relative z-10 m-auto text-center">
            <p data-preload-count className="font-mono text-6xl font-light md:text-8xl">000</p>
            <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">LAT 45.4642° N // LON 9.1900° E</p>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
