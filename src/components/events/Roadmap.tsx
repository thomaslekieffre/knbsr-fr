"use client";
import { useTr } from "@/i18n";
import { findRoadmap, launchPlayers, portraitSlug } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { PortraitCard } from "./calendarUi";

/** Roadmap « ordre de sortie supposé » : file de portraits construite depuis l'annonce correspondante des données. */
export default function Roadmap({ events, portraits }: { events: GameEvent[]; portraits: ReadonlySet<string> }) {
  const tr = useTr();
  const road = findRoadmap(events);
  if (!road) return null;
  const launch = launchPlayers(events);
  return (
    <section className="panel" aria-labelledby="roadmap-h">
      <h2 id="roadmap-h" className="panel-head m-0">
        <span>{tr("Roadmap · ordre de sortie supposé", "Roadmap · assumed release order")}</span>
        <span className="text-[13px] font-extrabold not-italic">{tr("Théorie communautaire, non confirmée, aucune date estimée", "Community theory, unconfirmed, no estimated date")}</span>
      </h2>
      <ol className="m-0 flex list-none flex-wrap items-stretch gap-y-3 p-5">
        {road.players.map((n, j) => {
          const ok = launch.has(n);
          return (
              <li key={n} className="flex items-center">
                <PortraitCard
                  name={n}
                  width={118}
                  portrait={portraitSlug(n, road.playerSlugs[j], portraits)}
                  href={road.playerSlugs[j] ? `/players/${road.playerSlugs[j]}` : null}
                  tag={ok ? { label: tr("Lancement EU", "EU launch"), bg: "#15803d" } : { label: tr("Supposé", "Assumed"), bg: "#55627f" }}
                />
                {j < road.players.length - 1 && <span className="px-2.5 text-[26px] font-black text-[#7f8fb0]" aria-hidden="true">›</span>}
              </li>
          );
        })}
      </ol>
      <p className="m-0 px-5 pb-4 text-sm font-bold text-muted">
        {tr("Source de la théorie", "Theory source")} :{" "}
        {road.sources.length ? road.sources.map((s, i) => (
          <span key={s}>{i > 0 && ", "}{/^https?:\/\//.test(s) ? <a className="break-words font-bold text-blue-deep underline" href={s} target="_blank" rel="noopener noreferrer">{s.replace(/^https?:\/\//, "")}</a> : s}</span>
        )) : tr("non communiquée", "not provided")}
      </p>
    </section>
  );
}
