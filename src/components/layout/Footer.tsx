import Link from "next/link";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
];

export default function Footer() {
  return (
    <footer className="bg-carbon text-paper">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-24 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <p className="font-sans text-4xl font-bold uppercase leading-none tracking-[0.25em] md:text-5xl">AROUND</p>
          <p className="mt-6 max-w-sm text-[18px] leading-[1.4] text-silver">Engineered playing cards for cardistry.</p>
        </div>
        <div>
          <p className="caption-sans font-semibold text-paper">Navigation</p>
          <nav aria-label="Footer navigation" className="mt-4 flex flex-col gap-2">
            {LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="caption-sans text-silver transition-colors hover:text-paper">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="md:text-right">
          <p className="caption-sans text-silver">Milan, Italy</p>
          <p className="caption-sans mt-8 text-silver">© 2026 AROUND</p>
        </div>
      </div>
    </footer>
  );
}
