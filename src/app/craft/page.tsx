export default function CraftPage() {
  const specs = [
    ["STOCK", "Triple-Layered Crushed Bee", "0.28 mm"],
    ["FINISH", "Linen Air-Cushion", "Coating 4.1"],
    ["CUT", "Traditional Diamond-Blade", "Smooth Faro Edge"],
    ["SNAP", "Controlled Elastic Return", "Index 92"],
  ];
  return (
    <section className="pt-[72px]">
      <div className="min-h-[520px] bg-carbon p-6 text-paper md:p-10">
        <p className="technical-label text-white/50">LABORATORY // SPEC SHEET</p>
        <h1 className="mt-32 max-w-5xl font-display text-6xl font-bold uppercase leading-[0.88] tracking-[-0.05em] md:text-8xl">Physics of a perfect fan.</h1>
      </div>
      <div>
        {specs.map((spec, index) => (
          <article key={spec[0]} className="grid border-b border-ink/10 md:grid-cols-[100px_1fr_1fr]">
            <p className="border-b border-ink/10 p-6 font-mono text-xs text-signal md:border-b-0 md:border-r">0{index + 1}</p>
            <h2 className="border-b border-ink/10 p-6 font-display text-2xl font-bold md:border-b-0 md:border-r">{spec[0]} // {spec[1]}</h2>
            <p className="p-6 font-mono text-xs">{spec[2]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
