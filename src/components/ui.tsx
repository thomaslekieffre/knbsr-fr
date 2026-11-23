import type { ReactNode } from "react";
import { rankColor } from "@/lib/ranks";

/** Étiquette de poste inclinée (en coin de carte). */
export function PosTag({ pos, size = "md" }: { pos: string | null; size?: "sm" | "md" }) {
  return (
    <span
      className={`slant-tag absolute left-0 top-0 bg-navy font-black text-white ${size === "sm" ? "py-px pl-[5px] pr-2 text-[11px]" : "py-[3px] pl-[9px] pr-[14px] text-sm"}`}
      aria-label={`Position ${pos ?? "?"}`}
    >
      {pos ?? "?"}
    </span>
  );
}

/** Badge de rang rond (rang du compte de test). */
export function RankBadge({ rank, className = "h-8 w-8 text-lg" }: { rank: string; className?: string }) {
  return (
    <span
      className={`flex items-center justify-center rounded-full border-2 border-white font-black text-white ${className}`}
      style={{ background: rankColor(rank) }}
      aria-label={`Rang ${rank}`}
    >
      {rank}
    </span>
  );
}

type Tone = "neutral" | "ok" | "warn" | "info";
const TONES: Record<Tone, string> = {
  neutral: "bg-soft text-ink border-line",
  ok: "bg-[#e3f6ea] text-[#0f6a33] border-[#9fdcb5]",
  warn: "bg-[#fff1dc] text-[#8f4300] border-[#ffd29a]",
  info: "bg-[#e3eeff] text-[#14449b] border-[#b3cdf7]",
};
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border-2 px-2.5 py-0.5 text-xs font-black ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Panel({ title, aside, id, children, className = "" }: { title: ReactNode; aside?: ReactNode; id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`panel scroll-mt-24 ${className}`} aria-labelledby={id ? `${id}-h` : undefined}>
      <h2 id={id ? `${id}-h` : undefined} className="panel-head m-0">
        <span>{title}</span>
        {aside && <span className="text-[15px] not-italic">{aside}</span>}
      </h2>
      {children}
    </section>
  );
}

/** Encadré d'information / d'avertissement (role=note). */
export function Notice({ tone = "warn", title, children }: { tone?: "warn" | "info"; title: string; children?: ReactNode }) {
  const cls = tone === "warn" ? "bg-[#fff4e6] border-[#ffd9a8] text-[#5a3a12]" : "bg-[#eaf2ff] border-[#b9d2f8] text-[#1b3c7a]";
  const head = tone === "warn" ? "text-[#8f4300]" : "text-[#14449b]";
  return (
    <div role="note" className={`rounded-2xl border-[3px] p-4 ${cls}`}>
      <p className={`m-0 text-xs font-black uppercase tracking-wider ${head}`}>{title}</p>
      {children && <div className="mt-2 grid gap-2 text-sm leading-relaxed">{children}</div>}
    </div>
  );
}

export function Soon({ label }: { label: string }) {
  return <span className="text-sm font-bold text-muted">{label}</span>;
}
