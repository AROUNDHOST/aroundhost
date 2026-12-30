import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="grid gap-10 p-6 md:grid-cols-3 md:p-10">
        <div>
          <p className="font-display text-3xl font-extrabold uppercase leading-none tracking-[-0.065em]">AROUND</p>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">45.4642° N // 9.1900° E — MILAN</p>
        </div>
        <nav aria-label="Footer navigation" className="flex gap-8 font-mono text-[10px] uppercase tracking-[0.12em]">
          <Link href="/shop">Shop</Link><Link href="/moves">Moves</Link><Link href="/archive">Archive</Link>
        </nav>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-graphite md:text-right">© 2026 AROUND<br />ALL RIGHTS RESERVED</p>
      </div>
    </footer>
  );
}
