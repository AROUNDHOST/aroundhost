"use client";

import Link from "next/link";
import { Menu, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useState } from "react";

export default function Navbar() {
  const { items, currency, setCurrency, setCartOpen } = useCartStore();
  const [open, setOpen] = useState(false);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-stretch px-4 md:px-8">
        <Link href="/" className="mr-auto flex items-center gap-3 font-display text-xl font-bold tracking-[-0.05em]">
          AROUND <span className="text-signal">//</span> OBJECTS
        </Link>
        <nav className={`${open ? "flex" : "hidden"} absolute left-0 top-[71px] w-full flex-col border-b border-ink/10 bg-paper md:static md:flex md:w-auto md:flex-row md:border-0 md:bg-transparent`}>
          {["Shop", "Moves", "Archive", "Craft"].map((item) => (
            <Link key={item} href={`/${item.toLowerCase()}`} onClick={() => setOpen(false)} className="nav-link">
              {item}
            </Link>
          ))}
          <button type="button" onClick={() => setCurrency(currency === "EUR" ? "USD" : "EUR")} className="nav-link md:hidden" aria-label="Switch currency">
            Currency // {currency === "EUR" ? "EUR €" : "USD $"}
          </button>
        </nav>
        <div className="flex items-stretch">
          <button
            type="button"
            onClick={() => setCurrency(currency === "EUR" ? "USD" : "EUR")}
            className="hidden min-w-20 items-center justify-center border-l border-ink/10 font-mono text-[11px] md:flex"
            aria-label="Switch currency"
          >
            {currency === "EUR" ? "EUR €" : "USD $"}
          </button>
          <button type="button" onClick={() => setCartOpen(true)} className="relative flex w-16 items-center justify-center border-l border-ink/10" aria-label={`Open cart with ${count} items`}>
            <ShoppingBag size={19} strokeWidth={1.5} />
            {count > 0 && <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[9px] text-white">{count}</span>}
          </button>
          <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-14 items-center justify-center border-l border-ink/10 md:hidden" aria-label="Toggle menu" aria-expanded={open}>
            <Menu size={20} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
