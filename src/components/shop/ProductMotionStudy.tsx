"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

const CARD_COUNT = 52;
const DURATION = 6;

export default function ProductMotionStudy() {
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const elapsedRef = useRef(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastLabel = "";

    const render = (now: number) => {
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing && !reduced) elapsedRef.current = (elapsedRef.current + delta) % DURATION;
      const t = reduced ? DURATION * 0.72 : elapsedRef.current;
      // Open over 0-40%, hold 40-82%, close 82-100%
      const fan = t < DURATION * 0.4
        ? t / (DURATION * 0.4)
        : t < DURATION * 0.82
          ? 1
          : 1 - (t - DURATION * 0.82) / (DURATION * 0.18);

      cardsRef.current.forEach((node, i) => {
        if (!node) return;
        const norm = (i / (CARD_COUNT - 1)) * 2 - 1;
        const angle = norm * 64 * fan;
        node.style.transform = `translateX(-50%) rotate(${angle.toFixed(2)}deg) translateY(${(Math.abs(norm) * 8 * fan).toFixed(1)}px)`;
        node.style.zIndex = String(i + 1);
      });

      const progress = t / DURATION;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      const label = `00:0${Math.floor(t)} / 00:06`;
      if (timeRef.current && timeRef.current.textContent !== label) {
        lastLabel = label;
        timeRef.current.textContent = lastLabel;
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced]);

  return (
    <div className="overflow-hidden rounded-[24px] border border-stone bg-carbon text-paper">
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-3">
        <p className="font-mono text-[12px] uppercase tracking-[0.08em]">Motion study // 128° fan</p>
        <span ref={timeRef} className="font-mono text-[12px] text-silver">00:00 / 00:06</span>
      </div>
      <div className="relative flex h-[320px] items-end justify-center overflow-hidden bg-carbon sm:h-[380px]">
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ background: "radial-gradient(circle at 50% 85%, #484848 0%, #0a0a0a 65%)" }} />
        <div className="relative h-[76%] w-[80%]">
          {Array.from({ length: CARD_COUNT }, (_, i) => (
            <div
              key={i}
              ref={(node) => { cardsRef.current[i] = node; }}
              className="absolute bottom-0 left-1/2 aspect-[0.714] w-[29%] origin-[50%_118%] rounded-[3px] border border-paper/70 bg-concrete shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
              style={{ transform: "translateX(-50%) rotate(0deg)" }}
            >
              <div className="m-[8%] h-full w-[84%] border border-ink/60" style={{ background: "repeating-linear-gradient(45deg, transparent 0 9px, #171717 9px 12px)" }} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4 px-5 py-4">
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/40 text-paper transition-colors hover:bg-paper hover:text-carbon"
          aria-label={playing ? "Pause motion study" : "Play motion study"}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          type="button"
          onClick={() => { elapsedRef.current = 0; setPlaying(true); }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/40 text-paper transition-colors hover:bg-paper hover:text-carbon"
          aria-label="Replay motion study"
        >
          <RotateCcw size={16} />
        </button>
        <div className="h-[2px] flex-1 overflow-hidden bg-white/25">
          <div ref={barRef} className="h-full w-full origin-left bg-paper" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </div>
  );
}
