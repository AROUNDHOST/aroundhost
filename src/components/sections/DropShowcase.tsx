"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";

export default function DropShowcase() {
  const addItem = useCartStore((state) => state.addItem);
  return (
    <section className="border-b border-ink/10">
      <div className="flex items-end justify-between px-6 py-10 md:px-10">
        <div>
          <p className="technical-label">CURRENT TRANSMISSION</p>
          <h2 className="section-title mt-3">Edition 01</h2>
        </div>
        <p className="hidden font-mono text-xs text-graphite md:block">01—03 / AVAILABLE OBJECTS</p>
      </div>
      <div className="grid border-t border-ink/10 md:grid-cols-3">
        {products.slice(0, 3).map((product, index) => (
          <article key={product.id} className="group relative border-b border-ink/10 md:border-b-0 md:border-r md:last:border-r-0">
            <div className="card-art relative aspect-[4/5] overflow-hidden">
              <div className="card-object">
                <div className="card-face card-front" />
                <div className="card-face card-back" />
              </div>
              <p className="absolute left-4 top-4 technical-label">{product.stock ? `IN STOCK // ${product.stock} LEFT` : "SOLD OUT"}</p>
              <p className="absolute right-4 top-4 technical-label">0{index + 1}</p>
            </div>
            <div className="flex min-h-32 items-start justify-between border-t border-ink/10 p-5">
              <Link href={`/product/${product.slug}`} className="group">
                <h3 className="font-display text-lg font-bold group-hover:text-signal">{product.name}</h3>
                <p className="mt-2 font-mono text-[10px] text-graphite">{product.edition}</p>
              </Link>
              <div className="text-right">
                <p className="font-mono text-sm">€{product.price}</p>
                <button type="button" onClick={() => addItem(product)} className="mt-4 flex h-10 w-10 items-center justify-center border border-ink/20 transition-colors hover:bg-carbon hover:text-white" aria-label={`Add ${product.name} to cart`}>
                  <Plus size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
