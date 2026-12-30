"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-carbon text-paper">
      <div className="grid border-b border-white/15 md:grid-cols-[1.4fr_1fr]">
        <div className="p-6 md:p-12">
          <p className="technical-label text-white/50">DROP TRANSMISSION</p>
          <h2 className="mt-5 max-w-xl font-display text-4xl font-bold uppercase leading-[0.95] md:text-6xl">Join the next release.</h2>
        </div>
        <div className="flex items-end border-t border-white/15 p-6 md:border-l md:border-t-0 md:p-12">
          <div>
            <p className="technical-label text-white/50">NEWSLETTER // COMING SOON</p>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/70">Sign-ups will open when the mailing-list service is connected.</p>
          </div>
        </div>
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
