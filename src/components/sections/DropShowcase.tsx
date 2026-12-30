"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function DropShowcase() {
  const { addItem, currency } = useCartStore();
  return (
    <section className="border-b border-stone bg-concrete p-6 md:p-10">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex items-end justify-between pb-8">
          <div>
            <p className="technical-label text-graphite">AROUND // EDITION 01</p>
            <h2 className="section-title mt-3">Available now</h2>
          </div>
          <p className="hidden font-ui text-[11px] font-medium uppercase tracking-[-.02em] text-graphite md:block">01—03</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {products.slice(0, 3).map((product, index) => (
            <article key={product.id} className="card-surface overflow-hidden">
              <div className="card-art relative aspect-[4/5] overflow-hidden rounded-t-[23px]">
                <div className="card-object">
                  <div className="card-face card-front" />
                  <div className="card-face card-back" />
                </div>
                <p className="absolute left-4 top-4 technical-label text-graphite">{product.stock ? `IN STOCK // ${product.stock}` : "SOLD OUT"}</p>
                <p className="absolute right-4 top-4 technical-label text-graphite">0{index + 1}</p>
              </div>
              <div className="flex min-h-32 items-start justify-between gap-4 p-6">
                <Link href={`/product/${product.slug}`} className="group">
                  <h3 className="font-display text-lg font-extrabold uppercase group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
                  <p className="mt-2 font-mono text-[10px] text-graphite">{product.edition}</p>
                </Link>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm">{formatPrice(product.price, currency)}</p>
                  <button type="button" disabled={product.stock === null || product.stock === 0} onClick={() => addItem(product)} className="btn-outline mt-4 h-10 w-10 justify-center border-stone text-ink disabled:cursor-not-allowed disabled:opacity-30" aria-label={product.stock === null || product.stock === 0 ? `${product.name} is sold out` : `Add ${product.name} to cart`}>
                    <Plus size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
