"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCartStore } from "@/store/useCartStore";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
];

export default function Navbar() {
  const pathname = usePathname();
  const items = useCartStore((state) => state.items);
  const currency = useCartStore((state) => state.currency);
  const setCurrency = useCartStore((state) => state.setCurrency);
  const setCartOpen = useCartStore((state) => state.setCartOpen);

  const [menuState, setMenuState] = useState({ open: false, pathname });
  const open = menuState.open && menuState.pathname === pathname;
  const progressRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${p.toFixed(5)})`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuState((prev) => (prev.open ? { ...prev, open: false } : prev));
    if (restoreFocus) menuButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusFrame = requestAnimationFrame(() => firstMobileLinkRef.current?.focus({ preventScroll: true }));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) closeMenu();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open, closeMenu]);

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-stone bg-paper">
      <div className="mx-auto flex h-full max-w-[1600px] items-stretch px-4 md:px-8">
        <div className="mr-auto flex items-center">
          <Link href="/" className="group/brand flex items-center gap-2.5 text-ink" aria-label="AROUND — home">
            <span className="nav-wordmark text-[20px] min-[400px]:text-[24px] md:text-[28px]">AROUND</span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/brand:rotate-180"
            >
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="10" cy="10" r="2" fill="currentColor" />
            </svg>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="hidden items-stretch md:flex">
          {LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={active}
                aria-current={active ? "page" : undefined}
                className="nav-link"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-stretch font-ui">
          <div role="group" aria-label="Currency selector" className="flex items-center border-l border-stone px-2 md:px-3">
            {(["USD", "EUR"] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                aria-pressed={currency === curr}
                onClick={() => setCurrency(curr)}
                className={`h-8 rounded-[4px] px-2 font-mono text-[12px] font-medium tracking-[0.04em] transition-colors ${
                  currency === curr ? "bg-carbon text-paper" : "text-graphite hover:text-ink"
                }`}
              >
                {curr}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              closeMenu();
              setCartOpen(true);
            }}
            className="relative flex items-center justify-center gap-2 border-l border-stone px-3 text-ink transition-colors hover:bg-concrete md:px-5"
            aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
          >
            <ShoppingBag size={18} strokeWidth={1.5} aria-hidden="true" />
            <span
              data-cart-count={count}
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-carbon px-1.5 font-mono text-[11px] font-medium text-paper"
            >
              {count}
            </span>
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() =>
              setMenuState((prev) => ({
                open: !(prev.open && prev.pathname === pathname),
                pathname,
              }))
            }
            className="flex w-12 items-center justify-center border-l border-stone text-ink md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* 2px scroll-progress bar contained inside the header bottom — never overlaps content */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-ink"
        style={{ transform: "scaleX(0)" }}
      />

      {open && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={() => closeMenu()}
            className="fixed inset-x-0 bottom-0 top-[72px] z-40 bg-carbon/30 md:hidden"
          />
          <nav
            id="mobile-nav"
            aria-label="Mobile navigation"
            className="absolute inset-x-0 top-[72px] z-50 flex flex-col border-b border-stone bg-paper md:hidden"
          >
            {LINKS.map((item, index) => (
              <Link
                key={item.href}
                ref={index === 0 ? firstMobileLinkRef : undefined}
                href={item.href}
                onClick={() => closeMenu()}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="flex items-center justify-between border-b border-stone px-6 py-5 font-display text-[32px] font-extrabold uppercase leading-none tracking-[-0.04em] text-ink"
              >
                {item.label}
                <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </>
      )}
    </header>
  );
}
