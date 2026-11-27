"use client";
import { useMemo } from "react";
import { useLang, useTr } from "@/i18n";
import { buildAgenda, colorsOf, rangeLabel, type CalEvent } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { StatusBadge, useEventLabels } from "./eventUi";
import { TypeChip, useEventAria } from "./calendarUi";
import EventPanel from "./EventPanel";

/** Vue agenda (mobile) : les jours du mois ayant au moins un événement ; toucher un événement l'ouvre sous le jour. */
export default function AgendaView({ month, events, selectedId, onSelect, portraits }: { month: string; events: GameEvent[]; selectedId: string | null; onSelect: (id: string | null) => void; portraits: ReadonlySet<string> }) {
  const tr = useTr();
  const { lang } = useLang();
  const L = useEventLabels();
  const aria = useEventAria();
  const days = useMemo(() => buildAgenda(month, events), [month, events]);
  const fmt = useMemo(() => new Intl.DateTimeFormat(L.locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }), [L.locale]);
  if (!days.length) return <p className="m-0 rounded-2xl bg-panel p-5 text-center text-sm font-bold text-muted">{tr("Aucun événement ce mois-ci.", "No events this month.")}</p>;
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {days.map((d) => (
        <li key={d.iso} className="panel">
          <h3 className="m-0 bg-soft px-4 py-2 text-[15px] font-black capitalize"><time dateTime={d.iso}>{fmt.format(new Date(d.iso + "T00:00:00Z"))}</time></h3>
          <ul className="m-0 flex list-none flex-col gap-2 p-3">
            {d.items.map(({ event: e, continued }) => {
              const sel = e.id === selectedId;
              return (
                <li key={e.id} className="flex flex-col gap-2">
                  <button
                    type="button"
                    aria-pressed={sel}
                    aria-label={aria(e)}
                    onClick={() => onSelect(sel ? null : e.id)}
                    className="flex min-h-[44px] w-full flex-col items-start gap-1 rounded-xl border-2 bg-panel py-2 pl-3 pr-3 text-left"
                    style={{ borderColor: sel ? "var(--ink)" : "var(--line)", borderLeft: `6px solid ${colorsOf(e.type).solid}`, borderStyle: e.status === "confirmed" ? "solid" : "dashed" }}
                  >
                    <span className="text-[15px] font-black leading-snug">{e.name}</span>
                    <span className="text-xs font-extrabold text-muted">{continued ? tr("En cours · ", "Ongoing · ") : ""}{rangeLabel(e as CalEvent, lang)}</span>
                    <span className="flex flex-wrap gap-1.5"><TypeChip type={e.type} /><StatusBadge status={e.status} /></span>
                  </button>
                  {sel && <EventPanel event={e} portraits={portraits} headingLevel={4} />}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}
