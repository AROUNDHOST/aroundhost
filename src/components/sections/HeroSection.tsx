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
    <section className="relative bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="grid min-h-[calc(100svh-72px)] items-center gap-8 py-8 md:py-12 lg:grid-cols-[1.04fr_1fr] lg:gap-12">
          {/* Copy column — above the fixed 3D canvas */}
          <div className="relative z-20 flex flex-col justify-center">
            <p className="mono-label text-graphite">AROUND // Edition 01 — Kinetic Geometry</p>

            <h1 className="hero-title mt-5 max-w-[10.5ch] text-ink">ENGINEERED FOR MOTION.</h1>

            <p className="mt-6 max-w-md font-serif text-[18px] leading-[1.5] text-ink md:text-[20px]">
              AROUND Edition 01: crushed premium stock. Designed for packet cuts, fans &amp; isolations.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => addItem(EDITION_01, 1, true)}
                className="btn-primary hero-cta group h-[52px] justify-between gap-6 px-6 sm:justify-center"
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
                className="btn-outline hero-cta h-[52px] px-6"
              >
                Explore spec sheet
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone pt-5 font-mono text-[12px] uppercase tracking-[0.05em] text-graphite">
              <span className="text-ink">Limited to 2500 decks</span>
              <span aria-hidden="true" className="text-stone">/</span>
              <span>Worldwide shipping from Milano</span>
              <span aria-hidden="true" className="text-stone">/</span>
              <span>Free shipping over {thresholdLabel}</span>
            </div>
          </div>

          {/* Black stage with halftone cracks — background sits below fixed 3D canvas */}
          <div className="relative overflow-hidden rounded-[20px] border border-carbon bg-carbon">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl("/images/halftone-cracks.png")}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            <div
              data-deck-anchor="hero"
              className="relative aspect-square w-full min-h-[320px]"
            >
              {/* Static poster fallback (also shown until 3D textures finish compiling) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl("/images/hero-poster.jpg")}
                alt="AROUND Edition 01 sealed tuck box on black halftone-cracks studio stage"
                className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
                  live3d ? "opacity-0" : "opacity-100"
                }`}
              />
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 font-mono text-[12px] uppercase tracking-[0.08em] text-ash md:px-6">
              <span>Fig. 01 // Tuck box</span>
              <span>2500 run</span>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-5 py-4 font-mono text-[12px] uppercase tracking-[0.08em] text-ash md:px-6">
              <span>Kinetic Geometry</span>
              <span>Milano</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
