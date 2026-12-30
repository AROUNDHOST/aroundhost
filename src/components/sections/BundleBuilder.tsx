"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { products } from "@/data/products";
import { formatPrice } from "@/lib/utils";

const bundles = [
  { name: "SINGLE DECK", label: "01 // STANDARD", product: products[0] },
  { name: "HALF-BRICK", label: "02 // 6 DECKS", product: products[1] },
  { name: "FULL BRICK", label: "03 // 12 DECKS", product: products[2] },
];

export default function BundleBuilder() {
  const [selected, setSelected] = useState(0);
  const { addItem, currency } = useCartStore();
  return (
    <section className="grid border-b border-ink/10 lg:grid-cols-[0.7fr_1.3fr]">
      <div className="flex flex-col justify-between border-r border-ink/10 p-6 md:p-10">
        <p className="technical-label">QUANTITY CONFIGURATOR</p>
        <h2 className="section-title mt-16 max-w-sm">Build your brick.</h2>
        <p className="mt-6 max-w-sm text-sm leading-6 text-graphite">Save up to 20% with bundle pricing. Half-brick and full brick unlock free express shipping.</p>
      </div>
      <div>
        {bundles.map((bundle, index) => (
          <button type="button" key={bundle.name} onClick={() => setSelected(index)} className={`grid w-full grid-cols-[64px_1fr_auto] items-center border-b border-ink/10 p-5 text-left transition-colors last:border-b-0 md:p-7 ${selected === index ? "bg-carbon text-paper" : "hover:bg-concrete"}`}>
            <span className="font-mono text-[10px] text-signal">{bundle.label.split(" // ")[0]}</span>
            <span><strong className="block font-display text-2xl">{bundle.name}</strong><small className="mt-2 block font-mono text-[9px] uppercase opacity-50">{bundle.label}</small></span>
            <strong className="font-mono text-xl">{formatPrice(bundle.product.price, currency)}</strong>
          </button>
        ))}
        <button type="button" onClick={() => addItem(bundles[selected].product)} className="flex h-16 w-full items-center justify-between bg-signal px-6 text-xs font-bold uppercase text-white">
          Add bundle to cart <ArrowRight size={18} strokeWidth={1.5} />
        </button>
      </div>
    </section>
  );
}
