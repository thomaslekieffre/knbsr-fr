"use client";
import { useMemo } from "react";
import { useLang } from "@/i18n";
import { buildMonth, colorsOf, weekdayLabels, type CalBar } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { useEventAria } from "./calendarUi";

const LANE_H = 26;
const LANE_STEP = 30;
const TOP = 38;

function Bar({ bar, selected, onSelect, aria }: { bar: CalBar<GameEvent>; selected: boolean; onSelect: (id: string) => void; aria: string }) {
  const e = bar.event;
  const k = colorsOf(e.type);
  const ok = e.status === "confirmed";
  const rl = bar.before ? 0 : 8;
  const rr = bar.after ? 0 : 8;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={aria}
      title={e.name}
      onClick={() => onSelect(e.id)}
      className="cal-bar absolute z-[3] flex items-center gap-1.5 overflow-hidden whitespace-nowrap px-2.5 text-left text-[12.5px] font-black"
      style={{
        left: bar.before ? 0 : 4,
        width: `calc(${bar.span * 100}% - ${(bar.before ? 0 : 4) + (bar.after ? 0 : 4)}px)`,
        top: TOP + bar.lane * LANE_STEP,
        height: LANE_H,
        borderRadius: `${rl}px ${rr}px ${rr}px ${rl}px`,
        background: ok ? k.solid : k.tint,
        color: ok ? "#fff" : k.ink,
        border: `2px ${ok ? "solid" : "dashed"} ${k.solid}`,
        borderLeftWidth: bar.before ? 0 : 2,
        borderRightWidth: bar.after ? 0 : 2,
        boxShadow: selected ? "0 0 0 3px var(--ink)" : undefined,
      }}
    >
      {bar.before && <span aria-hidden="true">‹</span>}
      <span className="min-w-0 flex-1 overflow-hidden text-ellipsis">{e.name}</span>
      {bar.after && <span aria-hidden="true">›</span>}
    </button>
  );
}

/** Grille mensuelle 7 colonnes (lundi → dimanche) : role="grid", barres d'événements par couloirs. */
export default function CalendarGrid({ month, events, selectedId, onSelect, today, label }: { month: string; events: GameEvent[]; selectedId: string | null; onSelect: (id: string) => void; today: string | null; label: string }) {
  const { lang } = useLang();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const aria = useEventAria();
  const weeks = useMemo(() => buildMonth(month, events), [month, events]);
  const dows = useMemo(() => weekdayLabels(locale), [locale]);
  const longDows = useMemo(() => weekdayLabels(locale, "long"), [locale]);
  return (
    <div role="grid" aria-label={label} aria-rowcount={weeks.length + 1} aria-colcount={7} className="overflow-hidden rounded-[18px] border-[3px] border-white bg-white shadow-[0_6px_18px_rgba(20,50,110,.2)]">
      <div role="row" aria-rowindex={1} className="grid grid-cols-7 text-center text-sm font-black text-white" style={{ background: "linear-gradient(90deg, var(--blue-dark), #2a78f0)" }}>
        {dows.map((d, i) => <span key={d} role="columnheader" aria-label={longDows[i]} className="py-2">{d}</span>)}
      </div>
      {weeks.map((w, wi) => (
        <div key={w.days[0].iso} role="row" aria-rowindex={wi + 2} className="relative isolate grid grid-cols-7 border-t-2 border-[#e3ebf8]" style={{ minHeight: Math.max(110, TOP + w.lanes * LANE_STEP + 8) }}>
          {w.days.map((d, ci) => {
            const isToday = d.iso === today;
            return (
              <div
                key={d.iso}
                role="gridcell"
                aria-colindex={ci + 1}
                className="relative min-w-0 px-2 py-1.5 shadow-[inset_2px_0_0_#eef3fb]"
                style={{ background: isToday ? "#fff6e8" : d.inMonth ? (d.weekend ? "#f6f9fe" : "#fff") : "#eef2f9" }}
              >
                <time
                  dateTime={d.iso}
                  aria-current={isToday ? "date" : undefined}
                  className="inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-full px-1 text-sm font-black"
                  style={{ background: isToday ? "#c25a00" : "transparent", color: isToday ? "#fff" : d.inMonth ? "var(--ink)" : "#667391" }}
                >
                  {d.day}
                </time>
                {w.bars.filter((b) => b.col === ci).map((b) => (
                  <Bar key={b.event.id} bar={b} selected={b.event.id === selectedId} onSelect={onSelect} aria={aria(b.event)} />
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
