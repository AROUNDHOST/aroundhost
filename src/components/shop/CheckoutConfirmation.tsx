"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";

export default function CheckoutConfirmation() {
  const order = useCartStore((state) => state.lastOrder);

  if (!order) {
    return (
      <section className="bg-paper pb-20 pt-[120px]">
        <div className="mx-auto grid max-w-[1200px] gap-6 px-6 md:grid-cols-2 md:px-10">
          <div className="flex min-h-[420px] flex-col justify-between rounded-3xl bg-carbon p-8 text-paper md:p-12">
            <h1 className="heading-lg text-paper">No order found.</h1>
          </div>
          <div className="card-surface flex flex-col justify-between p-8 md:p-12">
            <p className="max-w-md text-[16px] leading-[1.5] text-graphite">Demo orders are stored only in the browser where they were created.</p>
            <Link href="/shop" className="btn-primary mt-12 w-fit">
              Shop <span className="cta-circle"><ArrowRight size={15} strokeWidth={1.5} /></span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-paper pb-20 pt-[120px]">
      <div className="mx-auto grid max-w-[1200px] gap-6 px-6 md:grid-cols-2 md:px-10">
        <div className="flex min-h-[420px] flex-col justify-between rounded-3xl bg-carbon p-8 text-paper md:p-12">
          <p className="caption-sans text-silver">#{order.id}</p>
          <div>
            <h1 className="heading-lg text-paper">Object<br />reserved.</h1>
          </div>
          <p className="caption-sans text-silver">Created {new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <div className="card-surface flex flex-col p-8 md:p-12">
          <div>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-6 border-t border-stone py-4">
                <div>
                  <h2 className="font-sans text-[16px] font-medium leading-[1.3] text-ink">{item.name}</h2>
                  <p className="caption-sans mt-2 text-graphite">Qty {item.quantity} — {item.edition}</p>
                </div>
                <p className="ui-text font-medium text-ink">{formatPrice(item.price * item.quantity, order.currency)}</p>
              </div>
            ))}
            <div className="flex justify-between border-t border-stone py-5">
              <span className="caption-sans font-medium text-ink">Demo total</span>
              <span className="font-sans text-[18px] font-medium tracking-[-0.01em] text-ink">{formatPrice(order.subtotal, order.currency)}</span>
            </div>
          </div>
          <p className="mt-auto pt-8 text-[16px] leading-[1.5] text-graphite">This is a local demo summary only. Connect a payment provider to accept real orders.</p>
          <Link href="/shop" className="btn-primary mt-6 w-fit">
            Continue shopping <span className="cta-circle"><ArrowRight size={15} strokeWidth={1.5} /></span>
          </Link>
        </div>
      </div>
    </section>
  );
}
