"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="bg-carbon text-paper">
      <div className="grid border-b border-white/15 md:grid-cols-[1.4fr_1fr]">
        <div className="p-6 md:p-12">
          <p className="technical-label text-white/50">DROP TRANSMISSION</p>
          <h2 className="mt-5 max-w-xl font-display text-4xl font-bold uppercase leading-[0.95] md:text-6xl">Join the next release.</h2>
        </div>
        <form className="flex items-end border-t border-white/15 p-6 md:border-l md:border-t-0 md:p-12" onSubmit={(event) => { event.preventDefault(); setSubscribed(true); }}>
          <label className="w-full">
            <span className="technical-label text-white/50">EMAIL ADDRESS</span>
            <div className="mt-4 flex border-b border-white/50">
              <input className="h-14 min-w-0 flex-1 bg-transparent outline-none placeholder:text-white/30" type="email" placeholder={subscribed ? "Transmission confirmed." : "you@domain.com"} disabled={subscribed} required />
              <button type="submit" aria-label="Subscribe" className="flex h-14 w-14 items-center justify-center"><ArrowUpRight /></button>
            </div>
          </label>
        </form>
      </div>
      <div className="grid gap-8 p-6 md:grid-cols-3 md:p-12">
        <div>
          <p className="font-display text-2xl font-bold">AROUND // OBJECTS</p>
          <p className="mt-3 font-mono text-xs text-white/50">45.4642° N<br />9.1900° E — MILAN, IT</p>
        </div>
        <div className="flex gap-8 font-mono text-xs uppercase">
          <Link href="/shop">Shop</Link><Link href="/moves">Moves</Link><Link href="/archive">Archive</Link><Link href="/craft">Craft</Link>
        </div>
        <p className="md:text-right font-mono text-xs text-white/50">© 2026 AROUND OBJECTS<br />ALL RIGHTS RESERVED</p>
      </div>
    </footer>
  );
}
