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
    ? { title: `${product.name} // AROUND`, description: product.edition }
    : { title: "Object not found // AROUND" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  return (
    <section className="grid pt-[72px] md:min-h-[calc(100vh-72px)] md:grid-cols-2">
      <div className="card-art aspect-square border-b border-stone md:border-r"><div className="card-object"><div className="card-face card-front" /><div className="card-face card-back" /></div></div>
      <div className="flex flex-col p-8 md:p-12 lg:p-16">
        <p className="technical-label text-graphite">AROUND // {product.category}</p>
        <h1 className="mt-16 font-display text-5xl font-extrabold uppercase leading-[0.92] md:text-6xl">{product.name}</h1>
        <p className="mt-6 max-w-md text-[20px] leading-[1.4] text-graphite">{product.edition} — engineered for clean fans, packet cuts and controlled aerials.</p>
        <div className="mt-auto pt-16">
          <ProductActions product={product} />
          <Link href="/shop" className="editorial-link mt-8 inline-block font-ui text-[12px] font-medium uppercase tracking-[-.02em]">Return to shop</Link>
        </div>
      </div>
    </section>
  );
}
