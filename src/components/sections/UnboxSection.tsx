"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { clamp01 } from "@/lib/deckJourneyState";

const STEPS = [
  {
    index: "01",
    label: "OPEN SEAL",
    title: "Break the seal.",
    body: "The tuck flap lifts on its scored hinge. Fifty-four cards wait under compressed paperboard, sealed for a run of 2,500.",
    metric: "HINGE OPENING // 158°",
  },
  {
    index: "02",
    label: "LIFT CORE",
    title: "Lift the core.",
    body: "Crushed premium stock rises out of the tuck box. Traditionally cut edges align into a single coherent block before release.",
    metric: "STOCK THICKNESS // 0.28MM",
  },
  {
    index: "03",
    label: "FULL FAN",
    title: "Open the fan.",
    body: "Air-cushion embossing traps micro-pockets of air between every card. Fifty-two faces spread into one continuous 128° arc.",
    metric: "FAN ARC // 128°",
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
      const p = clamp01((72 - rect.top) / runway);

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
    // Also update synchronously on native scroll/resize so step copy and progress
    // bar never lag a frame behind the visual scroll position.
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
      <div ref={stickyRef} data-unbox-sticky className="sticky top-[72px] flex h-[calc(100vh-72px)] flex-col overflow-hidden bg-paper">
        <div className="relative z-40 flex items-center justify-between border-b border-ink/10 bg-paper px-6 py-4 md:px-10">
          <p className="technical-label">
            <span className="mr-2 inline-block h-2 w-2 bg-signal" /> UNBOX PROTOCOL // EDITION 01
          </p>
          <p className="technical-label" data-unbox-step-label>{current.index} / 03 — {current.label}</p>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.6fr)_minmax(0,0.88fr)]">
          {/* Left editorial column (desktop) */}
          <div className="relative z-40 hidden flex-col justify-between border-r border-ink/10 bg-paper p-6 md:order-1 md:flex md:p-10">
            <div className="flex items-center justify-between">
              <p className="technical-label">SEQUENCE // {current.index}</p>
              <p className="font-mono text-[10px] text-graphite">1.32 × 1.86 IN</p>
            </div>
            <div key={current.index} className="unbox-copy py-8">
              <p className="font-mono text-xs text-signal">STEP {current.index}</p>
              <h2 className="mt-4 font-display text-4xl font-bold leading-[0.95] tracking-[-0.04em] lg:text-5xl">
                {current.title}
              </h2>
              <p className="mt-6 max-w-sm text-sm leading-6 text-graphite">{current.body}</p>
              <p className="mt-8 inline-block border border-ink/15 px-3 py-2 font-mono text-[10px] tracking-[0.12em]">{current.metric}</p>
            </div>
            <p className="technical-label text-graphite">SCROLL TO ADVANCE SEQUENCE ↓</p>
          </div>

          {/* Single 3D deck stage */}
          <div className="relative order-1 min-h-0 flex-1 overflow-hidden md:order-2 md:flex-none">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(23,23,23,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(23,23,23,.05) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 border border-ink/20" />
            <div data-deck-anchor="unbox" className="pointer-events-none absolute inset-4 md:inset-8" />
          </div>

          {/* Mobile compact caption */}
          <div className="relative z-40 border-t border-ink/10 bg-paper px-6 py-4 md:hidden">
            <p className="font-display text-2xl font-bold tracking-[-0.03em]">{current.title}</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">{current.metric}</p>
          </div>

          {/* Right technical column (desktop) */}
          <div className="relative z-40 hidden flex-col justify-between border-l border-ink/10 bg-paper p-6 md:order-3 md:flex md:p-10">
            <p className="technical-label">SPECIMEN // ARO-001</p>
            <dl className="space-y-6 font-mono text-xs">
              <div className="border-b border-ink/10 pb-4">
                <dt className="text-[10px] text-graphite">DECK COUNT</dt>
                <dd className="mt-2 font-display text-3xl font-bold">52 + 2</dd>
              </div>
              <div className="border-b border-ink/10 pb-4">
                <dt className="text-[10px] text-graphite">FINISH</dt>
                <dd className="mt-2 font-display text-xl font-bold">AIR-CUSHION</dd>
              </div>
              <div className="border-b border-ink/10 pb-4">
                <dt className="text-[10px] text-graphite">CUT</dt>
                <dd className="mt-2 font-display text-xl font-bold">TRADITIONAL</dd>
              </div>
            </dl>
            <p className="font-mono text-[10px] leading-4 text-graphite">EACH FACE AND BACK RENDERED SEPARATELY ON 52 INDIVIDUAL CARDS.</p>
          </div>
        </div>

        <div className="relative z-40 border-t border-ink/10 bg-paper">
          <div className="h-[2px] w-full origin-left bg-signal" ref={progressRef} style={{ transform: "scaleX(0)" }} />
          <div className="grid grid-cols-3">
            {STEPS.map((s, i) => (
              <div
                key={s.index}
                className={`flex items-center gap-3 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors md:px-8 md:py-4 ${
                  i === step ? "bg-carbon text-paper" : "text-graphite"
                } ${i < 2 ? "border-r border-ink/10" : ""}`}
              >
                <span className={i === step ? "text-silver" : "text-ink"}>{s.index}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
