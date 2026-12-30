"use client";

import Link from "next/link";
import { useState } from "react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { Plus } from "lucide-react";
import { formatPrice } from "@/lib/utils";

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
          <div><p className="technical-label text-graphite">AROUND // EDITION 01</p><h1 className="page-title mt-4">Shop</h1></div>
          <div className="flex flex-wrap gap-6 md:gap-8">
            {filters.map((item) => <button type="button" key={item.label} aria-pressed={filter === item.label} onClick={() => setFilter(item.label)} className={`border-b pb-2 font-ui text-[11px] font-medium uppercase tracking-[-.02em] transition-colors ${filter === item.label ? "border-ink text-ink" : "border-transparent text-graphite hover:text-ink"}`}>{item.label}</button>)}
          </div>
        </div>
        <div className="grid gap-6 py-10 md:grid-cols-3">
          {visible.map((product) => (
            <article key={product.id} className="card-surface overflow-hidden">
              <div className="card-art relative aspect-[4/5] rounded-t-[23px]"><div className="card-object"><div className="card-face card-front" /><div className="card-face card-back" /></div></div>
              <div className="flex justify-between gap-4 p-6">
                <Link href={`/product/${product.slug}`} className="group">
                  <h2 className="font-display text-lg font-extrabold uppercase group-hover:underline group-hover:underline-offset-4">{product.name}</h2>
                  <p className="mt-2 font-mono text-[10px] text-graphite">{product.edition}</p>
                </Link>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm">{formatPrice(product.price, currency)}</p>
                  <button type="button" disabled={product.stock === null || product.stock === 0} onClick={() => addItem(product)} className="btn-outline mt-4 h-10 w-10 justify-center border-stone text-ink disabled:cursor-not-allowed disabled:opacity-30" aria-label={product.stock === null || product.stock === 0 ? `${product.name} is sold out` : `Add ${product.name}`}><Plus size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
