"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { products } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";
import ProductVisual from "@/components/shop/ProductVisual";

export default function DropShowcase() {
  const { addItem, currency } = useCartStore();
  const featured = products.filter((product) => product.stock !== null && product.stock > 0).slice(0, 3);

  return (
    <section className="border-b border-stone bg-concrete p-6 md:p-10">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <h2 className="section-title">Available now</h2>
          <Link href="/shop" className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em]">
            View all
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((product) => {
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
                        <h3 className="font-display text-xl font-extrabold uppercase leading-[1.05] group-hover:underline group-hover:underline-offset-4">
                          {product.name}
                        </h3>
                      </Link>
                      {product.save && (
                        <span className="shrink-0 border border-ink px-2 py-1 font-mono text-[12px] uppercase tracking-[0.04em]">
                          {product.save}
                        </span>
                      )}
                    </div>
                    {product.includes && (
                      <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.04em] text-graphite">
                        {product.includes}
                      </p>
                    )}
                    {!product.includes && (
                      <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.04em] text-graphite">
                        {product.edition}
                      </p>
                    )}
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
