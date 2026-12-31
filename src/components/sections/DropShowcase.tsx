"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function DropShowcase() {
  const { addItem, currency } = useCartStore();
  return (
    <section className="border-t border-stone bg-paper px-6 py-16 md:px-10 md:py-20">
      <div className="mx-auto max-w-[1200px]">
        <div className="pb-12">
          <h2 className="section-title text-ink">Available now</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {products.slice(0, 3).map((product) => (
            <article key={product.id} className="card-surface flex flex-col overflow-hidden">
              <div className="card-art relative aspect-[4/5] overflow-hidden rounded-t-[11px]">
                <div className="card-object">
                  <div className="card-face card-front" />
                  <div className="card-face card-back" />
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div>
                  <Link href={`/product/${product.slug}`} className="editorial-link heading-sm block">
                    {product.name}
                  </Link>
                  <p className="mt-2 text-[16px] leading-[1.5] text-graphite">{product.edition}</p>
                </div>
                <div className="flex items-center justify-between gap-4 pt-2">
                  <p className="ui-text font-medium text-ink">{formatPrice(product.price, currency)}</p>
                  <button type="button" disabled={product.stock === null || product.stock === 0} onClick={() => addItem(product)} className="btn-outline h-10 w-10 justify-center disabled:cursor-not-allowed disabled:opacity-40" aria-label={product.stock === null || product.stock === 0 ? `${product.name} is sold out` : `Add ${product.name} to cart`}>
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
