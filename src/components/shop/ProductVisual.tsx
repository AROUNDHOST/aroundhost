import { cn } from "@/lib/utils";

export type ProductVisualVariant = "single" | "half" | "full" | "back" | "fan";

function TuckFace({ back = false }: { back?: boolean }) {
  if (back) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-[3px] border border-paper/70 bg-ink">
        <div
          className="absolute inset-[5%] border border-silver/60"
          style={{
            background:
              "repeating-linear-gradient(45deg, transparent 0 9px, #a6a6a6 9px 11px)",
          }}
        />
        <div className="absolute left-1/2 top-1/2 flex h-[34%] w-[52%] -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border border-paper bg-carbon">
          <span className="-rotate-45 text-center font-display text-[clamp(5px,0.7vw,10px)] font-extrabold uppercase leading-tight tracking-[0.14em] text-paper">
            AROUND
            <br />
            Edition 01
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[3px] border border-ink bg-concrete p-[6%]">
      <div className="flex items-center bg-carbon px-[7%] py-[6%] text-paper">
        <span className="font-display text-[clamp(6px,0.9vw,12px)] font-extrabold uppercase leading-none tracking-[0.28em]">
          AROUND
        </span>
      </div>
      <div className="mt-[7%] h-[2px] w-full bg-silver" />
      <div className="mt-[7%] flex flex-1 flex-col justify-between border border-ink p-[7%]">
        <p className="font-editorial text-[clamp(6px,0.9vw,12px)] leading-tight text-ink">
          Kinetic geometry
        </p>
        <p className="font-ui text-[clamp(5px,0.6vw,8px)] uppercase leading-snug tracking-[0.06em] text-graphite">
          Crushed premium stock
          <br />
          Traditionally cut — Edition 01
        </p>
      </div>
      <p className="mt-[6%] font-mono text-[clamp(5px,0.6vw,8px)] uppercase tracking-[0.06em] text-graphite">
        Custom seal — 0001 of 2500
      </p>
    </div>
  );
}

function TuckBox({ back = false, className }: { back?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        "relative aspect-[0.714] w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
        className,
      )}
    >
      <TuckFace back={back} />
    </div>
  );
}

export default function ProductVisual({
  variant = "single",
  className,
}: {
  variant?: ProductVisualVariant;
  className?: string;
}) {
  if (variant === "single" || variant === "back") {
    return (
      <div
        className={cn(
          "group relative flex items-center justify-center overflow-hidden bg-carbon [perspective:1200px]",
          className,
        )}
      >
        <div className="relative h-[68%] w-auto aspect-[0.714] [transform-style:preserve-3d] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:[transform:rotateY(-16deg)_rotateX(6deg)]">
          <div className="absolute inset-0 translate-x-[12%] translate-y-[2%] rotate-[9deg] opacity-80">
            <TuckBox back />
          </div>
          <div className="absolute inset-0 -rotate-[5deg]">
            <TuckBox back={variant === "back"} />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "fan") {
    return (
      <div
        className={cn(
          "group relative flex items-end justify-center overflow-hidden bg-carbon [perspective:1200px]",
          className,
        )}
      >
        <div className="relative h-[64%] w-[76%] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:[transform:rotateX(8deg)]">
          {Array.from({ length: 13 }, (_, i) => {
            const angle = (i / 12 - 0.5) * 128;
            return (
              <div
                key={i}
                className="absolute bottom-0 left-1/2 aspect-[0.714] w-[34%] origin-bottom -translate-x-1/2 rounded-[3px] border border-ink bg-concrete transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)]"
                style={{ transform: `translateX(-50%) rotate(${angle}deg)` }}
              >
                <div className="m-[6%] h-[14%] bg-carbon" />
                <div className="mx-[6%] mt-[8%] h-[1px] bg-silver" />
                <div className="mx-[6%] mt-[8%] h-[62%] border border-ink" />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const count = variant === "half" ? 6 : 12;
  const cols = variant === "half" ? 3 : 4;

  return (
    <div
      className={cn(
        "group relative flex items-center justify-center overflow-hidden bg-carbon p-[10%] [perspective:1200px]",
        className,
      )}
    >
      <div
        className={cn(
          "w-full border border-paper/40 p-[4%] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:[transform:rotateY(-10deg)_rotateX(5deg)]",
          variant === "full" && "border-2 border-silver/60",
        )}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: variant === "half" ? "6%" : "4%",
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <TuckBox
            key={i}
            className={variant === "half" ? (i % 2 === 0 ? "-rotate-2" : "rotate-2") : undefined}
          />
        ))}
      </div>
    </div>
  );
}
