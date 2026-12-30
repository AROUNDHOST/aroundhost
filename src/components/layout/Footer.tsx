import Link from "next/link";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
];

export default function Footer() {
  return (
    <footer className="bg-carbon text-paper">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-10 md:py-24">
        <div>
          <p className="font-display text-5xl font-extrabold uppercase leading-none tracking-[-0.065em] md:text-6xl">AROUND</p>
          <p className="mt-5 max-w-sm text-base leading-[1.4] text-silver">Engineered playing cards for cardistry. Edition 01, Milan.</p>
        </div>
        <div>
          <p className="font-ui text-[11px] font-semibold uppercase tracking-[-.02em] text-paper">Navigation</p>
          <nav aria-label="Footer navigation" className="mt-4 flex flex-col gap-2">
            {LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="font-ui text-[12px] text-silver transition-colors hover:text-paper">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="md:text-right">
          <p className="font-ui text-[11px] font-semibold uppercase tracking-[-.02em] text-paper">Studio</p>
          <p className="mt-4 font-ui text-[12px] leading-6 text-silver">45.4642° N // 9.1900° E<br />Milan, Italy</p>
          <p className="mt-8 font-ui text-[11px] text-silver">© 2026 AROUND — All rights reserved</p>
        </div>
      </div>
    </footer>
  );
}
