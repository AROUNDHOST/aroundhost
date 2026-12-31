"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { EDITION_SPECS, SHIPPING_COST, SHIPPING_THRESHOLD, products, type Product } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";
import ProductActions from "@/components/shop/ProductActions";
import ProductCard from "@/components/shop/ProductCard";

export default function ProductDetail({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const currency = useCartStore((state) => state.currency);

  const views = product.gallery;
  const current = views[Math.min(active, views.length - 1)];
  const videoSrc = product.videoSrc ?? "/videos/edition-01-fan.mp4";
  const videoPoster = product.videoPoster ?? "/images/products/edition-01-motion-poster.jpg";
  const related = products.filter((item) => item.id !== product.id);

  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <nav aria-label="Breadcrumb" className="pt-6 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-10 py-8 md:grid-cols-2 md:gap-14 md:py-12">
          {/* Gallery */}
          <div>
            <div className="overflow-hidden rounded-[20px] border border-stone bg-concrete">
              {current.type === "video" ? (
                <video
                  controls
                  playsInline
                  muted
                  loop
                  preload="metadata"
                  poster={assetUrl(current.poster ?? videoPoster)}
                  src={assetUrl(current.src)}
                  className="aspect-square w-full bg-concrete object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={assetUrl(current.src)}
                  alt={current.alt}
                  className="aspect-square w-full object-cover"
                />
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5" role="group" aria-label="Product gallery views">
              {views.map((view, index) => (
                <button
                  key={view.label}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={active === index}
                  className={`overflow-hidden rounded-xl border bg-paper transition-colors ${
                    active === index ? "border-ink ring-1 ring-ink" : "border-stone hover:border-graphite"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assetUrl(view.type === "video" ? (view.poster ?? videoPoster) : view.src)}
                    alt=""
                    className="aspect-square w-full object-cover"
                  />
                  <span className="block border-t border-stone py-1.5 font-mono text-[12px] uppercase tracking-[0.04em] text-ink">
                    {view.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <p className="mono-label text-graphite">AROUND // {product.edition}</p>
            <h1 className="mt-4 font-display text-[40px] font-extrabold uppercase leading-[0.95] tracking-[-0.045em] text-ink md:text-[58px]">
              {product.name}
            </h1>
            <p className="mt-6 font-serif text-[17px] leading-[1.55] text-ink">{product.description}</p>

            <div className="mt-8 border-y border-stone py-6">
              <ProductActions product={product} />
              {product.includes && (
                <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">{product.includes}</p>
              )}
            </div>

            <ul className="mt-6 grid gap-2 font-mono text-[12px] uppercase tracking-[0.05em] text-graphite">
              <li>— Numbered custom seal // 0001–2500</li>
              <li>
                — Free shipping over {formatPrice(SHIPPING_THRESHOLD[currency], currency)} ({currency})
              </li>
              <li>— 14-day returns on intact sealed decks</li>
            </ul>
          </div>
        </div>

        {/* Motion video */}
        <div className="grid gap-8 border-t border-stone py-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div className="overflow-hidden rounded-[20px] border border-stone bg-concrete">
            <video
              controls
              playsInline
              loop
              muted
              preload="metadata"
              poster={assetUrl(videoPoster)}
              src={assetUrl(videoSrc)}
              aria-label="AROUND Edition 01 motion study — deck draw and 128 degree fan"
              className="aspect-video w-full bg-concrete object-cover"
            />
          </div>
          <div>
            <p className="mono-label text-graphite">Motion study // 00:06 loop</p>
            <h2 className="mt-3 font-display text-[32px] font-extrabold uppercase leading-[1] tracking-[-0.04em] text-ink md:text-[42px]">
              See how it moves.
            </h2>
            <p className="mt-4 font-serif text-[16px] leading-[1.55] text-ink">
              Fifty-two cards drawn from a sealed tuck and opened into one continuous 128° arc. Engineered for packet cuts, fans and isolations from the very first deal.
            </p>
            <Link
              href="/moves"
              className="editorial-link mt-6 inline-flex items-center gap-2 font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-ink"
            >
              Explore the moves library <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Specs, contents, shipping, returns */}
        <div className="grid gap-12 border-t border-stone py-14 md:grid-cols-2">
          <div>
            <h2 className="font-display text-[28px] font-extrabold uppercase tracking-[-0.03em] text-ink">Specifications</h2>
            <dl className="mt-6">
              {EDITION_SPECS.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[110px_1fr] gap-4 border-t border-stone py-4 sm:grid-cols-[140px_1fr]">
                  <dt className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">{key}</dt>
                  <dd className="font-serif text-[16px] leading-[1.45] text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-10">
            <div>
              <h2 className="font-display text-[28px] font-extrabold uppercase tracking-[-0.03em] text-ink">Contents</h2>
              <p className="mt-3 font-serif text-[16px] leading-[1.55] text-ink">{product.contents}</p>
            </div>
            <div>
              <h2 className="font-display text-[28px] font-extrabold uppercase tracking-[-0.03em] text-ink">Shipping</h2>
              <p className="mt-3 font-serif text-[16px] leading-[1.55] text-ink">
                Dispatched from Milano within two working days. Standard shipping is{" "}
                {formatPrice(SHIPPING_COST[currency].standard, currency)} and express shipping is{" "}
                {formatPrice(SHIPPING_COST[currency].express, currency)}; shipping is complimentary on orders over{" "}
                {formatPrice(SHIPPING_THRESHOLD[currency], currency)}. Duties, where applicable, are calculated at destination.
              </p>
            </div>
            <div>
              <h2 className="font-display text-[28px] font-extrabold uppercase tracking-[-0.03em] text-ink">Returns</h2>
              <p className="mt-3 font-serif text-[16px] leading-[1.55] text-ink">
                Unused decks in their original tuck with an intact custom seal can be returned within 14 days of delivery. Read the full{" "}
                <Link href="/legal#resi" className="editorial-link text-ink">returns and withdrawal policy</Link>.
              </p>
            </div>
          </div>
        </div>

        {/* Related */}
        <div className="border-t border-stone py-12">
          <h2 className="section-title text-[28px] md:text-[40px]">Also available</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
