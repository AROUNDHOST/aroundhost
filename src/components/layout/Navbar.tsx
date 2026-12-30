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
    <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-stretch px-4 md:px-8">
        <Link href="/" className="mr-auto flex items-center font-display text-[34px] font-extrabold leading-none tracking-[-0.065em] md:text-[46px]">
          AROUND
        </Link>
        {open && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="absolute inset-x-0 top-[72px] h-[calc(100dvh-72px)] bg-carbon/30 md:hidden"
          />
        )}
        <nav
          id="mobile-nav"
          aria-label="Main navigation"
          className={`${open ? "flex" : "hidden"} absolute left-0 top-[71px] z-10 w-full flex-col border-b border-ink/10 bg-paper md:static md:flex md:w-auto md:flex-row md:border-0 md:bg-transparent`}
        >
          {LINKS.map((item) => (
            <Link key={item} href={`/${item.toLowerCase()}`} onClick={() => setOpen(false)} className="nav-link">
              {item}
            </Link>
          ))}
        </nav>
        <div className="relative z-10 flex items-stretch">
          <button
            type="button"
            onClick={() => setCurrency(currency === "EUR" ? "USD" : "EUR")}
            className="flex min-w-12 items-center justify-center border-l border-ink/10 px-2 font-mono text-[11px] md:min-w-20 md:px-0"
            aria-label="Switch currency"
          >
            {currency === "EUR" ? "EUR €" : "USD $"}
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); setCartOpen(true); }}
            className="relative flex w-14 items-center justify-center border-l border-ink/10 md:w-16"
            aria-label={`Open cart with ${count} items`}
          >
            <ShoppingBag size={19} strokeWidth={1.5} />
            {count > 0 && <span className="absolute right-1.5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[9px] text-white md:right-2">{count}</span>}
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex w-12 items-center justify-center border-l border-ink/10 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>
        </div>
      </div>
    </header>
  );
}
