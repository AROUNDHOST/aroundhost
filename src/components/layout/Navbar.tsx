"use client";

import Link from "next/link";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useEffect, useState } from "react";

const LINKS = ["Shop", "Moves", "Archive"];

export default function Navbar() {
  const { items, currency, setCurrency, setCartOpen } = useCartStore();
  const [open, setOpen] = useState(false);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-4 z-50 px-4 md:top-6">
      <div className="nav-pill relative mx-auto flex h-[68px] max-w-[1200px] items-center gap-2 px-4 md:gap-6 md:px-6">
        <Link href="/" className="mr-auto flex items-center gap-3 text-ink">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
            <circle cx="10" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M2 15h16M5 17.5h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span className="font-sans text-[24px] font-bold uppercase leading-none tracking-[0.28em] md:text-[30px]">AROUND</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center md:flex">
          {LINKS.map((item) => (
            <Link key={item} href={`/${item.toLowerCase()}`} className="nav-link rounded-lg">
              {item}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrency(currency === "EUR" ? "USD" : "EUR")}
            className="caption-sans rounded-lg px-3 py-2 text-graphite transition-colors hover:text-ink"
            aria-label="Switch currency"
          >
            {currency === "EUR" ? "EUR €" : "USD $"}
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); setCartOpen(true); }}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-ink transition-colors hover:bg-concrete"
            aria-label={`Open cart with ${count} items`}
          >
            <ShoppingBag size={18} strokeWidth={1.5} />
            {count > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-carbon px-1 font-sans text-[10px] font-medium text-paper md:right-1 md:top-1">{count}</span>}
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X size={19} strokeWidth={1.5} /> : <Menu size={19} strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      {open && (
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="fixed inset-x-0 bottom-0 top-0 -z-10 bg-carbon/30 md:hidden"
        />
      )}
      <nav
        id="mobile-nav"
        aria-label="Mobile navigation"
        className={`${open ? "flex" : "hidden"} card-surface absolute inset-x-4 top-[calc(100%+12px)] flex-col gap-1 rounded-2xl p-2 md:hidden`}
      >
        {LINKS.map((item) => (
          <Link key={item} href={`/${item.toLowerCase()}`} onClick={() => setOpen(false)} className="nav-link rounded-lg">
            {item}
          </Link>
        ))}
      </nav>
    </header>
  );
}
