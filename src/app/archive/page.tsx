import { archive } from "@/data/products";

export default function ArchivePage() {
  return (
    <section className="bg-concrete pb-24 pt-[72px]">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div className="flex min-h-64 items-end border-b border-stone pb-8">
          <h1 className="page-title">Archive</h1>
        </div>
        <div className="grid gap-6 py-12">
          {archive.map((item) => (
            <article key={item.name} className="card-surface grid overflow-hidden md:grid-cols-[240px_1fr]">
              <div className="flex min-h-56 items-center justify-center border-b border-stone p-8 md:border-b-0 md:border-r" style={{ background: item.color }}>
                <div className="h-48 w-32 rotate-6 border border-ink/30 bg-paper" />
              </div>
              <div className="flex flex-col justify-center gap-4 p-8 md:p-10">
                <h2 className="subheading-serif">{item.name}</h2>
                <p className="caption-sans text-graphite">{item.year} — {item.run}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
