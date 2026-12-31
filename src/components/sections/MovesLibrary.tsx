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
    <section className="bg-concrete pt-[72px]">
      <header className="mx-auto grid min-h-[300px] max-w-[1280px] border-b border-stone px-6 pb-10 md:grid-cols-[1fr_auto] md:items-end md:px-10">
        <div className="pt-8 md:pt-0">
          <h1 className="page-title">Moves<br className="md:hidden" /> in motion.</h1>
        </div>
        <p className="max-w-xs text-[20px] leading-[1.4] text-graphite md:text-right">
          Select a move. Drag the scene to orbit.
        </p>
      </header>

      <div className="grid lg:grid-cols-[1.4fr_0.6fr]">
        <div className="relative min-h-[420px] border-b border-stone bg-carbon lg:min-h-[640px] lg:border-b-0 lg:border-r">
          <div className="absolute inset-0">
            <MovesCanvas moveIndex={selected} playing={playing} resetKey={resetKey} />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-paper md:p-8">
            <div>
              <p className="caption-sans text-silver">{move.difficulty}</p>
              <h2 className="subheading-serif mt-2">{move.name}</h2>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPlaying((value) => !value)} className="btn-outline h-12 w-12 justify-center border-silver text-paper hover:bg-paper hover:text-carbon" aria-label={playing ? "Pause animation" : "Play animation"}>
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button type="button" onClick={() => { setResetKey((value) => value + 1); setPlaying(true); }} className="btn-outline h-12 w-12 justify-center border-silver text-paper hover:bg-paper hover:text-carbon" aria-label="Replay animation">
                <RotateCcw size={17} />
              </button>
            </div>
          </div>
        </div>

        <aside className="mx-auto w-full max-w-[1280px] bg-concrete">
          <div className="border-b border-stone p-6 md:p-8">
            <div>
              {cardistryMoves.map((item, index) => (
                <button type="button" key={item.id} onClick={() => { setSelected(index); setPlaying(true); }} className={`grid w-full grid-cols-[36px_1fr] items-center border-t border-stone py-4 text-left transition-opacity ${selected === index ? "opacity-100" : "opacity-45 hover:opacity-100"}`}>
                  <span className="caption-sans text-graphite">0{index + 1}</span>
                  <span className="font-sans text-[18px] font-semibold leading-[1.3] tracking-[-0.005em]">{item.name}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="p-6 md:p-8">
            <p className="text-[20px] leading-[1.4] text-graphite">{move.description}</p>
            <ol className="mt-6">
              {move.steps.map((step, index) => (
                <li key={step} className="grid grid-cols-[32px_1fr] border-t border-stone py-4 text-[18px] leading-[1.4]">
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
