"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, X, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FREE_SHIPPING_THRESHOLD, useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const { items, cartOpen, setCartOpen, increment, decrement, removeItem, currency, placeDemoOrder, subtotal } = useCartStore();
  const [status, setStatus] = useState<"cart" | "complete">("cart");
  const [orderId, setOrderId] = useState("");
  const asideRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const amount = subtotal();
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - amount);

  useEffect(() => {
    try {
      window.localStorage.removeItem("vortex-cart");
    } catch {
      // Ignore storage errors
    }
    void useCartStore.persist.rehydrate();
  }, []);

  const close = useCallback(() => {
    setCartOpen(false);
    setStatus((current) => (current === "complete" ? "cart" : current));
  }, [setCartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    lastFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusFrame = requestAnimationFrame(() => closeButtonRef.current?.focus({ preventScroll: true }));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !asideRef.current) return;

      const focusable = Array.from(
        asideRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !asideRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
      lastFocusedRef.current?.focus({ preventScroll: true });
    };
  }, [cartOpen, close]);

  const checkout = () => {
    const order = placeDemoOrder();
    if (!order) return;
    setOrderId(order.id);
    setStatus("complete");
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.button type="button" aria-label="Close cart" tabIndex={-1} className="fixed inset-0 z-[60] bg-carbon/40" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            ref={asideRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            data-lenis-prevent
            className="fixed bottom-0 right-0 top-0 z-[70] flex w-full max-w-[480px] flex-col bg-paper"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex h-[72px] shrink-0 items-center border-b border-ink/10 px-6">
              <h2 id="cart-drawer-title" className="font-display text-xl font-bold">CART // {items.reduce((sum, item) => sum + item.quantity, 0).toString().padStart(2, "0")}</h2>
              <button ref={closeButtonRef} type="button" onClick={close} className="ml-auto p-1" aria-label="Close cart"><X strokeWidth={1.5} /></button>
            </div>
            {status === "complete" ? (
              <div className="m-auto max-w-sm p-8 text-center">
                <p className="technical-label text-graphite">DEMO ORDER CREATED</p>
                <h3 className="mt-5 font-display text-5xl font-bold">#{orderId}</h3>
                <p className="mt-5 text-sm text-graphite">No payment was processed. Your demo order is saved in this browser.</p>
                <Link href="/checkout" onClick={close} className="mt-8 flex h-14 w-full items-center justify-center bg-carbon text-xs font-bold uppercase text-paper">View confirmation</Link>
              </div>
            ) : (
              <>
                <div className="shrink-0 border-b border-ink/10 p-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">{remaining > 0 ? `Free express shipping // ${formatPrice(remaining, currency)} away` : "Free express shipping unlocked"}</p>
                  <div className="mt-3 h-px bg-ink/10"><motion.div className="h-full bg-carbon" animate={{ width: `${Math.min(100, (amount / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
                </div>
                <div data-lenis-prevent data-lenis-prevent-wheel className="flex-1 overflow-y-auto overscroll-contain p-6">
                  {items.length === 0 ? (
                    <p className="py-16 text-center font-mono text-xs uppercase text-graphite">Your cart is empty.</p>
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
                            <button type="button" disabled={item.stock === null || item.quantity >= item.stock} onClick={() => increment(item.id)} className="w-8 disabled:opacity-30" aria-label="Increase quantity"><Plus size={12} className="mx-auto" /></button>
                          </div>
                          <p className="font-mono text-xs">{formatPrice(item.price * item.quantity, currency)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="shrink-0 border-t border-ink/10 p-6">
                  <div className="mb-5 flex justify-between"><span className="font-mono text-xs">SUBTOTAL</span><span className="font-mono text-lg">{formatPrice(amount, currency)}</span></div>
                  <button type="button" disabled={items.length === 0} onClick={checkout} className="flex h-14 w-full items-center justify-between bg-carbon px-5 text-xs font-bold uppercase text-paper disabled:opacity-40">
                    Create demo order <ArrowRight size={18} strokeWidth={1.5} />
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
