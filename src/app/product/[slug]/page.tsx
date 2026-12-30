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
    ? { title: `${product.name} // AROUND OBJECTS`, description: product.edition }
    : { title: "Object not found // AROUND OBJECTS" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  return (
    <section className="grid pt-[72px] md:min-h-[calc(100vh-72px)] md:grid-cols-2">
      <div className="card-art aspect-square border-b border-r border-ink/10"><div className="card-object"><div className="card-face card-front" /><div className="card-face card-back" /></div></div>
      <div className="flex flex-col p-6 md:p-10">
        <p className="technical-label">{product.category} // AROUND OBJECT</p>
        <h1 className="mt-16 font-display text-5xl font-bold uppercase leading-[0.9]">{product.name}</h1>
        <p className="mt-5 max-w-md text-sm leading-6 text-graphite">{product.edition}. Engineered for clean fans, packet cuts and controlled aerials.</p>
        <div className="mt-auto pt-16">
          <p className="font-mono text-2xl">€{product.price}</p>
          <ProductActions product={product} />
          <Link href="/shop" className="mt-5 inline-flex border-b border-ink pb-2 text-xs font-bold uppercase">Return to shop</Link>
        </div>
      </div>
    </section>
  );
}
