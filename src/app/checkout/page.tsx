import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout // AROUND OBJECTS",
  description: "AROUND Objects simulated checkout confirmation.",
};

export default function CheckoutPage() {
  return (
    <section className="grid min-h-[calc(100vh-72px)] pt-[72px] md:grid-cols-2">
      <div className="flex min-h-[420px] flex-col justify-between border-b border-ink/10 bg-carbon p-6 text-paper md:border-b-0 md:border-r md:p-12">
        <p className="technical-label text-white/50">ORDER // CONFIRMED</p>
        <h1 className="font-display text-6xl font-bold uppercase leading-[0.88] md:text-8xl">Object acquired.</h1>
      </div>
      <div className="flex flex-col justify-between p-6 md:p-12">
        <div>
          <p className="technical-label text-signal">STATUS // READY</p>
          <p className="mt-8 max-w-md text-sm leading-7 text-graphite">
            This is a simulated checkout. No payment was processed and no personal payment details were collected.
          </p>
        </div>
        <Link href="/shop" className="mt-12 flex h-14 items-center justify-between bg-signal px-5 text-xs font-bold uppercase text-white">
          Continue shopping <span aria-hidden="true">-&gt;</span>
        </Link>
      </div>
    </section>
  );
}
