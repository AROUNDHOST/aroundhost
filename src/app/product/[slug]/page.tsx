import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { products } from "@/data/products";
import ProductActions from "@/components/shop/ProductActions";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  return product
    ? { title: `${product.name} — AROUND`, description: product.edition }
    : { title: "Object not found — AROUND" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  return (
    <section className="grid bg-paper pt-[120px] md:min-h-[calc(100vh-120px)] md:grid-cols-2">
      <div className="card-art aspect-square border-b border-stone md:border-b-0 md:border-r"><div className="card-object"><div className="card-face card-front" /><div className="card-face card-back" /></div></div>
      <div className="flex flex-col p-8 md:p-12 lg:p-16">
        <div>
          <h1 className="display-serif text-ink">{product.name}</h1>
          <p className="mt-6 max-w-md text-[16px] leading-[1.5] text-graphite">{product.edition} — engineered for clean fans, packet cuts and controlled aerials.</p>
        </div>
        <div className="mt-auto pt-16">
          <ProductActions product={product} />
          <Link href="/shop" className="btn-text mt-6">
            Return to shop <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
