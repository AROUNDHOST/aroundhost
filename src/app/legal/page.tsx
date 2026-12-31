import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Legal // AROUND",
  description: "Privacy, cookie, terms and return information for AROUND.",
};

const SECTIONS = [
  {
    id: "privacy",
    title: "Privacy",
    body: [
      "AROUND collects only the data you provide when joining our dispatch list or creating a local demo order. Demo orders are stored exclusively in your browser and are never transmitted to a server.",
      "For any question about your data, write to studio@aroundplayingcards.com. We reply from Milan within five working days.",
    ],
  },
  {
    id: "cookie",
    title: "Cookie",
    body: [
      "This site uses browser storage solely to remember your cart items and preferred currency. No advertising or third-party tracking cookies are installed.",
      "You can clear this data at any time from your browser settings; the storefront continues to work normally.",
    ],
  },
  {
    id: "terms",
    title: "Termini",
    body: [
      "All product descriptions, drawings and specifications refer to AROUND Edition 01 — Kinetic Geometry. Prices are shown in USD or EUR and exclude duties where applicable.",
      "The checkout on this site is a local demonstration: no payment is processed and no order is dispatched. Connect a payment provider before accepting real purchases.",
    ],
  },
  {
    id: "returns",
    title: "Resi e recesso",
    body: [
      "For physical orders, you may exercise your right of withdrawal within 14 days of delivery, provided the tuck seal is intact and the decks are unused.",
      "Write to studio@aroundplayingcards.com with your order number to receive return instructions. Refunds are issued within 14 days of receiving the goods.",
    ],
  },
];

export default function LegalPage() {
  return (
    <section className="pt-[72px]">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <header className="flex min-h-56 flex-col justify-between gap-8 border-b border-stone pb-8 md:flex-row md:items-end">
          <h1 className="page-title">Legal</h1>
          <nav aria-label="Legal sections" className="flex flex-wrap gap-6">
            {SECTIONS.map((section) => (
              <a key={section.id} href={`#${section.id}`} className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em]">
                {section.title}
              </a>
            ))}
          </nav>
        </header>
        <div className="grid gap-12 py-12 md:grid-cols-2">
          {SECTIONS.map((section) => (
            <article key={section.id} id={section.id} className="scroll-mt-28 border-t border-stone pt-6">
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-[-0.03em]">{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-4 font-editorial text-[18px] leading-[1.45] text-graphite">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>
        <div className="border-t border-stone py-10">
          <Link href="/shop" className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em]">
            Return to shop
          </Link>
        </div>
      </div>
    </section>
  );
}
