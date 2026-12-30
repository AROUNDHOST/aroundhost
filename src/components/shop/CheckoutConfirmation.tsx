"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";

export default function CheckoutConfirmation() {
  const order = useCartStore((state) => state.lastOrder);

  if (!order) {
    return (
      <section className="grid min-h-[calc(100vh-72px)] pt-[72px] md:grid-cols-2">
        <div className="flex min-h-[420px] flex-col justify-between border-b border-white/15 bg-carbon p-8 text-paper md:border-b-0 md:border-r md:p-12">
          <p className="technical-label text-silver">AROUND // CHECKOUT</p>
          <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.9] md:text-8xl">No order found.</h1>
        </div>
        <div className="flex flex-col justify-between p-8 md:p-12 lg:p-16">
          <p className="max-w-md text-[20px] leading-[1.4] text-graphite">Demo orders are stored only in the browser where they were created.</p>
          <Link href="/shop" className="btn-primary mt-12 h-14 justify-between px-6">
            Shop <span aria-hidden="true">-&gt;</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="grid min-h-[calc(100vh-72px)] pt-[72px] md:grid-cols-2">
      <div className="flex min-h-[420px] flex-col justify-between border-b border-white/15 bg-carbon p-8 text-paper md:border-b-0 md:border-r md:p-12">
        <p className="technical-label text-silver">DEMO ORDER // {order.id}</p>
        <div>
          <p className="technical-label text-silver">PAYMENT NOT PROCESSED</p>
          <h1 className="mt-5 font-display text-6xl font-extrabold uppercase leading-[0.9] md:text-8xl">Object<br />reserved.</h1>
        </div>
        <p className="font-mono text-[10px] text-silver">CREATED {new Date(order.createdAt).toLocaleString()}</p>
      </div>
      <div className="flex flex-col p-8 md:p-12 lg:p-16">
        <p className="technical-label text-graphite">ORDER SUMMARY // {order.items.length} ITEMS</p>
        <div className="mt-6">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-6 border-t border-stone py-4">
              <div>
                <h2 className="font-display text-base font-extrabold uppercase">{item.name}</h2>
                <p className="mt-1 font-mono text-[10px] text-graphite">QTY {item.quantity} // {item.edition}</p>
              </div>
              <p className="font-mono text-sm">{formatPrice(item.price * item.quantity, order.currency)}</p>
            </div>
          ))}
          <div className="flex justify-between border-t border-stone py-5">
            <span className="font-ui text-[11px] font-semibold uppercase">Demo total</span>
            <span className="font-mono text-lg">{formatPrice(order.subtotal, order.currency)}</span>
          </div>
        </div>
        <p className="mt-auto pt-8 text-[16px] leading-[1.4] text-graphite">This is a local demo summary only. Connect a payment provider to accept real orders.</p>
        <Link href="/shop" className="btn-primary mt-6 h-14 justify-between px-6">
          Continue shopping <span aria-hidden="true">-&gt;</span>
        </Link>
      </div>
    </section>
  );
}
