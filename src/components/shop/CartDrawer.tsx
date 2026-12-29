"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, X, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const { items, cartOpen, setCartOpen, increment, decrement, removeItem, currency, clearCart, subtotal } = useCartStore();
  const [status, setStatus] = useState<"cart" | "processing" | "complete">("cart");
  const [orderId, setOrderId] = useState("");
  const amount = subtotal();
  const remaining = Math.max(0, 100 - amount);

  const checkout = async () => {
    setStatus("processing");
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, currency, subtotal: amount }),
    });
    const data = (await response.json()) as { orderId: string };
    setOrderId(data.orderId);
    setStatus("complete");
    clearCart();
  };

  const close = () => {
    setCartOpen(false);
    if (status === "complete") setStatus("cart");
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.button aria-label="Close cart" className="fixed inset-0 z-[60] bg-carbon/35 backdrop-blur-sm" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="fixed bottom-0 right-0 top-0 z-[70] flex w-full max-w-[480px] flex-col bg-paper" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}>
            <div className="flex h-[72px] items-center border-b border-ink/10 px-6">
              <h2 className="font-display text-xl font-bold">CART // {items.reduce((sum, item) => sum + item.quantity, 0).toString().padStart(2, "0")}</h2>
              <button type="button" onClick={close} className="ml-auto" aria-label="Close cart"><X strokeWidth={1.5} /></button>
            </div>
            {status === "complete" ? (
              <div className="m-auto max-w-sm p-8 text-center">
                <p className="technical-label text-signal">ORDER CONFIRMED</p>
                <h3 className="mt-5 font-display text-5xl font-bold">#{orderId}</h3>
                <p className="mt-5 text-sm text-graphite">Payment simulated successfully. A full order summary has been generated.</p>
                <button type="button" onClick={close} className="mt-8 h-14 w-full bg-carbon text-xs font-bold uppercase text-white">Continue browsing</button>
              </div>
            ) : (
              <>
                <div className="border-b border-ink/10 p-6">
                  <p className="font-mono text-[10px] uppercase">{remaining > 0 ? `Add ${formatPrice(remaining, currency)} more for free shipping` : "Free express shipping unlocked"}</p>
                  <div className="mt-3 h-1 bg-ink/10"><motion.div className="h-full bg-signal" animate={{ width: `${Math.min(100, (amount / 100) * 100)}%` }} /></div>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  {items.length === 0 ? (
                    <p className="py-16 text-center font-mono text-xs uppercase text-graphite">Cart contains no objects.</p>
                  ) : items.map((item) => (
                    <div key={item.id} className="grid grid-cols-[88px_1fr] gap-4 border-b border-ink/10 py-5">
                      <div className="card-art h-[112px]"><div className="mini-card" /></div>
                      <div>
                        <div className="flex justify-between gap-3">
                          <div><h3 className="font-display text-sm font-bold">{item.name}</h3><p className="mt-1 font-mono text-[9px] text-graphite">{item.edition}</p></div>
                          <button type="button" onClick={() => removeItem(item.id)} className="text-graphite" aria-label={`Remove ${item.name}`}><X size={14} /></button>
                        </div>
                        <div className="mt-6 flex items-center justify-between">
                          <div className="flex h-9 items-center border border-ink/15">
                            <button type="button" onClick={() => decrement(item.id)} className="w-8" aria-label="Decrease quantity"><Minus size={12} className="mx-auto" /></button>
                            <span className="w-7 text-center font-mono text-xs">{item.quantity}</span>
                            <button type="button" onClick={() => increment(item.id)} className="w-8" aria-label="Increase quantity"><Plus size={12} className="mx-auto" /></button>
                          </div>
                          <p className="font-mono text-xs">{formatPrice(item.price * item.quantity, currency)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-ink/10 p-6">
                  <div className="mb-5 flex justify-between"><span className="font-mono text-xs">SUBTOTAL</span><span className="font-mono text-lg">{formatPrice(amount, currency)}</span></div>
                  <button type="button" disabled={items.length === 0 || status === "processing"} onClick={checkout} className="flex h-14 w-full items-center justify-between bg-signal px-5 text-xs font-bold uppercase text-white disabled:opacity-40">
                    {status === "processing" ? "Processing..." : "Proceed to checkout"} <ArrowRight size={18} strokeWidth={1.5} />
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
