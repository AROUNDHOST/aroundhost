"use client";

import { useRef, useState } from "react";
import { MOVE_FAMILIES, cardistryMoves, type MoveFamily, type MoveLevel } from "@/data/moves";
import { assetUrl } from "@/lib/utils";

const LEVELS: ("All" | MoveLevel)[] = ["All", "Foundation", "Intermediate", "Advanced"];

export default function MovesLibrary() {
  const [family, setFamily] = useState<"All" | MoveFamily>("All");
  const [level, setLevel] = useState<"All" | MoveLevel>("All");
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const seekTo = (id: string, time: number) => {
    const video = videoRefs.current[id];
    if (!video) return;
    const target = Math.min(Math.max(0, time), Math.max(0, (video.duration || 6) - 0.05));
    video.currentTime = target;
    const playPromise = video.play();
    if (playPromise) playPromise.catch(() => undefined);
  };

  const familiesToShow = family === "All" ? MOVE_FAMILIES : [family];

  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <header className="grid gap-8 border-b border-stone py-12 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="mono-label text-graphite">AROUND // Motion tutorials</p>
            <h1 className="page-title mt-4">Moves in motion.</h1>
            <p className="mt-6 max-w-xl font-serif text-[17px] leading-[1.5] text-graphite">
              Video tutorials by level — fans, packet cuts and isolations. Jump to chapters and practise with Edition 01.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by family">
              {(["All", ...MOVE_FAMILIES] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={family === item}
                  onClick={() => setFamily(item)}
                  className={`h-10 rounded-full border px-4 font-ui text-[12px] font-semibold uppercase tracking-[0.06em] ${
                    family === item ? "border-carbon bg-carbon text-paper" : "border-graphite text-ink hover:bg-concrete"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by level">
              {LEVELS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={level === item}
                  onClick={() => setLevel(item)}
                  className={`h-9 rounded-full border px-4 font-mono text-[12px] uppercase tracking-[0.05em] ${
                    level === item ? "border-ink bg-concrete text-ink" : "border-stone text-graphite hover:text-ink"
                  }`}
                >
                  {item === "All" ? "All levels" : item}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="py-12">
          {familiesToShow.map((fam) => {
            const list = cardistryMoves.filter(
              (m) => m.family === fam && (level === "All" || m.level === level),
            );
            if (list.length === 0) return null;

            return (
              <section key={fam} aria-labelledby={`family-${fam.replace(/\s+/g, "-")}`} className="mb-16 last:mb-0">
                <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3 border-b border-stone pb-4">
                  <h2 id={`family-${fam.replace(/\s+/g, "-")}`} className="section-title text-[28px] md:text-[40px]">
                    {fam}
                  </h2>
                  <p className="mono-label text-graphite">{list.length} {list.length === 1 ? "tutorial" : "tutorials"}</p>
                </div>

                <div className="grid gap-8 lg:grid-cols-2">
                  {list.map((move) => (
                    <article key={move.id} className="card-surface scroll-mt-28 overflow-hidden" id={move.id}>
                      <div className="relative bg-concrete">
                        <video
                          ref={(el) => {
                            videoRefs.current[move.id] = el;
                          }}
                          controls
                          loop
                          muted
                          playsInline
                          preload="metadata"
                          poster={assetUrl(move.poster)}
                          src={assetUrl(move.video)}
                          aria-label={`${move.name} tutorial video`}
                          data-move-video={move.id}
                          className="aspect-video w-full object-cover"
                        />
                      </div>

                      <div className="p-6 md:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="mono-label text-graphite">
                            {move.family} // Level {move.levelNumber}
                          </p>
                          <span className="rounded-full border border-ink px-3 py-1 font-mono text-[12px] uppercase tracking-[0.05em] text-ink">
                            {move.level}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-[28px] font-extrabold uppercase leading-[1] tracking-[-0.035em] text-ink md:text-[36px]">
                          {move.name}
                        </h3>
                        <p className="mt-4 font-serif text-[16px] leading-[1.5] text-ink">{move.description}</p>

                        <div className="mt-6">
                          <p className="mono-label text-graphite">Chapters</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {move.chapters.map((chapter) => (
                              <button
                                key={chapter.label}
                                type="button"
                                onClick={() => seekTo(move.id, chapter.time)}
                                className="group rounded-lg border border-graphite px-3 py-2 font-ui text-[12px] font-medium uppercase tracking-[0.04em] text-ink transition-colors hover:border-carbon hover:bg-carbon hover:text-paper"
                              >
                                <span className="mr-2 font-mono text-graphite group-hover:text-ash">{chapter.time.toFixed(1)}s</span>
                                {chapter.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <ol className="mt-6">
                          {move.steps.map((step, index) => (
                            <li key={step} className="grid grid-cols-[32px_1fr] border-t border-stone py-3.5 font-serif text-[15px] leading-[1.45] text-ink">
                              <span className="font-mono text-[12px] text-graphite">0{index + 1}</span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
