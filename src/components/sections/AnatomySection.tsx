"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const layers = [
  ["01", "VEGETABLE-BASED INK", "HI-CONTRAST / LOW MIGRATION", "DENSITY 14.2%"],
  ["02", "LINEN AIR-CUSHION", "PROPRIETARY EMBOSSING", "FRICTION 0.18"],
  ["03", "CRUSHED BEE STOCK", "TRIPLE-LAYERED CORE", "THICKNESS 0.28MM"],
  ["04", "DIAMOND-BLADE CUT", "SMOOTH FARO EDGES", "SNAP INDEX 92"],
];

export default function AnatomySection() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px) and (min-height: 640px)", () => {
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "+=180%",
        pin: true,
        scrub: true,
        onUpdate: (self) => setActive(Math.min(3, Math.floor(self.progress * 4))),
      });
      return () => trigger.kill();
    });

    mm.add("(max-width: 767px), (max-height: 639px)", () => {
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top 70%",
        end: "bottom 35%",
        scrub: true,
        onUpdate: (self) => setActive(Math.min(3, Math.floor(self.progress * 4))),
      });
      return () => trigger.kill();
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={section} id="craft" className="grid bg-carbon text-paper md:min-h-screen md:grid-cols-2">
      <div className="relative flex items-center justify-center overflow-hidden border-b border-white/10 p-6 md:border-b-0 md:border-r md:p-10">
        <div className="relative h-[340px] w-[280px] sm:h-[420px] sm:w-[300px]">
          {layers.map((layer, index) => (
            <div key={layer[0]} className="absolute left-1/2 top-1/2 h-[240px] w-[170px] border border-white/45 transition-all duration-700 sm:h-[280px] sm:w-[200px]" style={{ transform: `translate(-50%, calc(-50% + ${(index - active) * 26}px)) rotate(${-20 + index * 13 + active * 2}deg)`, background: index === 0 ? "#F4F3EF" : index === 1 ? "#FF3B00" : index === 2 ? "#EAE8E1" : "#111111", zIndex: 4 - index, opacity: index <= active ? 1 : 0.25 }} />
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center p-6 md:p-12">
        <p className="technical-label text-white/40">ANATOMY // 01—04</p>
        {layers.map((layer, index) => (
          <button type="button" key={layer[0]} onClick={() => setActive(index)} className={`grid grid-cols-[44px_1fr] border-b border-white/10 py-5 text-left transition-opacity ${index === active ? "opacity-100" : "opacity-35"}`}>
            <span className="font-mono text-xs text-signal">{layer[0]}</span>
            <span>
              <strong className="block font-display text-xl md:text-2xl">{layer[1]}</strong>
              <span className="mt-2 block font-mono text-[9px] tracking-[0.12em] text-white/50">{layer[2]} // {layer[3]}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
