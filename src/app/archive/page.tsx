import Link from "next/link";
import type { Metadata } from "next";
import { archiveItems } from "@/data/products";
import { assetUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Archive — Past & Future Editions",
  description: "AROUND past editions, prototypes and upcoming releases from the Milano studio.",
};

function StatusBadge({ status }: { status: "Available" | "Sold out" | "Upcoming" }) {
  const cls =
    status === "Available"
      ? "border-carbon bg-carbon text-paper"
      : status === "Sold out"
        ? "border-graphite bg-paper text-graphite"
        : "border-ink bg-concrete text-ink";
  return (
    <span className={`inline-flex rounded-full border px-3 py-1.5 font-mono text-[12px] font-medium uppercase tracking-[0.06em] ${cls}`}>
      {status}
    </span>
  );
}

export default function ArchivePage() {
  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <header className="flex min-h-56 flex-col justify-between gap-8 border-b border-stone py-12 md:flex-row md:items-end">
          <div>
            <p className="mono-label text-graphite">AROUND // 2023 — 2027</p>
            <h1 className="page-title mt-4">Archive</h1>
          </div>
          <p className="max-w-md font-serif text-[17px] leading-[1.5] text-graphite">
            Past editions, studio prototypes and what is still on the press for the next release.
          </p>
        </header>

        <div className="grid gap-6 py-12">
          {archiveItems.map((item) => {
            const card = (
              <article className="card-surface grid overflow-hidden md:grid-cols-[300px_1fr_auto]">
                <div className="border-b border-stone bg-concrete md:border-b-0 md:border-r">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetUrl(item.image)} alt={`${item.name} tuck box`} loading="lazy" className="aspect-square h-full w-full object-cover" />
                </div>
                <div className="flex flex-col justify-center gap-3 p-6 md:p-10">
                  <p className="mono-label text-graphite">{item.year} // {item.run}</p>
                  <h2 className="font-display text-[28px] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-ink md:text-[42px]">
                    {item.name}
                  </h2>
                  <p className="max-w-xl font-serif text-[16px] leading-[1.5] text-ink">{item.note}</p>
                </div>
                <div className="flex items-center gap-5 border-t border-stone p-6 md:flex-col md:items-end md:justify-center md:border-l md:border-t-0 md:px-8">
                  <StatusBadge status={item.status} />
                  {item.slug && (
                    <span className="editorial-link font-ui text-[12px] font-semibold uppercase tracking-[0.06em] text-ink">
                      Acquire deck
                    </span>
                  )}
                </div>
              </article>
            );

            return item.slug ? (
              <Link key={item.name} href={`/product/${item.slug}`} className="block rounded-[20px] transition-transform duration-300 hover:-translate-y-0.5">
                {card}
              </Link>
            ) : (
              <div key={item.name}>{card}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
