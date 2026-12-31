"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { clamp01, smoothstep } from "@/lib/deckJourneyState";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

const STEPS = [
  {
    index: "01",
    title: "BREAK THE SEAL.",
    body: "The tuck flap lifts on its scored hinge. Fifty-four cards wait under compressed paperboard, sealed for a run of 2,500.",
    metric: "HINGE OPENING // 158°",
  },
  {
    index: "02",
    title: "DRAW THE DECK.",
    body: "Crushed premium stock rises out of the tuck box. Traditionally cut edges align into a single coherent block before release.",
    metric: "STOCK THICKNESS // 0.28MM",
  },
  {
    index: "03",
    title: "OPEN THE FAN.",
    body: "Air-cushion embossing traps micro-pockets of air between every card. Fifty-two cards spread into one continuous 128° arc.",
    metric: "FAN ARC // 128°",
  },
];

export default function UnboxSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const fanDesktopRef = useRef<HTMLSpanElement>(null);
  const fanMobileRef = useRef<HTMLSpanElement>(null);
  const lastStepRef = useRef(0);
  const lastCtaRef = useRef(false);
  const [step, setStep] = useState(0);
  const [showCta, setShowCta] = useState(false);
  const { addItem, currency } = useCartStore();
  const reducedMotion = useReducedMotion();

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
      const degrees = `${Math.round(128 * smoothstep(0.5, 0.85, p))}°`;
      for (const node of [fanDesktopRef.current, fanMobileRef.current]) {
        if (node && node.textContent !== degrees) node.textContent = degrees;
      }

      const nextStep = p < 0.3 ? 0 : p < 0.5 ? 1 : 2;
      if (nextStep !== lastStepRef.current) {
        lastStepRef.current = nextStep;
        setStep(nextStep);
      }
      const nextCta = p >= 0.85;
      if (nextCta !== lastCtaRef.current) {
        lastCtaRef.current = nextCta;
        setShowCta(nextCta);
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top bottom",
      end: "bottom top",
      onUpdate: update,
      onRefresh: update,
    });
    // Also update synchronously on native scroll/resize so step copy, fan arc
    // and progress bar never lag a frame behind the visual scroll position.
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
        <div className="relative flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.6fr)]">
          {/* Left editorial column (desktop) */}
          <div className="relative z-40 hidden flex-col justify-between border-r border-stone bg-paper p-8 md:order-1 md:flex md:p-10">
            <div key={current.index} className="unbox-copy">
              <h2 className="font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-[-0.045em] lg:text-5xl">
                {current.title}
              </h2>
              <p className="mt-6 max-w-sm text-[18px] leading-[1.4] text-graphite">{current.body}</p>
            </div>

            <div className="space-y-4">
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink" aria-live="off">
                FAN ARC // <span ref={fanDesktopRef}>0°</span> → 128°
              </p>
              <AnimatePresence>
                {showCta && (
                  <motion.button
                    type="button"
                    onClick={() => addItem(products[0])}
                    initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="btn-primary magnetic-button h-12 gap-6 px-5"
                  >
                    Acquire Edition 01 — {formatPrice(products[0].price, currency)} <ArrowRight size={16} strokeWidth={1.5} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Single 3D deck stage */}
          <div className="relative order-1 min-h-0 flex-1 overflow-hidden md:order-2 md:flex-none">
            <div data-deck-anchor="unbox" className="pointer-events-none absolute inset-4 md:inset-8" />
          </div>

          {/* Mobile compact caption */}
          <div className="relative z-40 border-t border-stone bg-paper px-6 py-4 md:hidden">
            <p className="font-display text-2xl font-extrabold uppercase tracking-[-0.03em]">{current.title}</p>
            <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.08em] text-ink">
              FAN ARC // <span ref={fanMobileRef}>0°</span> → 128°
            </p>
            <AnimatePresence>
              {showCta && (
                <motion.button
                  type="button"
                  onClick={() => addItem(products[0])}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
                  transition={{ duration: 0.3 }}
                  className="btn-primary magnetic-button mt-4 h-12 gap-6 px-5"
                >
                  Acquire Edition 01 — {formatPrice(products[0].price, currency)} <ArrowRight size={16} strokeWidth={1.5} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="relative z-40 border-t border-stone bg-paper">
          <div className="h-[2px] w-full origin-left bg-ink" ref={progressRef} style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </section>
  );
}
