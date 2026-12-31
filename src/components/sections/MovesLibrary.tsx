"use client";

import dynamic from "next/dynamic";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { cardistryMoves } from "@/data/moves";

const MovesCanvas = dynamic(() => import("@/components/three/MovesCanvas"), {
  ssr: false,
  loading: () => <div className="h-full min-h-[360px] animate-pulse bg-carbon" />,
});

export default function MovesLibrary() {
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const move = cardistryMoves[selected];

  return (
    <section className="bg-paper pt-[120px]">
      <header className="mx-auto grid min-h-[280px] max-w-[1200px] border-b border-stone px-6 pb-10 md:grid-cols-[1fr_auto] md:items-end md:px-10">
        <div>
          <h1 className="page-title text-ink">Moves<br className="md:hidden" /> in motion.</h1>
        </div>
        <p className="max-w-xs text-[16px] leading-[1.5] text-graphite md:text-right">
          Select a move. Drag the scene to orbit.
        </p>
      </header>

      <div className="mx-auto max-w-[1200px] p-4 md:p-6 lg:grid lg:grid-cols-[1.4fr_0.6fr] lg:gap-6">
        <div className="card-diagram relative min-h-[420px] overflow-hidden !bg-carbon lg:min-h-[640px]">
          <div className="absolute inset-0">
            <MovesCanvas moveIndex={selected} playing={playing} resetKey={resetKey} />
          </div>
          <div className="frosted-card-dark on-dark absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 rounded-2xl p-4 text-paper md:inset-x-6 md:bottom-6 md:p-6">
            <div>
              <p className="caption-sans text-silver">{move.difficulty}</p>
              <h2 className="heading-sm mt-1 text-paper">{move.name}</h2>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPlaying((value) => !value)} className="btn-outline on-dark h-10 w-10 justify-center" aria-label={playing ? "Pause animation" : "Play animation"}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button type="button" onClick={() => { setResetKey((value) => value + 1); setPlaying(true); }} className="btn-outline on-dark h-10 w-10 justify-center" aria-label="Replay animation">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>

        <aside className="card-surface mt-6 lg:mt-0">
          <div className="p-4 md:p-6">
            {cardistryMoves.map((item, index) => (
              <button type="button" key={item.id} onClick={() => { setSelected(index); setPlaying(true); }} className={`grid w-full grid-cols-[36px_1fr] items-center gap-2 border-b border-stone py-3 text-left transition-opacity last:border-b-0 ${selected === index ? "opacity-100" : "opacity-50 hover:opacity-100"}`}>
                <span className="caption-sans text-graphite">0{index + 1}</span>
                <span className="font-sans text-[18px] font-medium leading-[1.3] tracking-[-0.01em] text-ink">{item.name}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-stone p-4 md:p-6">
            <p className="text-[16px] leading-[1.5] text-graphite">{move.description}</p>
            <ol className="mt-6">
              {move.steps.map((step, index) => (
                <li key={step} className="grid grid-cols-[32px_1fr] gap-2 border-t border-stone py-3 text-[16px] leading-[1.5]">
                  <span className="caption-sans text-graphite">0{index + 1}</span>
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
