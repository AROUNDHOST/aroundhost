"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/data/products";
import ProductVisual, { type ProductVisualVariant } from "@/components/shop/ProductVisual";
import ProductActions from "@/components/shop/ProductActions";
import ProductMotionStudy from "@/components/shop/ProductMotionStudy";
import { formatPrice } from "@/lib/utils";
import { FREE_SHIPPING_THRESHOLD, useCartStore } from "@/store/useCartStore";

const GALLERY: Record<string, { variant: ProductVisualVariant; label: string }[]> = {
  "edition-01": [
    { variant: "single", label: "Tuck front" },
    { variant: "back", label: "Tuck back" },
    { variant: "fan", label: "128° fan" },
  ],
  "half-brick": [
    { variant: "half", label: "Six decks" },
    { variant: "single", label: "Single deck" },
    { variant: "back", label: "Tuck back" },
  ],
  "full-brick": [
    { variant: "full", label: "Twelve decks" },
    { variant: "half", label: "Half brick" },
    { variant: "single", label: "Single deck" },
  ],
  "uncut-sheet": [
    { variant: "back", label: "Sheet study" },
    { variant: "single", label: "Tuck front" },
    { variant: "fan", label: "128° fan" },
  ],
};

const SPECS = [
  ["Stock", "Crushed bee stock, triple-layered, 0.28 mm"],
  ["Finish", "Linen air-cushion embossing"],
  ["Ink", "Vegetable-based, high contrast / low migration"],
  ["Cut", "Diamond-blade, traditional"],
  ["Deck", "52 cards + 2 jokers"],
  ["Run", "2,500 numbered decks — Edition 01"],
];

export default function ProductDetail({ product }: { product: Product }) {
  const views = GALLERY[product.slug] ?? [
    { variant: product.visual, label: "Product" },
    { variant: "single" as ProductVisualVariant, label: "Single deck" },
    { variant: "back" as ProductVisualVariant, label: "Tuck back" },
  ];
  const [active, setActive] = useState(0);
  const { currency } = useCartStore();

  return (
    <section className="pt-[72px]">
      <div className="mx-auto max-w-[1280px] border-b border-stone px-6 md:px-10">
        <div className="grid gap-10 py-10 md:grid-cols-2 md:gap-14 md:py-16">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[24px] border border-stone">
              <ProductVisual variant={views[active].variant} className="aspect-[4/5] w-full" />
            </div>
            <div className="grid grid-cols-3 gap-3" role="group" aria-label="Product gallery">
              {views.map((view, index) => (
                <button
                  key={view.label}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={active === index}
                  className={`overflow-hidden rounded-[12px] border transition-colors ${
                    active === index ? "border-ink" : "border-stone hover:border-graphite"
                  }`}
                >
                  <ProductVisual variant={view.variant} className="aspect-[4/3] w-full" />
                  <span className="block border-t border-stone bg-paper py-2 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
                    {view.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">
              AROUND // {product.edition}
            </p>
            <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-[-0.05em] md:text-6xl">
              {product.name}
            </h1>
            <p className="mt-6 max-w-md font-editorial text-[20px] leading-[1.4] text-graphite">
              Engineered for clean fans, packet cuts &amp; isolations. Crushed premium stock cut to hold an even 128° arc.
            </p>
            <div className="mt-8 border-y border-stone py-6">
              <ProductActions product={product} />
            </div>
            {product.save && (
              <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.06em] text-ink">{product.save}</p>
            )}
            {product.includes && (
              <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">{product.includes}</p>
            )}
            <div className="mt-10">
              <ProductMotionStudy />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-6 py-14 md:px-10 md:py-20">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em]">Specifications</h2>
            <dl className="mt-6">
              {SPECS.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[140px_1fr] gap-4 border-t border-stone py-4">
                  <dt className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">{key}</dt>
                  <dd className="font-editorial text-[16px] leading-[1.4] text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-10">
            <div>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em]">Contents</h2>
              <p className="mt-4 font-editorial text-[18px] leading-[1.45] text-graphite">
                {product.decks === 1
                  ? "One tuck box containing 54 cards — 52 faces, 2 jokers — with a numbered custom seal."
                  : product.decks === 6
                    ? "Six individually sealed decks of AROUND Edition 01, plus the custom sticker pack."
                    : product.decks === 12
                      ? "Twelve individually sealed decks of AROUND Edition 01, packaged in the collector brick box."
                      : "One archival uncut press sheet from the Edition 01 print run, signed and numbered."}
              </p>
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em]">Shipping</h2>
              <p className="mt-4 font-editorial text-[18px] leading-[1.45] text-graphite">
                Dispatched from Milan within two working days. Free express shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD, currency)} — worldwide. Duties are calculated at destination.
              </p>
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em]">Returns</h2>
              <p className="mt-4 font-editorial text-[18px] leading-[1.45] text-graphite">
                Return unused decks with an intact tuck seal within 14 days of delivery. Full terms and withdrawal instructions are in the{" "}
                <Link href="/legal#returns" className="editorial-link text-ink">returns and withdrawal policy</Link>.
              </p>
            </div>
            <Link href="/shop" className="editorial-link inline-flex items-center gap-2 pt-2 font-ui text-[12px] font-medium uppercase tracking-[0.06em]">
              Back to shop <ArrowRight size={15} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
