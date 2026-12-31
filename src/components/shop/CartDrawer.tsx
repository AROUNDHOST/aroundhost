"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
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
            className="fixed bottom-0 right-0 top-0 z-[70] flex w-full max-w-[480px] flex-col rounded-l-2xl border-l border-stone bg-paper"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex h-[76px] shrink-0 items-center border-b border-stone px-6">
              <h2 id="cart-drawer-title" className="ui-text font-medium text-ink">Cart</h2>
              <button ref={closeButtonRef} type="button" onClick={close} className="btn-outline ml-auto h-9 w-9 justify-center" aria-label="Close cart"><X size={15} /></button>
            </div>
            {status === "complete" ? (
              <div className="m-auto max-w-sm p-8 text-center">
                <h3 className="heading-lg">#{orderId}</h3>
                <p className="mt-5 text-[16px] leading-[1.5] text-graphite">No payment was processed. Your demo order is saved in this browser.</p>
                <Link href="/checkout" onClick={close} className="btn-filled mt-8 w-full justify-between">View confirmation <span aria-hidden="true">→</span></Link>
              </div>
            ) : (
              <>
                <div className="shrink-0 border-b border-stone p-6">
                  <p className="caption-sans text-graphite">{remaining > 0 ? `Free express shipping — ${formatPrice(remaining, currency)} away` : "Free express shipping unlocked"}</p>
                  <div className="mt-3 h-px bg-stone"><motion.div className="h-full bg-ink" animate={{ width: `${Math.min(100, (amount / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
                </div>
                <div data-lenis-prevent data-lenis-prevent-wheel className="flex-1 overflow-y-auto overscroll-contain p-6">
                  {items.length === 0 ? (
                    <p className="py-16 text-center text-[16px] leading-[1.5] text-graphite">Your cart is empty.</p>
                  ) : items.map((item) => (
                    <div key={item.id} className="grid grid-cols-[88px_1fr] gap-4 border-b border-stone py-5">
                      <div className="card-art h-[112px] rounded-lg"><div className="mini-card" /></div>
                      <div>
                        <div className="flex justify-between gap-3">
                          <div><h3 className="font-sans text-[16px] font-medium leading-[1.3] text-ink">{item.name}</h3><p className="caption-sans mt-1 text-graphite">{item.edition}</p></div>
                          <button type="button" onClick={() => removeItem(item.id)} className="text-graphite hover:text-ink" aria-label={`Remove ${item.name}`}><X size={14} /></button>
                        </div>
                        <div className="mt-6 flex items-center justify-between">
                          <div className="btn-outline flex h-9 border-stone">
                            <button type="button" onClick={() => decrement(item.id)} className="w-8" aria-label="Decrease quantity"><Minus size={12} className="mx-auto" /></button>
                            <span className="ui-text w-7 text-center">{item.quantity}</span>
                            <button type="button" disabled={item.stock === null || item.quantity >= item.stock} onClick={() => increment(item.id)} className="w-8 disabled:opacity-40" aria-label="Increase quantity"><Plus size={12} className="mx-auto" /></button>
                          </div>
                          <p className="ui-text font-medium text-ink">{formatPrice(item.price * item.quantity, currency)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="shrink-0 border-t border-stone p-6">
                  <div className="mb-5 flex justify-between"><span className="caption-sans font-medium text-ink">Subtotal</span><span className="font-sans text-[18px] font-medium tracking-[-0.01em] text-ink">{formatPrice(amount, currency)}</span></div>
                  <button type="button" disabled={items.length === 0} onClick={checkout} className="btn-primary w-full justify-between">
                    Create demo order <span className="cta-circle"><ArrowRight size={15} strokeWidth={1.5} /></span>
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
