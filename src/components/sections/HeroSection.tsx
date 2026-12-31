"use client";

import { ArrowRight } from "lucide-react";
import { EDITION_01, SHIPPING_THRESHOLD, productPrice } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";
import { useDeckJourney } from "@/components/home/deckJourneyContext";

export default function HeroSection() {
  const currency = useCartStore((state) => state.currency);
  const addItem = useCartStore((state) => state.addItem);
  const { live3d, reducedMotion } = useDeckJourney();

  const priceLabel = formatPrice(productPrice(EDITION_01, currency), currency);
  const thresholdLabel = formatPrice(SHIPPING_THRESHOLD[currency], currency);

  const onSpecSheetClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("specs");
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <section className="relative overflow-hidden bg-carbon pt-[72px] text-paper">
      {/* Full-bleed halftone-cracks background across the entire hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl("/images/halftone-cracks.png")}
          alt=""
          className="h-full w-full object-cover"
        />
        {/* Readability scrims: keep halftone texture visible while text stays WCAG-legible */}
        <div className="absolute inset-0 bg-carbon/35" />
        <div className="absolute inset-0 bg-gradient-to-b from-carbon/80 via-carbon/65 to-carbon/40 lg:hidden" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-carbon via-carbon/85 to-carbon/25 lg:block" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="grid min-h-[calc(100svh-72px)] items-center gap-8 py-10 md:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:py-12">
          {/* Copy column — above the background and above the fixed 3D canvas */}
          <div className="relative z-20 flex flex-col justify-center">
            <p className="mono-label text-ash">AROUND // Edition 01 — Kinetic Geometry</p>

            <h1 className="hero-title mt-5 max-w-[10.5ch] text-paper">ENGINEERED FOR MOTION.</h1>

            <p className="mt-6 max-w-md font-serif text-[18px] leading-[1.5] text-paper md:text-[20px]">
              AROUND Edition 01: crushed premium stock. Designed for packet cuts, fans &amp; isolations.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => addItem(EDITION_01, 1, true)}
                className="btn-light hero-cta group h-[52px] justify-between gap-6 px-6 sm:justify-center"
              >
                <span>{`Acquire Edition 01 — ${priceLabel}`}</span>
                <ArrowRight
                  size={15}
                  strokeWidth={1.6}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </button>
              <a
                href="#specs"
                onClick={onSpecSheetClick}
                className="btn-outline-light hero-cta h-[52px] px-6"
              >
                Explore spec sheet
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/25 pt-5 font-mono text-[12px] uppercase tracking-[0.05em] text-ash">
              <span className="text-paper">Limited to 2500 decks</span>
              <span aria-hidden="true" className="text-ash">/</span>
              <span>Worldwide shipping from Milano</span>
              <span aria-hidden="true" className="text-ash">/</span>
              <span>Free shipping over {thresholdLabel}</span>
            </div>
          </div>

          {/* 3D stage anchor — sits directly on the full-bleed background, no card frame */}
          <div className="relative">
            <div
              data-deck-anchor="hero"
              className="relative mx-auto h-[310px] w-full max-w-[680px] sm:h-[380px] lg:aspect-square lg:h-auto lg:max-w-none"
            >
              {/* Static poster fallback — soft radial mask blends it into the halftone backdrop */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl("/images/hero-poster.jpg")}
                alt="AROUND Edition 01 sealed tuck box on black halftone-cracks studio stage"
                className={`pointer-events-none absolute inset-0 h-full w-full object-contain [mask-image:radial-gradient(circle,black_56%,transparent_75%)] transition-opacity duration-500 ${
                  live3d ? "opacity-0" : "opacity-100"
                }`}
              />
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.08em] text-ash">
              <span>Fig. 01 // Tuck box</span>
              <span>2500 run</span>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.08em] text-ash">
              <span>Kinetic Geometry</span>
              <span>Milano</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
