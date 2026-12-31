"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { deckJourney } from "@/lib/deckJourneyState";
import MacroFieldCanvas from "@/components/effects/MacroFieldCanvas";

// GSAP pin wraps the section in a pin-spacer, so its cleanup must run before
// React unmounts the DOM nodes (otherwise removeChild throws NotFoundError).
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const layers = [
  {
    index: "01",
    title: "Vegetable-based ink",
    detail: "Macro of the print — dense, crisp linework with low migration.",
    spec: "HI-CONTRAST // DENSITY 14.2%",
  },
  {
    index: "02",
    title: "Linen air-cushion",
    detail: "Macro of the texture — pressed micro-pockets of air.",
    spec: "PROPRIETARY EMBOSSING // FRICTION 0.18",
  },
  {
    index: "03",
    title: "Crushed bee stock",
    detail: "Cross-section of the thickness — a triple-layered core.",
    spec: "THICKNESS 0.28MM",
  },
  {
    index: "04",
    title: "Diamond-blade cut",
    detail: "Macro of the edge and faro — clean light along every border.",
    spec: "SMOOTH FARO EDGES // SNAP INDEX 92",
  },
];

export default function AnatomySection() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useIsomorphicLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)", () => {
      deckJourney.anatomyActive = 0;
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "+=180%",
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 4));
          deckJourney.anatomyP = self.progress;
          deckJourney.anatomyActive = idx;
          deckJourney.invalidate?.();
          setActive(idx);
        },
      });
      return () => {
        trigger.kill();
        deckJourney.anatomyP = 0;
      };
    });

    mm.add("(max-width: 767px), (max-height: 639px), (prefers-reduced-motion: reduce)", () => {
      deckJourney.anatomyP = 0;
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top 70%",
        end: "bottom 35%",
        scrub: true,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 4));
          deckJourney.anatomyActive = idx;
          setActive(idx);
        },
      });
      return () => trigger.kill();
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={section} id="spec-sheet" data-active-layer={active} className="relative grid bg-carbon text-paper md:min-h-screen md:grid-cols-2">
      <div className="relative flex items-center justify-center overflow-hidden border-b border-white/15 p-6 md:border-b-0 md:border-r md:p-10">
        <MacroFieldCanvas variant="anatomy" />
        <div data-deck-anchor="anatomy" className="relative flex h-[340px] w-[280px] items-center justify-center sm:h-[420px] sm:w-[300px] md:h-[460px] md:w-[380px]">
          <div className="anatomy-2d-fallback relative h-full w-full">
            {layers.map((layer, index) => (
              <div
                key={layer.index}
                className="absolute left-1/2 top-1/2 h-[240px] w-[170px] border border-white/45 transition-all duration-700 sm:h-[280px] sm:w-[200px]"
                style={{
                  transform: `translate(-50%, calc(-50% + ${(index - active) * 26}px)) rotate(${-20 + index * 13 + active * 2}deg)`,
                  background: index === 0 ? "#F5F5F3" : index === 1 ? "#A6A6A6" : index === 2 ? "#E8E8E6" : "#171717",
                  zIndex: 4 - index,
                  opacity: index <= active ? 1 : 0.3,
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="relative z-40 flex flex-col justify-center bg-carbon p-6 md:p-12">
        <div className="mb-4">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-silver">Specifications // Edition 01</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-[-0.045em] md:text-5xl">
            Built to move.
          </h2>
        </div>
        {layers.map((layer, index) => (
          <button
            type="button"
            key={layer.index}
            onClick={() => { setActive(index); deckJourney.anatomyActive = index; deckJourney.invalidate?.(); }}
            aria-pressed={active === index}
            className={`grid grid-cols-[44px_1fr] border-t border-white/15 py-5 text-left transition-opacity ${
              index === active ? "opacity-100" : "opacity-70 hover:opacity-100"
            }`}
          >
            <span className="font-mono text-[12px] text-silver">{layer.index}</span>
            <span>
              <strong className="block font-display text-xl font-extrabold uppercase md:text-2xl">{layer.title}</strong>
              <span className="mt-2 block font-editorial text-[14px] leading-[1.4] text-silver">{layer.detail}</span>
              <span className="mt-2 block font-mono text-[12px] tracking-[0.08em] text-silver">{layer.spec}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
