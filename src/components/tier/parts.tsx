"use client";
import Image from "next/image";
import type { DragEvent, ReactNode } from "react";
import { useTr } from "@/i18n";
import { PosTag } from "@/components/ui";
import { shortName } from "@/lib/home";
import { TIERS, type Tier } from "@/lib/types";
import type { TierSlugs } from "@/lib/tierScope";

export type TierPlayer = { slug: string; name: string; school?: string; position: string | null; hasPortrait?: boolean };

export const TIER_BG: Record<string, string> = {
  S: "linear-gradient(#e8770a,#c85a00)", A: "linear-gradient(#e5565b,#c63238)", B: "linear-gradient(#a05be0,#7f37c4)",
  C: "linear-gradient(#2796d6,#146fa6)", D: "linear-gradient(#32b366,#1a8546)", unranked: "linear-gradient(#6b7794,#4f5c79)",
};

/** Vignette de joueur (portrait, poste, nom court). Bouton si `onClick`, sinon simple affichage. */
export function PlayerTile({ player, selected, onClick, draggable, onDragStart, label }: {
  player: TierPlayer; selected?: boolean; onClick?: () => void; draggable?: boolean; onDragStart?: (e: DragEvent) => void; label?: string;
}) {
  const cls = "relative block w-[84px] overflow-hidden rounded-[10px] border-[3px] bg-slate text-left sm:w-24";
  const style = { borderColor: selected ? "var(--orange-bright)" : "#fff", outline: selected ? "2px solid var(--orange)" : undefined };
  const inner: ReactNode = (
    <>
      {player.hasPortrait ? <Image src={`/portraits/${player.slug}.jpg`} alt="" width={288} height={370} sizes="96px" draggable={false} className="block aspect-[288/340] w-full object-cover" /> : <span className="block aspect-[288/340]" />}
      <PosTag pos={player.position} size="sm" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[rgba(10,16,36,.95)] px-[3px] pb-[3px] pt-3 text-center text-[11px] font-extrabold leading-[1.1] text-white">{shortName(player.name)}</span>
    </>
  );
  if (!onClick) return <span className={cls} style={style} role="img" aria-label={player.name}>{inner}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} aria-label={label ?? player.name} draggable={draggable} onDragStart={onDragStart} className={`${cls} ${draggable ? "cursor-grab" : ""}`} style={style}>
      {inner}
    </button>
  );
}

/** Étiquette de rang inclinée (colonne de gauche d'une ligne de tier list). */
export function TierLabel({ k }: { k: string }) {
  const tr = useTr();
  return (
    <div className="flex w-[84px] shrink-0 items-center justify-center sm:w-[110px]" style={{ background: TIER_BG[k], clipPath: "polygon(0 0,100% 0,86% 100%,0 100%)" }}>
      {k === "unranked"
        ? <span className="px-2 text-center text-sm font-black italic leading-tight text-white">{tr("Non classés", "Unranked")}</span>
        : <span className="text-6xl font-black italic text-white [text-shadow:0_3px_0_rgba(0,0,0,.25)] sm:text-7xl" aria-hidden="true">{k}</span>}
    </div>
  );
}

export const ROW_CLS = "flex min-h-[136px] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_5px_14px_rgba(20,50,110,.18)]";

/** Tier list en lecture seule (rendu identique à la vue par poste), pour la page de partage. */
export function TierBoard({ tiers, players }: { tiers: TierSlugs; players: Record<string, TierPlayer> }) {
  const tr = useTr();
  return (
    <div className="flex flex-col gap-3">
      {TIERS.map((k) => (
        <section key={k} aria-label={`Tier ${k}`} className={ROW_CLS}>
          <TierLabel k={k} />
          <ul className="m-0 flex flex-1 list-none flex-wrap items-center gap-3 p-3.5 pl-2">
            {tiers[k].map((slug) => players[slug] && <li key={slug}><PlayerTile player={players[slug]} /></li>)}
            {tiers[k].length === 0 && <li className="text-sm font-bold text-muted">{tr("Aucun joueur", "No player")}</li>}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Aperçu miniature (rangs S–D avec petits portraits) pour les cartes de la galerie. Décoratif : le nom de la carte porte le sens. */
export function TierMini({ tiers, players, max = 7 }: { tiers: TierSlugs | null; players: Record<string, TierPlayer>; max?: number }) {
  const tr = useTr();
  const filled = tiers ? TIERS.some((k) => tiers[k].length > 0) : false;
  return (
    <div className="relative flex flex-col gap-1 rounded-xl bg-soft p-2" aria-hidden="true">
      {TIERS.map((k: Tier) => {
        const list = tiers?.[k] ?? [];
        const shown = list.slice(0, max);
        return (
          <div key={k} className="flex h-[34px] items-center gap-1 overflow-hidden rounded-md bg-white">
            <span className="flex h-full w-8 shrink-0 items-center justify-center text-lg font-black italic text-white" style={{ background: TIER_BG[k] }}>{k}</span>
            <span className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden pr-1">
              {shown.map((slug) => {
                const p = players[slug];
                if (!p) return null;
                return p.hasPortrait
                  ? <Image key={slug} src={`/portraits/${slug}.jpg`} alt="" width={96} height={123} sizes="24px" className="h-[28px] w-[24px] shrink-0 rounded-[5px] object-cover" />
                  : <span key={slug} className="h-[28px] w-[24px] shrink-0 rounded-[5px] bg-slate" />;
              })}
              {list.length > shown.length && <span className="shrink-0 text-[11px] font-black text-muted">+{list.length - shown.length}</span>}
            </span>
          </div>
        );
      })}
      {!filled && (
        <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/80 px-3 text-center text-sm font-black text-muted">
          {tr("Pas encore classée", "Not ranked yet")}
        </span>
      )}
    </div>
  );
}
