import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { archive } from "@/data/products";

export default function ArchivePreview() {
  return (
    <section className="border-b border-ink/10">
      <div className="flex items-end justify-between p-6 md:p-10">
        <div><p className="technical-label">MUSEUM // ARCHIVE</p><h2 className="section-title mt-3">Past objects</h2></div>
        <Link href="/archive" className="hidden items-center gap-3 border-b border-ink pb-2 text-xs font-bold uppercase md:flex">View archive <ArrowUpRight size={15} /></Link>
      </div>
      <div className="grid border-t border-ink/10 md:grid-cols-3">
        {archive.map((item) => (
          <article key={item.name} className="archive-card border-b border-ink/10 p-5 md:border-b-0 md:border-r md:last:border-r-0">
            <div className="relative aspect-[4/3] overflow-hidden" style={{ background: item.color }}>
              <div className="absolute left-1/2 top-1/2 h-[70%] w-[46%] -translate-x-1/2 -translate-y-1/2 rotate-6 border border-ink/40 bg-paper p-4 shadow-xl">
                <div className="h-full border border-ink/30"><p className="mt-8 text-center font-mono text-[8px]">AROUND</p></div>
              </div>
            </div>
            <div className="mt-5 flex items-end justify-between">
              <div><h3 className="font-display text-lg font-bold">{item.name}</h3><p className="mt-2 font-mono text-[9px] text-graphite">{item.year} // {item.run}</p></div>
              <span className="technical-label text-signal">SOLD OUT</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
