"use client";

import dynamic from "next/dynamic";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { cardistryMoves } from "@/data/moves";

const MovesCanvas = dynamic(() => import("@/components/three/MovesCanvas"), {
  ssr: false,
  loading: () => <div className="h-full min-h-[360px] animate-pulse bg-carbon" />,
});

const GROUPS = [
  { label: "Fans & aerials", level: "Foundation → Intermediate", indices: [0, 2] },
  { label: "Packet cuts", level: "Intermediate", indices: [1] },
  { label: "Isolations", level: "Advanced", indices: [3] },
];

export default function MovesLibrary() {
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const move = cardistryMoves[selected];

  return (
    <section className="pt-[72px]">
      <header className="mx-auto grid min-h-[300px] max-w-[1280px] border-b border-stone px-6 pb-10 md:grid-cols-[1fr_auto] md:items-end md:px-10">
        <div className="pt-8 md:pt-0">
          <h1 className="page-title">Moves<br className="md:hidden" /> in motion.</h1>
        </div>
        <p className="max-w-xs font-editorial text-[18px] leading-[1.4] text-graphite md:text-right">
          Motion tutorials by level. Select a move, drag the scene to orbit.
        </p>
      </header>

      <div className="grid lg:grid-cols-[1.4fr_0.6fr]">
        <div className="relative min-h-[420px] border-b border-stone bg-carbon lg:min-h-[640px] lg:border-b-0 lg:border-r">
          <div className="absolute inset-0">
            <MovesCanvas moveIndex={selected} playing={playing} resetKey={resetKey} />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-paper md:p-8">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-silver">
                {move.difficulty} // {move.category} tutorial
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold uppercase md:text-5xl">{move.name}</h2>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setPlaying((value) => !value)} className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/40 font-ui text-paper transition-colors hover:bg-paper hover:text-carbon" aria-label={playing ? "Pause animation" : "Play animation"}>
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button type="button" onClick={() => { setResetKey((value) => value + 1); setPlaying(true); }} className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/40 font-ui text-paper transition-colors hover:bg-paper hover:text-carbon" aria-label="Replay animation">
                <RotateCcw size={17} />
              </button>
            </div>
          </div>
        </div>

        <aside className="mx-auto w-full max-w-[1280px]">
          <div className="border-b border-stone p-6 md:p-8">
            {GROUPS.map((group) => (
              <div key={group.label} className="mb-6 last:mb-0">
                <div className="flex items-baseline justify-between gap-3 border-b border-stone pb-2">
                  <p className="font-display text-sm font-extrabold uppercase tracking-[0.04em]">{group.label}</p>
                  <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">{group.level}</p>
                </div>
                {group.indices.map((index) => {
                  const item = cardistryMoves[index];
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => { setSelected(index); setPlaying(true); setResetKey((value) => value + 1); }}
                      aria-pressed={selected === index}
                      className={`grid w-full grid-cols-[36px_1fr] items-center border-t border-stone py-4 text-left transition-opacity ${
                        selected === index ? "opacity-100" : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      <span className="font-mono text-[12px] text-graphite">0{index + 1}</span>
                      <span className="font-display text-lg font-extrabold uppercase">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="p-6 md:p-8">
            <p className="font-editorial text-[18px] leading-[1.4] text-graphite">{move.description}</p>
            <ol className="mt-6">
              {move.steps.map((step, index) => (
                <li key={step} className="grid grid-cols-[32px_1fr] border-t border-stone py-4 font-editorial text-[16px] leading-[1.4]">
                  <span className="font-mono text-[12px] text-graphite">0{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
