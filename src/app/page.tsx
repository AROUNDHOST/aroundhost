import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import HomeDeckJourney from "@/components/home/HomeDeckJourney";
import HeroSection from "@/components/sections/HeroSection";
import UnboxSection from "@/components/sections/UnboxSection";
import AnatomySection from "@/components/sections/AnatomySection";
import DropShowcase from "@/components/sections/DropShowcase";
import { cardistryMoves, type CardistryMove, type MoveFamily } from "@/data/moves";
import { assetUrl } from "@/lib/utils";

function MovesPreview() {
  const families: MoveFamily[] = ["Fans", "Packet cuts", "Isolations"];
  const featured = families
    .map((family) => cardistryMoves.find((m) => m.family === family))
    .filter((m): m is CardistryMove => Boolean(m));

  return (
    <section className="relative z-20 border-t border-stone bg-concrete py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mono-label text-graphite">Moves // Cardistry index</p>
            <h2 className="section-title mt-4 text-ink">MADE TO BE MOVED.</h2>
            <p className="mt-4 max-w-xl font-serif text-[17px] leading-[1.55] text-ink">
              Video tutorials by family and level — fans, packet cuts and isolations choreographed around Edition 01.
            </p>
          </div>

          <Link href="/moves" className="btn-primary h-12 self-start px-5 md:self-auto">
            <span>Explore all moves</span>
            <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((move) => (
            <Link
              key={move.id}
              href="/moves"
              className="group card-surface overflow-hidden transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative aspect-video w-full overflow-hidden border-b border-stone bg-carbon">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={assetUrl(move.poster)}
                  alt={`${move.name} tutorial poster`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-paper text-carbon">
                  <Play size={14} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
                </span>
                <span className="absolute left-3 top-3 rounded-full bg-carbon px-3 py-1 font-mono text-[12px] uppercase tracking-[0.06em] text-paper">
                  {move.family}
                </span>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
                  <span>Level {move.levelNumber}</span>
                  <span>{move.level}</span>
                </div>
                <h3 className="mt-2 font-display text-[22px] font-bold uppercase leading-tight tracking-[-0.03em] text-ink">
                  {move.name}
                </h3>
                <p className="mt-2 line-clamp-2 font-serif text-[15px] leading-[1.5] text-ink">
                  {move.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <div className="relative">
        <HomeDeckJourney>
          <HeroSection />
          <UnboxSection />
        </HomeDeckJourney>
      </div>
      <AnatomySection />
      <DropShowcase />
      <MovesPreview />
    </>
  );
}
