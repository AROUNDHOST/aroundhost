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

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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

  return (
    <section className="relative grid min-h-[calc(100vh-72px)] grid-cols-1 border-b border-ink/10 pt-[72px] md:grid-cols-[1.08fr_0.92fr]">
      <div className="relative z-40 flex min-h-[620px] flex-col justify-between border-r border-ink/10 bg-paper p-6 md:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <p className="technical-label"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-signal" /> NEW DROP // 01</p>
          <p className="technical-label hidden md:block">2500 DECKS ONLY</p>
        </div>
        <motion.div initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
          <h1 className="hero-title">ENGINEERED<br />FOR MOTION.</h1>
          <p className="mt-7 max-w-xl text-sm leading-6 text-graphite md:text-base">
            AROUND EDITION 01 — CRUSHED PREMIUM STOCK. DESIGNED FOR PACKET CUTS, FANS &amp; ISOLATIONS.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => addItem(products[0])} className="magnetic-button flex h-14 items-center gap-8 bg-signal px-5 text-xs font-bold uppercase text-white">
              Acquire Edition 01 — {formatPrice(products[0].price, currency)} <ArrowRight size={17} strokeWidth={1.5} />
            </button>
            <a href="#spec-sheet" className="flex h-14 items-center gap-8 border border-ink/20 px-5 text-xs font-bold uppercase">
              Explore spec sheet <ArrowDownRight size={17} strokeWidth={1.5} />
            </a>
          </div>
        </motion.div>
      </div>
      <div
        className="relative min-h-[480px] cursor-grab touch-pan-y select-none overflow-hidden bg-concrete active:cursor-grabbing md:min-h-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        data-testid="hero-deck-stage"
      >
        <div className="pointer-events-none absolute inset-0 z-10" style={{ backgroundImage: "linear-gradient(rgba(17,17,17,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,.06) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
        <div data-deck-anchor="hero" className="pointer-events-none absolute inset-8 md:inset-14" />
        <p className="technical-label pointer-events-none absolute bottom-5 left-5 z-40">DRAG / ROTATE</p>
        <p className="technical-label pointer-events-none absolute bottom-5 right-5 z-40">MODEL // ARO-001</p>
      </div>
    </section>
  );
}
