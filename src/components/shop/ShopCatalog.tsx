"use client";

import { useState } from "react";
import { products } from "@/data/products";
import ProductCard from "@/components/shop/ProductCard";

const FILTERS = [
  { label: "All", category: null },
  { label: "Decks", category: "Deck" },
  { label: "Bricks", category: "Brick" },
] as const;

export default function ShopCatalog() {
  const [filter, setFilter] = useState<string>("All");
  const activeFilter = FILTERS.find((item) => item.label === filter) ?? FILTERS[0];
  const visible = products.filter(
    (product) => activeFilter.category === null || product.category === activeFilter.category,
  );

  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <header className="flex min-h-56 flex-col justify-between gap-8 border-b border-stone py-12 md:flex-row md:items-end">
          <div>
            <p className="mono-label text-graphite">AROUND // Official store</p>
            <h1 className="page-title mt-4">Shop</h1>
          </div>
          <div className="flex flex-wrap gap-3" role="group" aria-label="Filter products by type">
            {FILTERS.map((item) => {
              const active = filter === item.label;
              return (
                <button
                  type="button"
                  key={item.label}
                  aria-pressed={active}
                  onClick={() => setFilter(item.label)}
                  className={`h-10 rounded-full border px-5 font-ui text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                    active
                      ? "border-carbon bg-carbon text-paper"
                      : "border-graphite bg-paper text-ink hover:bg-concrete"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        <p className="mt-6 font-serif text-[16px] leading-[1.55] text-graphite">
          Edition 01 — Kinetic Geometry. Crushed premium stock, linen air-cushion finish, diamond-blade cut. Limited to 2,500 numbered decks.
        </p>

        <div className="grid gap-6 py-10 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
