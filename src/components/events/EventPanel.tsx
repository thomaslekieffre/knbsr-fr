"use client";
import Link from "next/link";
import { useLang, useTr } from "@/i18n";
import { durationDays, portraitSlug, rangeLabel, type CalEvent } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { StatusBadge } from "./eventUi";
import { PortraitCard, TypeChip, useDetailsLabel } from "./calendarUi";

/** Panneau « Événement sélectionné » : type, statut, dates, persos concernés, lien vers la page détail. */
export default function EventPanel({ event: e, portraits, headingLevel = 2 }: { event: GameEvent | null; portraits: ReadonlySet<string>; headingLevel?: 2 | 3 | 4 }) {
  const tr = useTr();
  const { lang } = useLang();
  const details = useDetailsLabel();
  const H = `h${headingLevel}` as "h2";
  const days = e ? durationDays(e as CalEvent) : null;
  return (
    <section className="panel" aria-label={tr("Événement sélectionné", "Selected event")}>
      <H className="panel-head m-0 !py-2 !text-lg">{tr("Événement sélectionné", "Selected event")}</H>
      {!e ? (
        <p className="m-0 p-5 text-sm font-bold text-muted">{tr("Aucun événement à afficher pour ce mois.", "No event to show for this month.")}</p>
      ) : (
        <div className="flex flex-col gap-3 px-5 py-4" aria-live="polite">
          <div className="flex flex-wrap gap-1.5"><TypeChip type={e.type} /><StatusBadge status={e.status} /></div>
          <p className="m-0 text-2xl font-black leading-tight">{e.name}</p>
          <p className="m-0 text-sm font-extrabold text-muted">
            <span className="first-letter:uppercase">{rangeLabel(e as CalEvent, lang)}</span>
            {days ? ` · ${days} ${days > 1 ? tr("jours", "days") : tr("jour", "day")}` : ""}
          </p>
          {e.status === "theory" && <p className="m-0 text-sm font-bold text-[#8f4300]">{tr("Théorie : non confirmé officiellement.", "Theory: not officially confirmed.")}</p>}
          {e.players.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0" aria-label={tr("Persos concernés", "Characters involved")}>
              {e.players.map((n, j) => (
                <li key={n}><PortraitCard name={n} portrait={portraitSlug(n, e.playerSlugs[j], portraits)} href={e.playerSlugs[j] ? `/players/${e.playerSlugs[j]}` : null} /></li>
              ))}
            </ul>
          )}
          {e.note && <p className="m-0 text-[13px] leading-relaxed text-muted">{e.note}</p>}
          <Link href={`/events/${e.id}`} className="self-start text-sm font-black text-blue-deep underline">{details(e)} →</Link>
        </div>
      )}
    </section>
  );
}
