"use client";
import Link from "next/link";
import { useT, useTr } from "@/i18n";
import { PosTag, RankBadge } from "@/components/ui";
import Portrait from "./Portrait";
import type { Player } from "@/lib/types";

export type CardPlayer = Pick<Player, "slug" | "name" | "position" | "school" | "tags" | "title" | "special" | "hasPortrait"> & {
  owned?: boolean; rank?: string; level?: number; score?: number; talentPct?: number;
};

export default function PlayerCard({ p, priority }: { p: CardPlayer; priority?: boolean }) {
  const tr = useTr();
  const t = useT();
  const sub = p.owned
    ? [p.level != null ? `${tr("Niv.", "Lv.")} ${p.level}` : null, p.talentPct != null ? `Talent ${p.talentPct}%` : null].filter(Boolean).join(" · ") || p.school || t("common.soon")
    : p.owned === false ? tr("Non possédé", "Not owned") : p.school ?? t("common.soon");
  return (
    <Link
      href={`/players/${p.slug}`}
      className="card flex flex-col overflow-hidden rounded-[14px] bg-white shadow-[0_6px_14px_rgba(20,50,110,.2)]"
      style={{ border: `4px solid ${p.owned === false ? "var(--green-bright)" : "#fff"}` }}
    >
      <div className="relative aspect-[288/340] overflow-hidden bg-slate">
        <Portrait player={p} sizes="(max-width:640px) 45vw, (max-width:1024px) 22vw, 170px" priority={priority} />
        <PosTag pos={p.position} />
        {p.owned && p.rank && <span className="absolute right-[7px] top-[7px]"><RankBadge rank={p.rank} /></span>}
        {p.special && <span className="absolute right-[7px] top-[7px] rounded-full bg-amber px-2.5 py-[3px] text-[11px] font-black text-[#4a3000]">{tr("SPÉCIAL", "SPECIAL")}</span>}
      </div>
      <div className="flex flex-col gap-0.5 bg-white px-2.5 pb-2.5 pt-2">
        <span className="text-[15px] font-black leading-tight">{p.name}</span>
        <span className="text-xs font-bold text-muted">{sub}</span>
      </div>
    </Link>
  );
}
