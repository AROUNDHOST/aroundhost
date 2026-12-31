import Link from "next/link";
import NewsletterForm from "@/components/layout/NewsletterForm";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
  { label: "Edition 01", href: "/product/edition-01" },
];

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/" },
  { label: "YouTube", href: "https://www.youtube.com/" },
  { label: "Behance", href: "https://www.behance.net/" },
];

const LEGAL = [
  { label: "Privacy", href: "/legal#privacy" },
  { label: "Cookie", href: "/legal#cookie" },
  { label: "Termini", href: "/legal#termini" },
  { label: "Resi e recesso", href: "/legal#resi" },
];

export default function Footer() {
  return (
    <footer className="relative z-20 bg-carbon text-paper">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-16 md:grid-cols-2 md:px-10 md:py-20 lg:grid-cols-[1.35fr_0.75fr_1.1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 text-paper" aria-label="AROUND — home">
            <span className="font-display text-[30px] font-extrabold uppercase leading-none tracking-[0.3em]">AROUND</span>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="10" cy="10" r="2" fill="currentColor" />
            </svg>
          </Link>
          <p className="mt-6 max-w-xs font-serif text-[18px] leading-[1.45] text-ash">
            Engineered playing cards for cardistry.
          </p>
          <p className="mono-label mt-6 text-ash">Kinetic Geometry — Edition 01</p>
          <p className="mono-label mt-1 text-ash">Milano, Italia</p>
        </div>

        <div>
          <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-paper">Navigate</p>
          <nav aria-label="Footer navigation" className="mt-5 flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="font-ui text-[14px] text-ash transition-colors hover:text-paper">
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="mt-8 font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-paper">Social</p>
          <div className="mt-4 flex flex-col gap-3">
            {SOCIAL.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-ui text-[14px] text-ash transition-colors hover:text-paper"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-paper">Studio dispatch</p>
          <p className="mt-3 font-serif text-[15px] leading-[1.5] text-ash">
            Drop dates, edition notes and release windows. Sent sparingly from Milano.
          </p>
          <NewsletterForm />
        </div>

        <div className="flex flex-col justify-between gap-10">
          <div>
            <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-paper">Contacts</p>
            <a
              href="mailto:studio@aroundplayingcards.com"
              className="editorial-link mt-4 inline-block font-ui text-[14px] text-ash hover:text-paper"
            >
              studio@aroundplayingcards.com
            </a>
            <p className="mt-4 font-ui text-[14px] leading-6 text-ash">
              AROUND Studio
              <br />
              Via Tortona 31
              <br />
              20144 Milano MI, Italy
            </p>
          </div>
          <div className="font-mono text-[12px] leading-6 text-ash">
            <p>© 2026 AROUND</p>
            <p>P.IVA IT12809460967</p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-6 md:px-10">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {LEGAL.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="font-ui text-[12px] text-ash transition-colors hover:text-paper"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <p className="font-mono text-[12px] text-ash">Milano · 45.4642° N, 9.1900° E</p>
        </div>
      </div>
    </footer>
  );
}
