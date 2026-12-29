const motions = [
  ["01", "ONE-HANDED CUTS", "CUBIC / 180°"],
  ["02", "GIANT FANS & SPREADS", "RADIUS / 32°"],
  ["03", "AERIAL SPRINGS", "VECTOR / 9 CARDS"],
  ["04", "ISOLATIONS", "CONTROL / 0.02 SEC"],
];

export default function MotionGallery() {
  return (
    <section className="border-b border-ink/10">
      <div className="grid border-b border-ink/10 md:grid-cols-2">
        <h2 className="section-title p-6 md:p-10">KINETIC<br />MOVEMENTS</h2>
        <p className="max-w-md self-end p-6 text-sm leading-6 text-graphite md:p-10">Built to articulate clean cuts, wide fans and controlled aerial shapes.</p>
      </div>
      <div className="grid md:grid-cols-4">
        {motions.map((motion, index) => (
          <article key={motion[0]} className="motion-card group relative aspect-[3/4] overflow-hidden border-b border-ink/10 md:border-b-0 md:border-r md:last:border-r-0">
            <div className="motion-lines absolute inset-0" />
            <div className="motion-deck absolute left-1/2 top-1/2 h-[52%] w-[36%] -translate-x-1/2 -translate-y-1/2" style={{ transform: `translate(-50%, -50%) rotate(${index * 8 - 12}deg)` }}>
              {Array.from({ length: 7 }).map((_, card) => <i key={card} style={{ transform: `translateY(${card * -2}px) rotate(${card * (index === 1 ? 8 : 3)}deg)` }} />)}
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <p className="technical-label">{motion[0]} // {motion[2]}</p>
              <h3 className="mt-3 font-display text-xl font-bold">{motion[1]}</h3>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
