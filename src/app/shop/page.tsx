"use client";

import Link from "next/link";
import { useState } from "react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { Plus } from "lucide-react";

const filters = ["All", "Decks", "Bricks", "Uncut Sheets", "Apparel"];

export default function ShopPage() {
  const [filter, setFilter] = useState("All");
  const addItem = useCartStore((state) => state.addItem);
  const visible = filter === "All" ? products : products.filter((product) =>
    filter === "Decks" ? product.category === "Deck" :
    filter === "Bricks" ? product.category === "Brick" :
    filter === "Uncut Sheets" ? product.category === "Sheet" : product.category === "Apparel",
  );

  return (
    <section className="pt-[72px]">
      <div className="flex min-h-56 flex-col justify-between border-b border-ink/10 p-6 md:flex-row md:items-end md:p-10">
        <div><p className="technical-label">OBJECTS // 01—04</p><h1 className="page-title mt-4">Shop</h1></div>
        <div className="mt-8 flex flex-wrap gap-2 md:mt-0">
          {filters.map((item) => <button type="button" key={item} onClick={() => setFilter(item)} className={`border px-4 py-2 font-mono text-[9px] uppercase ${filter === item ? "border-carbon bg-carbon text-white" : "border-ink/15"}`}>{item}</button>)}
        </div>
      </div>
      <div className="grid md:grid-cols-3">
        {visible.map((product) => (
          <article key={product.id} className="border-b border-r border-ink/10 p-5 md:nth-[3n]:border-r-0">
            <div className="card-art relative aspect-[4/5]"><div className="card-object"><div className="card-face card-front" /><div className="card-face card-back" /></div></div>
            <div className="mt-5 flex justify-between">
              <Link href={`/product/${product.slug}`} className="group">
                <h2 className="font-display text-lg font-bold group-hover:text-signal">{product.name}</h2>
                <p className="mt-2 font-mono text-[9px] text-graphite">{product.edition}</p>
              </Link>
              <div className="text-right"><p className="font-mono text-sm">€{product.price}</p><button type="button" onClick={() => addItem(product)} className="mt-4 flex h-10 w-10 items-center justify-center border border-ink/20" aria-label={`Add ${product.name}`}><Plus size={16} /></button></div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
