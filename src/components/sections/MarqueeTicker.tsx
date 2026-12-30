export default function MarqueeTicker() {
  const text = "USPCC CRUSHED STOCK • AIR-CUSHION FINISH • TRADITIONALLY CUT • LIMITED EDITION 2,500 • DESIGNED FOR CARDISTRY • ";
  return (
    <div className="relative z-20 overflow-hidden border-b border-ink/10 bg-paper py-3 text-graphite">
      <div className="marquee-track whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.14em]">
        <span>{text.repeat(6)}</span>
      </div>
    </div>
  );
}
