import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Legal",
  description: "Privacy, cookie policy, terms of sale and returns & withdrawal information for AROUND.",
};

const SECTIONS = [
  {
    id: "privacy",
    label: "Privacy",
    title: "Privacy policy",
    body: [
      "AROUND collects only the personal data you provide when placing an order or subscribing to our studio dispatch list: name, email address, shipping address and order details. Payment card data is handled exclusively by our payment processor and is never stored on our servers.",
      "We use your data to fulfil orders, arrange shipping with our carriers, provide customer support and — only with your explicit consent — send edition announcements. We never sell personal data to third parties.",
      "You may request access, correction, portability or deletion of your personal data at any time by writing to studio@aroundplayingcards.com. We respond from Milano within five working days in accordance with EU Regulation 2016/679 (GDPR).",
    ],
  },
  {
    id: "cookie",
    label: "Cookie",
    title: "Cookie policy",
    body: [
      "This website uses technical browser storage strictly necessary to remember your cart contents and preferred display currency (USD or EUR) between pages and visits.",
      "We do not install advertising, profiling or third-party tracking cookies. Essential storage can be cleared at any time from your browser settings; the storefront will continue to function normally.",
    ],
  },
  {
    id: "termini",
    label: "Termini",
    title: "Terms of sale",
    body: [
      "All descriptions, photography and specifications on this site refer to AROUND Edition 01 — Kinetic Geometry and its official bundles. Each Edition 01 run is limited to 2,500 individually numbered decks.",
      "Prices are displayed in USD or EUR according to your selected currency. Applicable taxes are included where required by law; import duties or customs fees for destinations outside the European Union, if any, are borne by the recipient.",
      "Orders are confirmed by email with an order reference number. Dispatch takes place from our Milano studio within two working days of order confirmation.",
    ],
  },
  {
    id: "resi",
    label: "Resi e recesso",
    title: "Returns and right of withdrawal",
    body: [
      "In accordance with applicable EU consumer law, you have the right to withdraw from your purchase within 14 calendar days of delivery without giving a reason, provided the decks are unused and the numbered tuck seal is intact.",
      "To request a return or exercise your right of withdrawal, write to studio@aroundplayingcards.com stating your order number. Our team will reply with return shipping instructions to our Milano studio.",
      "Refunds are issued to the original payment method within 14 days of receiving the returned goods or proof of shipment, whichever occurs first.",
    ],
  },
];

export default function LegalPage() {
  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <header className="flex min-h-56 flex-col justify-between gap-8 border-b border-stone py-12 md:flex-row md:items-end">
          <div>
            <p className="mono-label text-graphite">AROUND // Information</p>
            <h1 className="page-title mt-4">Legal</h1>
          </div>
          <nav aria-label="Legal sections" className="flex flex-wrap gap-x-6 gap-y-3">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-ink"
              >
                {section.label}
              </a>
            ))}
          </nav>
        </header>

        <div className="grid gap-12 py-14 md:grid-cols-2">
          {SECTIONS.map((section) => (
            <article key={section.id} id={section.id} className="scroll-mt-28 border-t border-stone pt-6">
              <p className="mono-label text-graphite">{section.label}</p>
              <h2 className="mt-2 font-display text-[26px] font-extrabold uppercase tracking-[-0.03em] text-ink md:text-[32px]">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-4 font-serif text-[16px] leading-[1.55] text-ink">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>

        <div className="border-t border-stone py-10">
          <Link href="/shop" className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-ink">
            Return to shop
          </Link>
        </div>
      </div>
    </section>
  );
}
