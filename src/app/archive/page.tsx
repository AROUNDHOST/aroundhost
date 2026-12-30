import { archive } from "@/data/products";

export default function ArchivePage() {
  return (
    <section className="pt-[72px]">
      <div className="flex min-h-64 flex-col justify-between border-b border-ink/10 p-6 md:p-10">
        <p className="technical-label text-graphite">AROUND // ARCHIVE</p>
        <h1 className="page-title">Archive</h1>
      </div>
      <div>
        {archive.map((item, index) => (
          <article key={item.name} className="grid min-h-72 border-b border-ink/10 md:grid-cols-[240px_1fr]">
            <div className="flex items-center justify-center border-b border-ink/10 p-8 md:border-b-0 md:border-r" style={{ background: item.color }}>
              <div className="h-48 w-32 rotate-6 border border-ink/30 bg-paper" />
            </div>
            <div className="flex flex-col justify-between p-6 md:p-10">
              <div className="flex justify-between">
                <p className="technical-label text-graphite">0{index}</p>
                <p className="technical-label text-graphite">SOLD OUT</p>
              </div>
              <div>
                <h2 className="font-display text-4xl font-bold md:text-6xl">{item.name}</h2>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-graphite">{item.year} — {item.run}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
