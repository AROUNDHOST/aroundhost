"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion, useWebGLSupport } from "@/lib/useMedia";
import { assetUrl } from "@/lib/utils";

const SpecDetailCanvas = dynamic(() => import("@/components/three/SpecDetailCanvas"), {
  ssr: false,
});

type SpecItem = {
  num: string;
  key: string;
  title: string;
  description: string;
  meta: string;
  image: string;
  alt: string;
};

const SPEC_ITEMS: SpecItem[] = [
  {
    num: "01",
    key: "ink",
    title: "Vegetable-based ink",
    description:
      "Soy- and vegetable-based black inks lay down deep, crisp geometry with minimal solvent migration — preserving the stock's surface tension and snap.",
    meta: "INK // SOY & VEGETABLE-BASED",
    image: "/images/specs/spec-ink.jpg",
    alt: "Macro study of vegetable-based black ink film over paper fibers",
  },
  {
    num: "02",
    key: "linen",
    title: "Linen air-cushion",
    description:
      "Cross-hatched linen embossing presses micro-pockets into the surface. Trapped air separates sliding cards so fans open with zero drag.",
    meta: "FINISH // LINEN EMBOSS",
    image: "/images/specs/spec-linen.jpg",
    alt: "Macro cross-section of linen air-cushion embossing channels",
  },
  {
    num: "03",
    key: "stock",
    title: "Crushed bee stock",
    description:
      "Bee-grade playing-card paper crushed to a thinner, denser gauge. Rigid enough for packet cuts and isolations, supple from the first fan.",
    meta: "STOCK // CRUSHED PREMIUM BEE",
    image: "/images/specs/spec-stock.jpg",
    alt: "Cross-section of crushed bee playing card stock layers",
  },
  {
    num: "04",
    key: "cut",
    title: "Diamond-blade cut",
    description:
      "Diamond-coated blades shear every card square to a uniform edge profile, tuned for clean faros, packet cuts and zero-lip handling.",
    meta: "CUT // DIAMOND-COATED BLADE",
    image: "/images/specs/spec-cut.jpg",
    alt: "Diamond-coated cutting disc and faro-interleaved deck edges",
  },
];

export default function AnatomySection() {
  const [active, setActive] = useState(0);
  const [stageReady, setStageReady] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const webglSupported = useWebGLSupport();

  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const manualLockRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const useLive3d = webglSupported === true && !reducedMotion;

  const handleStageReady = useCallback(() => {
    setStageReady(true);
  }, []);

  const onSelect = (index: number) => {
    manualLockRef.current = true;
    if (lockTimerRef.current !== null) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      manualLockRef.current = false;
      lockTimerRef.current = null;
    }, 1500);
    setActive(index);
  };

  useEffect(() => {
    return () => {
      if (lockTimerRef.current !== null) clearTimeout(lockTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (manualLockRef.current) return;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.specIndex);
          if (!Number.isNaN(idx)) setActive(idx);
        });
      },
      {
        root: null,
        rootMargin: "-30% 0px -50% 0px",
        threshold: 0,
      },
    );

    rowRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const current = SPEC_ITEMS[active];

  return (
    <section id="specs" className="relative z-20 scroll-mt-[72px] bg-carbon text-paper">
      <div className="mx-auto max-w-[1440px] px-6 py-20 md:px-10 md:py-28">
        <div className="flex flex-col gap-4 border-b border-white/20 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mono-label text-ash">Technical sheet // Edition 01</p>
            <h2 className="section-title mt-4 text-paper">SPECIFICATIONS</h2>
          </div>
          <p className="max-w-sm font-serif text-[16px] leading-[1.55] text-ash">
            Four engineering decisions behind how Edition 01 cuts, fans and holds its shape.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-10 lg:grid lg:grid-cols-[1.08fr_1fr] lg:items-start lg:gap-14">
          {/* 3D / poster stage — left on desktop, below items on mobile */}
          <div className="order-2 w-full lg:order-1 lg:sticky lg:top-24">
            <div className="relative aspect-[6/5] w-full overflow-hidden rounded-[20px] border border-white/20 bg-carbon">
              {useLive3d ? (
                <div className="absolute inset-0">
                  <SpecDetailCanvas active={active} onReady={handleStageReady} />
                </div>
              ) : null}

              {/* Static poster fallback (and crossfade layer until 3D models are ready) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={current.image}
                src={assetUrl(current.image)}
                alt={current.alt}
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                  useLive3d && stageReady ? "opacity-0" : "opacity-100"
                }`}
              />

              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 py-4 font-mono text-[12px] uppercase tracking-[0.08em] text-paper md:px-6">
                <span className="rounded-full bg-carbon/85 px-3 py-1">FIG. {current.num} // MACRO</span>
                <span className="rounded-full bg-carbon/85 px-3 py-1">{useLive3d ? "3D LIVE" : "STUDY"}</span>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-5 py-4 font-mono text-[12px] uppercase tracking-[0.06em] text-paper md:px-6">
                <span className="rounded-full bg-carbon/85 px-3 py-1">{current.meta}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.06em] text-ash">
              <span>Click an item or scroll to inspect</span>
              <span>
                {current.num} / 0{SPEC_ITEMS.length}
              </span>
            </div>
          </div>

          {/* 4 spec items — above stage on mobile, right column on desktop */}
          <div className="order-1 flex flex-col gap-3 lg:order-2">
            {SPEC_ITEMS.map((item, i) => {
              const isActive = active === i;
              return (
                <div
                  key={item.key}
                  data-spec-index={i}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  className={`rounded-[20px] border transition-colors duration-300 ${
                    isActive ? "border-paper bg-[#161615]" : "border-white/20 bg-transparent"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelect(i)}
                    className="flex w-full flex-col items-start gap-3 p-6 text-left md:p-7"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className={`font-mono text-[12px] tracking-[0.1em] ${isActive ? "text-paper" : "text-ash"}`}>
                        {item.num}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${isActive ? "bg-paper" : "bg-ash"}`}
                      />
                    </div>
                    <h3
                      className={`font-display text-[24px] font-bold uppercase leading-[1.05] tracking-[-0.03em] md:text-[30px] ${
                        isActive ? "text-paper" : "text-ash"
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p
                      className={`max-w-lg font-serif text-[15px] leading-[1.55] md:text-[16px] ${
                        isActive ? "text-paper" : "text-ash"
                      }`}
                    >
                      {item.description}
                    </p>
                    <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-ash">
                      {item.meta}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
