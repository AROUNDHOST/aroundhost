import Link from "next/link";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
];

export default function Footer() {
  return (
    <footer className="border-t border-stone bg-paper">
      <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr] md:items-end">
          <div>
            <p className="font-sans text-[22px] font-bold uppercase leading-none tracking-[0.28em] text-ink">AROUND</p>
            <p className="heading-lg mt-8 max-w-xl">Engineered playing cards for cardistry.</p>
          </div>
          <div className="flex flex-col items-start gap-6 md:items-end">
            <Link href="/shop" className="btn-filled">
              Explore the shop <span aria-hidden="true">→</span>
            </Link>
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
              {LINKS.map((item) => (
                <Link key={item.label} href={item.href} className="caption-sans text-graphite transition-colors hover:text-ink">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-stone pt-8">
          <p className="caption-sans text-graphite">Milan, Italy</p>
          <p className="caption-sans text-graphite">© 2026 AROUND</p>
        </div>
      </div>
    </footer>
  );
}
