import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { products } from "@/data/products";
import ProductCard from "@/components/shop/ProductCard";

export default function DropShowcase() {
  return (
    <section id="shop" className="relative z-20 scroll-mt-[72px] bg-paper py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mono-label text-graphite">Edition 01 // Drop 01 — Milano</p>
            <h2 className="section-title mt-4 text-ink">AVAILABLE NOW</h2>
            <p className="mt-4 max-w-xl font-serif text-[17px] leading-[1.55] text-ink">
              Single decks, half bricks and full collector bricks. Limited to 2500 numbered decks worldwide.
            </p>
          </div>

          <Link href="/shop" className="btn-outline h-12 self-start px-5 md:self-auto">
            <span>View full shop</span>
            <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
