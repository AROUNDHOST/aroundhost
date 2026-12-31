"use client";

import { useRef } from "react";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, useCartStore } from "@/store/useCartStore";
import { products } from "@/data/products";
import { motion } from "motion/react";
import { formatPrice } from "@/lib/utils";
import { deckJourney } from "@/lib/deckJourneyState";
import MacroFieldCanvas from "@/components/effects/MacroFieldCanvas";

export default function HeroSection() {
  const { addItem, currency } = useCartStore();
  const dragRef = useRef({ active: false, x: 0, y: 0 });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && !dragRef.current.active) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      deckJourney.dragRotY = Math.min(0.22, Math.max(-0.22, deckJourney.dragRotY * 0.75 + nx * 0.08));
      deckJourney.dragRotX = Math.min(0.14, Math.max(-0.14, deckJourney.dragRotX * 0.75 - ny * 0.06));
      deckJourney.invalidate?.();
      return;
    }
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    deckJourney.dragRotY = Math.min(1.4, Math.max(-1.4, deckJourney.dragRotY + dx * 0.006));
    deckJourney.dragRotX = Math.min(1.0, Math.max(-1.0, deckJourney.dragRotX + dy * 0.006));
    deckJourney.invalidate?.();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onPointerLeave = () => {
    if (dragRef.current.active) return;
    deckJourney.dragRotX = 0;
    deckJourney.dragRotY = 0;
    deckJourney.invalidate?.();
  };

  return (
    <section className="relative grid min-h-[calc(100vh-72px)] grid-cols-1 border-b border-stone pt-[72px] md:grid-cols-[1.08fr_0.92fr]">
      <div className="relative z-40 flex min-h-[620px] flex-col justify-between border-r border-stone bg-paper p-8 md:p-12 lg:p-16">
        <motion.div initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
          <h1 className="hero-title">ENGINEERED<br />FOR MOTION.</h1>
          <p className="mt-8 max-w-xl text-[20px] leading-[1.4] text-ink">
            AROUND Edition 01: crushed premium stock. Designed for packet cuts, fans &amp; isolations.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <button type="button" onClick={() => addItem(products[0])} className="btn-primary magnetic-button h-14 gap-8 px-6">
              Acquire Edition 01 — {formatPrice(products[0].price, currency)} <ArrowRight size={17} strokeWidth={1.5} />
            </button>
            <a href="#spec-sheet" className="btn-outline h-14 gap-8 px-6 border-stone text-ink max-md:w-full max-md:justify-between">
              Explore spec sheet <ArrowDownRight size={17} strokeWidth={1.5} />
            </a>
          </div>
          <div className="mt-10 border-t border-stone pt-6 font-mono text-[12px] uppercase leading-6 tracking-[0.08em] text-graphite">
            <p>Limited to 2500 decks</p>
            <p>Free express shipping over {formatPrice(FREE_SHIPPING_THRESHOLD, currency)} — worldwide</p>
          </div>
        </motion.div>
      </div>
      <div
        className="relative min-h-[480px] cursor-grab touch-pan-y select-none overflow-hidden bg-carbon active:cursor-grabbing md:min-h-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={onPointerLeave}
        data-testid="hero-deck-stage"
      >
        <MacroFieldCanvas variant="hero" />
        <div data-deck-anchor="hero" className="pointer-events-none absolute inset-8 md:inset-14" />
      </div>
    </section>
  );
}
