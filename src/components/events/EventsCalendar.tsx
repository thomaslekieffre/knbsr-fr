"use client";
import { useMemo, useState } from "react";
import { useLang, useTr } from "@/i18n";
import { addMonths, buildMonth, clampMonth, colorsOf, defaultMonth, isMonthKey, monthLabel, monthRange, splitDated } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import AgendaView from "./AgendaView";
import CalendarGrid from "./CalendarGrid";
import EventPanel from "./EventPanel";
import NoDatePanel from "./NoDatePanel";
import Roadmap from "./Roadmap";
import { useEventLabels } from "./eventUi";
import { useToday } from "./calendarUi";

const circle = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] border-line bg-white text-xl font-black text-blue-dark aria-disabled:cursor-not-allowed aria-disabled:opacity-40 enabled:hover:border-blue";

function Legend() {
  const tr = useTr();
  const L = useEventLabels();
  const items: [string, string][] = [["gacha", L.type("gacha")], ["event", L.type("event")], ["annonce", L.type("annonce")], ["other", tr("Autres", "Other")]];
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-x-3.5 gap-y-1.5 p-0 text-[13px] font-extrabold text-[#3a4e7a]" aria-label={tr("Légende", "Legend")}>
      {items.map(([k, label]) => (
        <li key={k} className="flex items-center gap-1.5"><span className="h-4 w-4 rounded" style={{ background: colorsOf(k).solid }} aria-hidden="true" />{label}</li>
      ))}
      <li className="flex items-center gap-1.5"><span className="h-4 w-[26px] rounded border-2 border-dashed border-[#55627f] bg-[#f4f7fd]" aria-hidden="true" />{tr("Théorie / à confirmer", "Theory / to be confirmed")}</li>
    </ul>
  );
}

/**
 * Vue calendrier : contrôles (mois, aujourd'hui, légende), grille (≥ md) ou agenda (mobile),
 * panneau de l'événement sélectionné, « sans date précise » et roadmap.
 * `events` = événements filtrés ; `allEvents` = tous (plage de mois et roadmap ne dépendent pas des filtres).
 */
export default function EventsCalendar({ events, allEvents, portraits, monthParam, onMonth, viewSwitch }: {
  events: GameEvent[]; allEvents: GameEvent[]; portraits: ReadonlySet<string>;
  monthParam: string | null; onMonth: (key: string) => void; viewSwitch: React.ReactNode;
}) {
  const tr = useTr();
  const { lang } = useLang();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const today = useToday();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const range = useMemo(() => monthRange(allEvents), [allEvents]);
  const { dated, undated } = useMemo(() => splitDated(events), [events]);

  if (!range) {
    return (
      <>
        <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)]">{viewSwitch}</div>
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-6 text-center font-bold text-muted">
          {tr("Aucun événement daté pour le moment : le calendrier s'affichera dès qu'une date sera confirmée.", "No dated event yet: the calendar will appear as soon as a date is confirmed.")}
        </p>
        <NoDatePanel events={undated} />
        <Roadmap events={allEvents} portraits={portraits} />
      </>
    );
  }

  const month = clampMonth(isMonthKey(monthParam) ? monthParam : defaultMonth(range, today), range);
  const atFirst = month <= range.first;
  const atLast = month >= range.last;
  const title = monthLabel(month, locale);
  const inMonth = buildMonth(month, dated).flatMap((w) => w.bars.map((b) => b.event));
  const firstOfMonth = inMonth[0] ?? null;
  const selected = dated.find((e) => e.id === selectedId) ?? firstOfMonth;
  const goToday = () => onMonth(today ? clampMonth(today.slice(0, 7), range) : range.first);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-2xl border-[3px] border-white bg-white px-4 py-3.5 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-[18px]">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={circle} aria-label={tr("Mois précédent", "Previous month")} aria-disabled={atFirst} onClick={() => !atFirst && onMonth(addMonths(month, -1))}><span aria-hidden="true">‹</span></button>
          <h2 className="m-0 min-w-[170px] text-center text-2xl font-black italic capitalize sm:min-w-[200px] sm:text-[28px]" aria-live="polite">{title}</h2>
          <button type="button" className={circle} aria-label={tr("Mois suivant", "Next month")} aria-disabled={atLast} onClick={() => !atLast && onMonth(addMonths(month, 1))}><span aria-hidden="true">›</span></button>
          <button type="button" className="min-h-11 rounded-full border-[3px] border-[#ff8a1f] px-[18px] text-sm font-black text-orange hover:bg-[#fff6e8]" onClick={goToday}>{tr("Aujourd'hui", "Today")}</button>
        </div>
        {viewSwitch}
        <Legend />
      </div>

      {inMonth.length === 0 && (
        <p role="status" className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-3 text-center text-sm font-bold text-muted">
          {tr("Aucun événement daté ce mois-ci avec ces filtres.", "No dated event this month with these filters.")}
        </p>
      )}

      <div className="flex flex-col items-stretch gap-5 md:flex-row md:items-start">
        <div className="min-w-0 md:flex-[3_1_0]">
          <div className="hidden md:block">
            <CalendarGrid month={month} events={dated} selectedId={selected?.id ?? null} onSelect={setSelectedId} today={today} label={`${tr("Calendrier", "Calendar")} ${title}`} />
          </div>
          <div className="md:hidden">
            <AgendaView month={month} events={dated} selectedId={selectedId} onSelect={setSelectedId} portraits={portraits} />
          </div>
        </div>
        <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_0] md:min-w-[280px]">
          <div className="hidden md:block"><EventPanel event={selected} portraits={portraits} /></div>
          <NoDatePanel events={undated} />
        </aside>
      </div>

      <Roadmap events={allEvents} portraits={portraits} />
    </>
  );
}
