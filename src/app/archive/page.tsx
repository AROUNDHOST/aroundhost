import Link from "next/link";
import { archive } from "@/data/products";

export default function ArchivePage() {
  const past = archive.filter((item) => item.status !== "Upcoming");
  const future = archive.filter((item) => item.status === "Upcoming");

  return (
    <section className="pt-[72px]">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <header className="flex min-h-64 flex-col justify-between gap-8 border-b border-stone pb-8 md:flex-row md:items-end">
          <h1 className="page-title">Archive</h1>
          <p className="max-w-sm font-editorial text-[18px] leading-[1.4] text-graphite">
            Past editions, test prints and what is still in the studio for the next release.
          </p>
        </header>

        <div className="py-10">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">Editions // 2022 — present</p>
          <div className="mt-6 grid gap-6">
            {past.map((item) => (
              <article key={item.name} className="card-surface grid overflow-hidden md:grid-cols-[240px_1fr_auto]">
                <div className="flex min-h-52 items-center justify-center border-b border-stone p-8 md:border-b-0 md:border-r" style={{ background: item.color }}>
                  <div className="h-44 w-32 rotate-6 border border-ink/40 bg-paper shadow-xl" />
                </div>
                <div className="flex flex-col justify-center gap-3 p-8 md:p-10">
                  <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em] md:text-5xl">{item.name}</h2>
                  <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">{item.year} — {item.run}</p>
                </div>
                <div className="flex items-center gap-4 border-t border-stone p-6 md:border-l md:border-t-0 md:px-8">
                  <span
                    className={`border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] ${
                      item.status === "Available" ? "border-ink bg-carbon text-paper" : "border-stone text-graphite"
                    }`}
                  >
                    {item.status}
                  </span>
                  {item.status === "Available" && (
                    <Link href="/product/edition-01" className="editorial-link font-ui text-[12px] font-medium uppercase tracking-[0.06em]">
                      Acquire
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="border-t border-stone py-10">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">Next // in development</p>
          <div className="mt-6 grid gap-6">
            {future.map((item) => (
              <article key={item.name} className="card-surface grid overflow-hidden md:grid-cols-[240px_1fr_auto]">
                <div className="flex min-h-52 items-center justify-center border-b border-stone p-8 md:border-b-0 md:border-r" style={{ background: item.color }}>
                  <div className="h-44 w-32 -rotate-6 border border-ink/40 bg-carbon" />
                </div>
                <div className="flex flex-col justify-center gap-3 p-8 md:p-10">
                  <h2 className="font-display text-3xl font-extrabold uppercase tracking-[-0.04em] md:text-5xl">{item.name}</h2>
                  <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-graphite">{item.year} — {item.run}</p>
                </div>
                <div className="flex items-center border-t border-stone p-6 md:border-l md:border-t-0 md:px-8">
                  <span className="border border-stone px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
                    {item.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
