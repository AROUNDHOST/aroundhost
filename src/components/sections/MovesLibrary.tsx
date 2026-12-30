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
    <section className="pt-[72px]">
      <header className="grid min-h-[300px] border-b border-ink/10 md:grid-cols-[1fr_auto] md:items-end md:p-10">
        <div className="p-6 md:p-0">
          <p className="technical-label text-graphite">AROUND // MOVES</p>
          <h1 className="page-title mt-12">Moves<br className="md:hidden" /> in motion.</h1>
        </div>
        <p className="max-w-xs p-6 font-mono text-[10px] uppercase leading-5 text-graphite md:p-0 md:text-right">
          Select a move. Drag the scene to orbit.
        </p>
      </header>

      <div className="grid lg:grid-cols-[1.4fr_0.6fr]">
        <div className="relative min-h-[420px] border-b border-ink/10 bg-carbon lg:min-h-[640px] lg:border-b-0 lg:border-r">
          <div className="absolute inset-0">
            <MovesCanvas moveIndex={selected} playing={playing} resetKey={resetKey} />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-5 text-paper">
            <p className="technical-label text-white/55">3D STUDY // {move.category}</p>
            <p className="technical-label text-white/55">DRAG TO ORBIT</p>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-paper md:p-8">
            <div>
              <p className="technical-label text-silver">{move.difficulty}</p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase md:text-5xl">{move.name}</h2>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPlaying((value) => !value)} className="flex h-12 w-12 items-center justify-center border border-white/25 text-paper transition-colors hover:bg-paper hover:text-carbon" aria-label={playing ? "Pause animation" : "Play animation"}>
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button type="button" onClick={() => { setResetKey((value) => value + 1); setPlaying(true); }} className="flex h-12 w-12 items-center justify-center border border-white/25 text-paper transition-colors hover:bg-paper hover:text-carbon" aria-label="Replay animation">
                <RotateCcw size={17} />
              </button>
            </div>
          </div>
        </div>

        <aside>
          <div className="border-b border-ink/10 p-6 md:p-8">
            <p className="technical-label text-graphite">SELECT A MOVE // 0{cardistryMoves.length}</p>
            <div className="mt-5">
              {cardistryMoves.map((item, index) => (
                <button type="button" key={item.id} onClick={() => { setSelected(index); setPlaying(true); }} className={`grid w-full grid-cols-[36px_1fr_auto] items-center border-t border-ink/10 py-4 text-left transition-opacity ${selected === index ? "opacity-100" : "opacity-45 hover:opacity-100"}`}>
                  <span className="font-mono text-[10px] text-graphite">0{index + 1}</span>
                  <span className="font-display text-lg font-bold uppercase">{item.name}</span>
                  <span className="technical-label text-graphite hidden sm:inline">{item.category}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="p-6 md:p-8">
            <p className="technical-label text-graphite">TECHNIQUE NOTES</p>
            <p className="mt-4 text-sm leading-6 text-graphite">{move.description}</p>
            <ol className="mt-6">
              {move.steps.map((step, index) => (
                <li key={step} className="grid grid-cols-[32px_1fr] border-t border-ink/10 py-4 text-sm leading-5">
                  <span className="font-mono text-[10px] text-graphite">0{index + 1}</span>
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
