"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { productPrice, productSaveLabel, type Product } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";

export default function ProductCard({ product }: { product: Product }) {
  const currency = useCartStore((state) => state.currency);
  const addItem = useCartStore((state) => state.addItem);
  const saveLabel = productSaveLabel(product, currency);
  const price = formatPrice(productPrice(product, currency), currency);
  const available = product.stock > 0;

  return (
    <article className="card-surface group flex flex-col overflow-hidden">
      <Link
        href={`/product/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="relative block aspect-square w-full overflow-hidden border-b border-stone bg-concrete [perspective:1000px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(product.primaryImage)}
          alt={product.gallery[0]?.alt ?? product.name}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-rotate-2 group-hover:scale-[1.04] group-hover:opacity-0"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(product.hoverImage)}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:rotate-1 group-hover:scale-[1.03] group-hover:opacity-100"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-6 p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <Link href={`/product/${product.slug}`} className="hover:underline">
              <h3 className="font-display text-[20px] font-extrabold uppercase leading-[1.08] tracking-[-0.03em] text-ink">
                {product.name}
              </h3>
            </Link>
            {saveLabel && (
              <span className="shrink-0 rounded-full border border-ink bg-paper px-2.5 py-1 font-mono text-[12px] font-medium uppercase tracking-[0.04em] text-ink">
                {saveLabel}
              </span>
            )}
          </div>
          <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
            {product.includes ?? `${product.edition} // ${product.decks} ${product.decks === 1 ? "deck" : "decks"}`}
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between border-t border-stone pt-4">
            <p className="font-mono text-[22px] font-medium text-ink">{price}</p>
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
              {product.decks === 1 ? "Single deck" : `${product.decks} decks`}
            </p>
          </div>
          <button
            type="button"
            disabled={!available}
            onClick={() => addItem(product, 1, true)}
            aria-label={`Add ${product.name} to cart`}
            className="btn-primary mt-4 h-12 w-full justify-between px-5 disabled:opacity-45"
          >
            <span>{available ? "Add to cart" : "Sold out"}</span>
            {available && <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </article>
  );
}
