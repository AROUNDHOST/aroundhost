"use client";

import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { products } from "@/data/products";
import { motion } from "framer-motion";
import { formatPrice } from "@/lib/utils";

const DeckCanvas = dynamic(() => import("@/components/three/DeckCanvas"), { ssr: false });

export default function HeroSection() {
  const { addItem, currency } = useCartStore();
  return (
    <section className="relative grid min-h-[calc(100vh-72px)] grid-cols-1 border-b border-ink/10 pt-[72px] md:grid-cols-[1.08fr_0.92fr]">
      <div className="relative z-10 flex min-h-[620px] flex-col justify-between border-r border-ink/10 p-6 md:p-10 lg:p-14">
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
            <a href="#craft" className="flex h-14 items-center gap-8 border border-ink/20 px-5 text-xs font-bold uppercase">
              Explore spec sheet <ArrowDownRight size={17} strokeWidth={1.5} />
            </a>
          </div>
        </motion.div>
      </div>
      <div className="relative min-h-[520px] overflow-hidden bg-concrete md:min-h-0">
        <div className="absolute inset-0 z-10 pointer-events-none" style={{ backgroundImage: "linear-gradient(rgba(17,17,17,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,.06) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
        <DeckCanvas />
        <p className="technical-label absolute bottom-5 left-5 z-20">DRAG / ROTATE</p>
        <p className="technical-label absolute bottom-5 right-5 z-20">MODEL // ARO-001</p>
      </div>
    </section>
  );
}
