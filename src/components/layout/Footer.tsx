import Link from "next/link";
import NewsletterForm from "@/components/layout/NewsletterForm";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Moves", href: "/moves" },
  { label: "Archive", href: "/archive" },
];

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/" },
  { label: "YouTube", href: "https://www.youtube.com/" },
];

const LEGAL = [
  { label: "Privacy", href: "/legal#privacy" },
  { label: "Cookie", href: "/legal#cookie" },
  { label: "Termini", href: "/legal#terms" },
  { label: "Resi e recesso", href: "/legal#returns" },
];

export default function Footer() {
  return (
    <footer className="bg-carbon text-paper">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 md:grid-cols-2 md:gap-x-10 md:px-10 md:py-24 lg:grid-cols-[1.3fr_0.8fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 text-paper" aria-label="AROUND — home">
            <span className="font-display text-3xl font-extrabold uppercase leading-none tracking-[0.28em] md:text-4xl">AROUND</span>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="10" cy="2.5" r="1.6" fill="currentColor" />
            </svg>
          </Link>
          <p className="mt-6 max-w-xs font-editorial text-[18px] leading-[1.4] text-silver">
            Engineered playing cards for cardistry.
          </p>
          <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.08em] text-silver">Milano, Italia</p>
        </div>

        <div>
          <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-paper">Navigation</p>
          <nav aria-label="Footer navigation" className="mt-4 flex flex-col gap-3">
            {LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="font-ui text-[14px] text-silver transition-colors hover:text-paper">
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="mt-8 font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-paper">Follow</p>
          <div className="mt-4 flex flex-col gap-3">
            {SOCIAL.map((item) => (
              <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="font-ui text-[14px] text-silver transition-colors hover:text-paper">
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-paper">Dispatches</p>
          <NewsletterForm />
        </div>

        <div className="flex flex-col justify-between gap-10">
          <div>
            <p className="font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-paper">Contact</p>
            <a href="mailto:studio@aroundplayingcards.com" className="editorial-link mt-4 inline-block font-ui text-[14px] text-silver hover:text-paper">
              studio@aroundplayingcards.com
            </a>
            <p className="mt-3 font-ui text-[14px] leading-6 text-silver">Milano, Italy</p>
          </div>
          <div className="font-mono text-[12px] leading-6 text-silver">
            <p>© 2026 AROUND</p>
            <p>P.IVA IT12809460967</p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-[1280px] flex-wrap gap-x-8 gap-y-3 px-6 py-6 md:px-10">
          {LEGAL.map((item) => (
            <Link key={item.label} href={item.href} className="font-ui text-[12px] text-silver transition-colors hover:text-paper">
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
