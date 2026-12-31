"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { clamp01 } from "@/lib/deckJourneyState";

const STEPS = [
  {
    index: "01",
    label: "Open seal",
    title: "Break the seal.",
    body: "The tuck flap lifts on its scored hinge. Fifty-four cards wait under compressed paperboard, sealed for a run of 2,500.",
    metric: "Hinge opening 158°",
  },
  {
    index: "02",
    label: "Lift core",
    title: "Lift the core.",
    body: "Crushed premium stock rises out of the tuck box. Traditionally cut edges align into a single coherent block before release.",
    metric: "Stock thickness 0.28 mm",
  },
  {
    index: "03",
    label: "Full fan",
    title: "Open the fan.",
    body: "Air-cushion embossing traps micro-pockets of air between every card. Fifty-two faces spread into one continuous 128° arc.",
    metric: "Fan arc 128°",
  },
];

export default function UnboxSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const lastStepRef = useRef(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const update = () => {
      const el = sectionRef.current;
      const stickyEl = stickyRef.current;
      if (!el || !stickyEl) return;
      const rect = el.getBoundingClientRect();
      const runway = Math.max(1, el.offsetHeight - stickyEl.offsetHeight);
      const p = clamp01((108 - rect.top) / runway);

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const nextStep = p < 0.34 ? 0 : p < 0.62 ? 1 : 2;
      if (nextStep !== lastStepRef.current) {
        lastStepRef.current = nextStep;
        setStep(nextStep);
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top bottom",
      end: "bottom top",
      onUpdate: update,
      onRefresh: update,
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    return () => {
      trigger.kill();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const current = STEPS[step];

  return (
    <section ref={sectionRef} id="unbox" className="relative h-[280vh] bg-paper md:h-[320vh]" aria-label="Unboxing and fan">
      <div ref={stickyRef} data-unbox-sticky className="sticky top-[108px] flex h-[calc(100vh-108px)] flex-col overflow-hidden bg-paper">
        <div className="relative flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.6fr)_minmax(0,0.88fr)]">
          {/* Left editorial column (desktop) */}
          <div className="relative z-40 hidden flex-col justify-center border-r border-stone bg-paper p-8 md:order-1 md:flex md:p-10">
            <div key={current.index}>
              <h2 className="heading-sm">{current.title}</h2>
              <p className="mt-4 max-w-sm text-[16px] leading-[1.5] text-graphite">{current.body}</p>
              <p className="caption-sans mt-8 text-ink">{current.metric}</p>
            </div>
          </div>

          {/* Single 3D deck stage on a dark atmospheric surface */}
          <div className="relative order-1 min-h-0 flex-1 overflow-hidden md:order-2 md:flex-none">
            <div className="absolute inset-4 rounded-[24px] bg-carbon md:inset-8" />
            <div data-deck-anchor="unbox" className="pointer-events-none absolute inset-4 md:inset-8" />
          </div>

          {/* Mobile compact caption */}
          <div className="relative z-40 border-t border-stone bg-paper px-6 py-4 md:hidden">
            <h2 className="heading-sm">{current.title}</h2>
            <p className="caption-sans mt-2 text-graphite">{current.metric}</p>
          </div>

          {/* Right technical column (desktop) */}
          <div className="relative z-40 hidden flex-col justify-center border-l border-stone bg-paper p-8 md:order-3 md:flex md:p-10">
            <dl className="space-y-6">
              <div className="border-b border-stone pb-4">
                <dt className="caption-sans text-graphite">Deck count</dt>
                <dd className="mt-2 font-mono text-[15px] text-ink">52 + 2</dd>
              </div>
              <div className="border-b border-stone pb-4">
                <dt className="caption-sans text-graphite">Finish</dt>
                <dd className="mt-2 font-mono text-[15px] text-ink">Air-cushion</dd>
              </div>
              <div className="border-b border-stone pb-4">
                <dt className="caption-sans text-graphite">Cut</dt>
                <dd className="mt-2 font-mono text-[15px] text-ink">Traditional</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="relative z-40 border-t border-stone bg-paper">
          <div className="h-[2px] w-full origin-left bg-ink" ref={progressRef} style={{ transform: "scaleX(0)" }} />
          <div className="grid grid-cols-3">
            {STEPS.map((s, i) => (
              <div
                key={s.index}
                className={`caption-sans flex items-center gap-3 px-4 py-3 transition-colors md:px-8 md:py-4 ${
                  i === step ? "text-ink" : "text-silver"
                } ${i < 2 ? "border-r border-stone" : ""}`}
              >
                <span>{s.index}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
