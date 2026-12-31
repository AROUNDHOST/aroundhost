"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";
import ProductVisual from "@/components/shop/ProductVisual";

const filters = [
  { label: "All", category: null },
  { label: "Decks", category: "Deck" },
  { label: "Bricks", category: "Brick" },
  { label: "Uncut Sheets", category: "Sheet" },
] as const;

export default function ShopPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]["label"]>("All");
  const { addItem, currency } = useCartStore();
  const selectedFilter = filters.find((item) => item.label === filter);
  const visible = products.filter((product) => selectedFilter?.category === null || product.category === selectedFilter?.category);

  return (
    <section className="pt-[72px]">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="flex min-h-56 flex-col justify-between gap-8 border-b border-stone pb-8 md:flex-row md:items-end">
          <h1 className="page-title">Shop</h1>
          <div className="flex flex-wrap gap-6 md:gap-8" role="group" aria-label="Filter products">
            {filters.map((item) => (
              <button
                type="button"
                key={item.label}
                aria-pressed={filter === item.label}
                onClick={() => setFilter(item.label)}
                className={`border-b pb-2 font-ui text-[12px] font-medium uppercase tracking-[0.06em] transition-colors ${
                  filter === item.label ? "border-ink text-ink" : "border-transparent text-graphite hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-6 py-10 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => {
            const soldOut = product.stock === null || product.stock === 0;
            return (
              <article key={product.id} className="card-surface flex flex-col overflow-hidden">
                <Link href={`/product/${product.slug}`} aria-label={product.name}>
                  <ProductVisual variant={product.visual} className="aspect-[4/5] w-full rounded-t-[23px]" />
                </Link>
                <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/product/${product.slug}`} className="group">
                        <h2 className="font-display text-xl font-extrabold uppercase leading-[1.05] group-hover:underline group-hover:underline-offset-4">
                          {product.name}
                        </h2>
                      </Link>
                      {product.save && (
                        <span className="shrink-0 border border-ink px-2 py-1 font-mono text-[12px] uppercase tracking-[0.04em]">
                          {product.save}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.04em] text-graphite">
                      {product.includes ?? product.edition}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-stone pt-4">
                    <p className="font-mono text-[16px] font-medium">{formatPrice(product.price, currency)}</p>
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => addItem(product)}
                      className="btn-primary h-11 gap-4 px-4 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {soldOut ? "Sold out" : "Add to cart"} {!soldOut && <ArrowRight size={15} strokeWidth={1.5} />}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
