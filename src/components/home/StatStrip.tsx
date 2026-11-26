"use client";
import { useT } from "@/i18n";
import type { HomeStats } from "@/lib/home";

/** Bande de 4 chiffres (2x2 sur mobile). */
export default function StatStrip({ stats }: { stats: HomeStats }) {
  const t = useT();
  const items = [
    { v: stats.players, l: t("home.stat.players") },
    { v: stats.events, l: t("home.stat.events") },
    { v: stats.skills, l: t("home.stat.skills") },
    { v: stats.nodes, l: t("home.stat.nodes") },
  ];
  return (
    <ul aria-label={t("home.stats.label")} className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:grid-cols-4">
      {items.map((s, i) => (
        <li key={s.l} style={{ "--d": `${200 + i * 90}ms` } as React.CSSProperties} className="pop-in flex flex-col gap-0.5 rounded-2xl border-[3px] border-white bg-white px-4 py-3.5 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-[18px] sm:py-4">
          <span className="text-4xl font-black italic leading-none text-blue sm:text-[40px]">{s.v ?? t("common.soon")}</span>
          <span className="text-[13px] font-extrabold text-muted sm:text-sm">{s.l}</span>
        </li>
      ))}
    </ul>
  );
}
