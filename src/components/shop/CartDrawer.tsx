"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { SHIPPING_THRESHOLD, productPrice } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const items = useCartStore((state) => state.items);
  const cartOpen = useCartStore((state) => state.cartOpen);
  const setCartOpen = useCartStore((state) => state.setCartOpen);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const removeItem = useCartStore((state) => state.removeItem);
  const currency = useCartStore((state) => state.currency);

  const asideRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const subtotal = items.reduce((sum, item) => sum + productPrice(item, currency) * item.quantity, 0);
  const threshold = SHIPPING_THRESHOLD[currency];
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = Math.min(100, (subtotal / threshold) * 100);

  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  const close = useCallback(() => setCartOpen(false), [setCartOpen]);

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

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-[80]">
      <button
        type="button"
        aria-label="Close cart overlay"
        tabIndex={-1}
        className="absolute inset-0 bg-carbon/40"
        onClick={close}
      />
      <aside
        ref={asideRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        data-lenis-prevent
        className="absolute bottom-0 right-0 top-0 flex w-full max-w-[480px] flex-col border-l border-stone bg-paper shadow-2xl"
      >
        <div className="flex h-[72px] shrink-0 items-center border-b border-stone px-6">
          <h2 id="cart-drawer-title" className="font-display text-[20px] font-extrabold uppercase tracking-[0.16em] text-ink">
            Cart
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-concrete"
            aria-label="Close cart"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="shrink-0 border-b border-stone px-6 py-4">
          <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
            {remaining > 0
              ? `Add ${formatPrice(remaining, currency)} for complimentary shipping`
              : "Complimentary shipping unlocked"}
          </p>
          <div className="mt-3 h-[3px] w-full bg-concrete">
            <div className="h-full bg-carbon transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-[18px] text-graphite">Your cart is empty.</p>
              <Link
                href="/shop"
                onClick={close}
                className="editorial-link mt-5 inline-block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-ink"
              >
                Explore Edition 01
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const unit = productPrice(item, currency);
              return (
                <div key={item.id} className="grid grid-cols-[88px_1fr] gap-4 border-b border-stone py-5">
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={close}
                    className="overflow-hidden rounded-xl border border-stone bg-concrete"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={assetUrl(item.primaryImage)} alt={item.name} className="aspect-square h-full w-full object-cover" />
                  </Link>
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-[14px] font-extrabold uppercase leading-tight text-ink">{item.name}</h3>
                        <p className="mt-1 font-mono text-[12px] text-graphite">{formatPrice(unit, currency)} each</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-graphite hover:bg-concrete hover:text-ink"
                        aria-label={`Remove ${item.name} from cart`}
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex h-9 items-center rounded-lg border border-stone">
                        <button
                          type="button"
                          onClick={() => decrement(item.id)}
                          className="flex h-full w-9 items-center justify-center text-ink hover:bg-concrete"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-8 text-center font-mono text-[13px] text-ink">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stock}
                          onClick={() => increment(item.id)}
                          className="flex h-full w-9 items-center justify-center text-ink hover:bg-concrete disabled:opacity-35"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <p className="font-mono text-[14px] font-medium text-ink">{formatPrice(unit * item.quantity, currency)}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="shrink-0 border-t border-stone p-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-ink">Subtotal</span>
            <span className="font-mono text-[20px] font-medium text-ink">{formatPrice(subtotal, currency)}</span>
          </div>
          <p className="mb-5 font-serif text-[14px] text-graphite">Shipping calculated at checkout. Prices in {currency}.</p>
          <Link
            href="/checkout"
            onClick={close}
            aria-disabled={items.length === 0}
            className={`btn-primary h-14 w-full justify-between px-5 ${items.length === 0 ? "pointer-events-none opacity-40" : ""}`}
          >
            <span>Proceed to checkout</span>
            <ArrowRight size={17} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
