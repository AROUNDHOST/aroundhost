"use client";

import { useRef } from "react";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { products } from "@/data/products";
import { motion } from "motion/react";
import { formatPrice } from "@/lib/utils";
import { deckJourney } from "@/lib/deckJourneyState";

export default function HeroSection() {
  const { addItem, currency } = useCartStore();
  const dragRef = useRef({ active: false, x: 0, y: 0 });

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    deckJourney.dragRotY = Math.min(1.4, Math.max(-1.4, deckJourney.dragRotY + dx * 0.006));
    deckJourney.dragRotX = Math.min(1.0, Math.max(-1.0, deckJourney.dragRotX + dy * 0.006));
    deckJourney.invalidate?.();
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      className="relative min-h-screen cursor-grab touch-pan-y select-none overflow-hidden bg-carbon active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      data-testid="hero-deck-stage"
    >
      <div data-deck-anchor="hero" className="pointer-events-none absolute inset-8 md:inset-16" />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={(e) => e.stopPropagation()}
        className="frosted-card-dark on-dark absolute bottom-6 left-4 right-4 z-40 max-w-[560px] p-8 text-paper md:bottom-12 md:left-10 md:p-10"
      >
        <h1 className="hero-title text-paper">Engineered for motion.</h1>
        <p className="mt-6 max-w-md text-[16px] leading-[1.5] text-paper">
          AROUND Edition 01 — crushed premium stock. Designed for packet cuts, fans &amp; isolations.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => addItem(products[0])} className="btn-primary magnetic-button">
            Acquire Edition 01 — {formatPrice(products[0].price, currency)}
            <span className="cta-circle"><ArrowRight size={15} strokeWidth={1.5} /></span>
          </button>
          <a href="#spec-sheet" className="btn-text gap-2">
            Explore spec sheet <ArrowDownRight size={16} strokeWidth={1.5} />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
