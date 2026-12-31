"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";

export default function CheckoutConfirmation() {
  const order = useCartStore((state) => state.lastOrder);

  if (!order) {
    return (
      <section className="grid min-h-[calc(100vh-72px)] bg-concrete pt-[72px] md:grid-cols-2">
        <div className="flex min-h-[420px] flex-col justify-between border-b border-graphite bg-carbon p-8 text-paper md:border-b-0 md:border-r md:p-12">
          <h1 className="display-serif">No order found.</h1>
        </div>
        <div className="flex flex-col justify-between p-8 md:p-12 lg:p-16">
          <p className="max-w-md text-[20px] leading-[1.4] text-graphite">Demo orders are stored only in the browser where they were created.</p>
          <Link href="/shop" className="btn-primary mt-12 h-14 justify-between px-8">
            Shop <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="grid min-h-[calc(100vh-72px)] bg-concrete pt-[72px] md:grid-cols-2">
      <div className="flex min-h-[420px] flex-col justify-between border-b border-graphite bg-carbon p-8 text-paper md:border-b-0 md:border-r md:p-12">
        <p className="caption-sans text-silver">#{order.id}</p>
        <div>
          <h1 className="display-serif">Object<br />reserved.</h1>
        </div>
        <p className="caption-sans text-silver">Created {new Date(order.createdAt).toLocaleString()}</p>
      </div>
      <div className="flex flex-col p-8 md:p-12 lg:p-16">
        <div>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-6 border-t border-stone py-4">
              <div>
                <h2 className="font-sans text-[18px] font-semibold leading-[1.3] tracking-[-0.005em]">{item.name}</h2>
                <p className="caption-sans mt-2 text-graphite">Qty {item.quantity} — {item.edition}</p>
              </div>
              <p className="ui-text font-semibold">{formatPrice(item.price * item.quantity, order.currency)}</p>
            </div>
          ))}
          <div className="flex justify-between border-t border-stone py-5">
            <span className="caption-sans font-semibold">Demo total</span>
            <span className="font-sans text-[18px] font-semibold tracking-[-0.005em]">{formatPrice(order.subtotal, order.currency)}</span>
          </div>
        </div>
        <p className="mt-auto pt-8 text-[18px] leading-[1.4] text-graphite">This is a local demo summary only. Connect a payment provider to accept real orders.</p>
        <Link href="/shop" className="btn-primary mt-6 h-14 justify-between px-8">
          Continue shopping <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
