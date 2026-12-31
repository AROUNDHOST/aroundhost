"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { EDITION_01, productPrice } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";
import { useDeckJourney } from "@/components/home/deckJourneyContext";

const HEADINGS = ["BREAK THE SEAL.", "DRAW THE DECK.", "OPEN THE FAN."] as const;

const POSTERS = [
  { src: "/images/unbox-poster-seal.jpg", alt: "Sealed AROUND Edition 01 tuck box as top flap begins to open" },
  { src: "/images/unbox-poster-draw.jpg", alt: "AROUND Edition 01 deck lifting clear out of the open tuck box" },
  { src: "/images/unbox-poster-fan.jpg", alt: "Fifty-two AROUND cards open into one continuous 128 degree fan" },
] as const;

const PHASE_STEPS = [
  { label: "01 Seal", p: 0 },
  { label: "02 Flap", p: 0.22 },
  { label: "03 Draw", p: 0.44 },
  { label: "04 128° fan", p: 0.92 },
] as const;

function fanAmount(p: number) {
  const t = Math.min(1, Math.max(0, (p - 0.5) / 0.35));
  return t * t * (3 - 2 * t);
}

export default function UnboxSection() {
  const { subscribe, shared, live3d, pinned, setManualProgress } = useDeckJourney();
  const currency = useCartStore((state) => state.currency);
  const addItem = useCartStore((state) => state.addItem);

  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [fanReady, setFanReady] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const arcSpanRef = useRef<HTMLSpanElement>(null);
  const bigDegRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const apply = (pRaw: number) => {
      const p = Math.min(1, Math.max(0, pRaw));
      const deg = fanAmount(p) * 128;
      const degRounded = Math.round(deg);

      if (arcSpanRef.current) arcSpanRef.current.textContent = String(degRounded);
      if (bigDegRef.current) bigDegRef.current.textContent = `${degRounded}°`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${(deg / 128).toFixed(4)})`;
      if (sectionRef.current) sectionRef.current.setAttribute("data-fan-angle", String(degRounded));

      const nextPhase: 0 | 1 | 2 = p < 0.3 ? 0 : p < 0.5 ? 1 : 2;
      const nextStep = p < 0.15 ? 0 : p < 0.3 ? 1 : p < 0.5 ? 2 : 3;
      const nextFanReady = p >= 0.85;

      setPhase((prev) => (prev === nextPhase ? prev : nextPhase));
      setStepIndex((prev) => (prev === nextStep ? prev : nextStep));
      setFanReady((prev) => (prev === nextFanReady ? prev : nextFanReady));
    };

    apply(shared.current.p);
    return subscribe(apply);
  }, [subscribe, shared]);

  const priceLabel = formatPrice(productPrice(EDITION_01, currency), currency);
  const posterIndex = phase;
  const ctaVisible = fanReady || !pinned;

  return (
    <section
      id="unbox"
      ref={sectionRef}
      data-fan-angle="0"
      aria-label="Unbox and fan study"
      className="relative bg-[#E3E3DF]"
    >
      {/* Transparent pinned layer above the fixed 3D canvas; section bg below canvas */}
      <div data-unbox-pin className="relative z-20 min-h-[100svh] bg-transparent pt-[72px] lg:h-[100svh]">
        <div className="mx-auto flex h-full max-w-[1440px] flex-col px-6 pb-5 pt-4 md:px-10 md:pb-8 md:pt-6 lg:grid lg:grid-cols-[minmax(320px,0.85fr)_1.4fr] lg:items-center lg:gap-10 lg:pt-0">
          {/* Left copy & live indicator */}
          <div className="shrink-0">
            <div className="flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">
              <span className="inline-block h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
              <span>Edition 01 // Unbox sequence</span>
            </div>

            <div className="mt-2 min-h-[3.8rem] sm:min-h-[4.6rem] lg:mt-4 lg:min-h-[8.5rem]">
              <h2 className="font-display text-[32px] font-extrabold uppercase leading-[0.94] tracking-[-0.045em] text-ink sm:text-[44px] lg:text-[64px]">
                {HEADINGS[phase]}
              </h2>
            </div>

            <p className="mt-2 max-w-md font-serif text-[14px] leading-[1.45] text-ink sm:text-[15px] md:text-[17px] lg:mt-4">
              Air-cushion embossing traps micro-pockets of air between every card. Fifty-two cards spread into one continuous 128° arc.
            </p>

            <div className="mt-3 max-w-md rounded-2xl border border-stone bg-paper p-3.5 lg:mt-7 lg:p-5">
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink">
                {"FAN ARC // "}
                <span ref={arcSpanRef} data-fan-arc-readout>{0}</span>
                {"° → 128°"}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <span
                  ref={bigDegRef}
                  className="font-mono text-[34px] font-medium leading-none text-ink lg:text-[46px]"
                >
                  0°
                </span>
                <span className="font-mono text-[12px] uppercase tracking-[0.05em] text-graphite">
                  52 cards // Max 128°
                </span>
              </div>
              <div className="mt-3 h-[2px] w-full bg-stone" aria-hidden="true">
                <div ref={barRef} className="h-full w-full origin-left bg-ink" style={{ transform: "scaleX(0)" }} />
              </div>
            </div>

            {!pinned && (
              <div className="mt-4 max-w-md">
                <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
                  Phase control
                </p>
                <div className="grid grid-cols-4 gap-2" role="group" aria-label="Unbox phase controls">
                  {PHASE_STEPS.map((step, index) => {
                    const active = stepIndex === index;
                    return (
                      <button
                        key={step.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setManualProgress(step.p)}
                        className={`h-10 rounded-lg border px-1.5 font-mono text-[11px] uppercase tracking-[0.02em] transition-colors sm:text-[12px] ${
                          active
                            ? "border-carbon bg-carbon text-paper"
                            : "border-graphite bg-paper text-ink hover:bg-paper/70"
                        }`}
                      >
                        {step.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              className={`mt-4 transition-opacity duration-300 lg:mt-6 ${
                ctaVisible ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
              aria-hidden={!ctaVisible}
            >
              <button
                type="button"
                tabIndex={ctaVisible ? 0 : -1}
                onClick={() => addItem(EDITION_01, 1, true)}
                className="btn-primary unbox-cta group h-[50px] w-full justify-between px-5 sm:w-auto sm:justify-center sm:gap-6"
              >
                <span>{`Acquire Edition 01 — ${priceLabel}`}</span>
                <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Anchor area for the persistent 3D fan — keep background transparent */}
          <div className="relative mt-3 min-h-[200px] w-full flex-1 lg:mt-0 lg:h-[80%] lg:flex-none">
            <div data-deck-anchor="unbox" className="relative h-full w-full">
              {/* Static poster fallback when WebGL is off / reduced motion, until 3D is live */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl(POSTERS[posterIndex].src)}
                alt={POSTERS[posterIndex].alt}
                className={`pointer-events-none absolute inset-0 h-full w-full rounded-[20px] bg-[#E3E3DF] object-contain transition-opacity duration-500 ${
                  live3d ? "opacity-0" : "opacity-100"
                }`}
              />
            </div>

            <div className="pointer-events-none absolute bottom-2 right-2 hidden font-mono text-[12px] uppercase tracking-[0.08em] text-graphite lg:block">
              {pinned ? `SCROLL TO FAN // P ${(phase === 0 ? "00–29" : phase === 1 ? "30–49" : "50–100")}%` : "PHASE STUDY // 52 CARDS"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
