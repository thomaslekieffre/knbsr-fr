"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang, useTr } from "@/i18n";
import { colorsOf, dayIndex, isoOfIndex, shortDate, splitDated } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { StatusBadge, useEventLabels } from "./eventUi";
import { useEventAria, useToday } from "./calendarUi";
import NoDatePanel from "./NoDatePanel";

const DAYS = 42;          // six semaines affichées
const DAY_W = 26;         // px par jour
const LABEL_W = 232;      // colonne des noms (collée à gauche)
const ROW_H = 68;
const SHIFT = 21;         // déplacement « avant / après » : trois semaines

const weekStart = (idx: number) => idx - ((idx + 3) % 7);   // lundi (le 1970-01-01 était un jeudi)
const dayNum = (iso: string, locale: string) => new Date(iso + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short" });

/**
 * Frise chronologique (vue par défaut) : une ligne par événement, une barre sur l'axe du temps, regroupées par type.
 * Bien plus lisible que la grille mensuelle quand beaucoup d'événements se chevauchent. Chaque ligne est un lien vers
 * la fiche de l'événement ; les barres sont décoratives (la phrase complète est dans `aria-label`).
 */
export default function EventsTimeline({ events, viewSwitch }: { events: GameEvent[]; viewSwitch: React.ReactNode }) {
  const tr = useTr();
  const { lang } = useLang();
  const L = useEventLabels();
  const ariaOf = useEventAria();
  const today = useToday();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const { dated, undated } = useMemo(() => splitDated(events), [events]);
  const [shift, setShift] = useState(0);

  const todayIdx = dayIndex(today);
  const firstIdx = useMemo(() => { const v = dated.map((e) => dayIndex(e.start)).filter((x): x is number => x !== null); return v.length ? Math.min(...v) : null; }, [dated]);
  const base = todayIdx ?? firstIdx;

  if (base === null) {
    return (
      <>
        <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)]">{viewSwitch}</div>
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-6 text-center font-bold text-muted">{tr("Aucun événement daté pour le moment.", "No dated event yet.")}</p>
        <NoDatePanel events={undated} />
      </>
    );
  }

  const start = weekStart(base - 10) + shift;
  const end = start + DAYS - 1;
  const rows = dated
    .map((e) => ({ e, s: dayIndex(e.start)!, f: dayIndex(e.end) }))
    .filter(({ s, f }) => s <= end && (f ?? s) >= start)
    .sort((a, b) => a.s - b.s);
  const groups = [...new Set(rows.map((r) => r.e.type))].sort().map((type) => ({ type, rows: rows.filter((r) => r.e.type === type) }));
  const weeks = Array.from({ length: DAYS / 7 }, (_, i) => start + i * 7);
  const trackW = DAYS * DAY_W;
  const todayX = todayIdx !== null && todayIdx >= start && todayIdx <= end ? (todayIdx - start) * DAY_W + DAY_W / 2 : null;
  const grid = weeks.map((w) => `linear-gradient(90deg, #d5e2f7 0 1px, transparent 1px) ${(w - start) * DAY_W}px 0 / ${trackW}px 100% no-repeat`).join(",");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)]">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn2 !min-h-11 !px-4 !py-2" onClick={() => setShift((s) => s - SHIFT)}>← {tr("Avant", "Earlier")}</button>
          <button type="button" className="btn2 !min-h-11 !px-4 !py-2" onClick={() => setShift(0)} aria-label={tr("Revenir à aujourd'hui", "Back to today")}>{tr("Aujourd'hui", "Today")}</button>
          <button type="button" className="btn2 !min-h-11 !px-4 !py-2" onClick={() => setShift((s) => s + SHIFT)}>{tr("Après", "Later")} →</button>
          <span role="status" aria-live="polite" className="text-sm font-extrabold text-muted">
            {shortDate(isoOfIndex(start), locale)} → {shortDate(isoOfIndex(end), locale)} · {rows.length} {tr(rows.length > 1 ? "événements" : "événement", rows.length > 1 ? "events" : "event")}
          </span>
        </div>
        {viewSwitch}
      </div>

      {rows.length === 0 ? (
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-6 text-center font-bold text-muted">{tr("Rien sur cette période : utilise « Avant » ou « Après ».", "Nothing in this period: use “Earlier” or “Later”.")}</p>
      ) : (
        <div className="panel overflow-x-auto" tabIndex={0} role="region" aria-label={tr("Frise des événements (défilement horizontal)", "Events timeline (horizontal scroll)")}>
          <div style={{ minWidth: LABEL_W + trackW }}>
            {/* en-tête : semaines */}
            <div className="flex border-b-[3px] border-line bg-[#eef3fc]" style={{ height: 46 }}>
              <div className="sticky left-0 z-20 flex shrink-0 items-center bg-[#eef3fc] px-4 text-sm font-black text-muted" style={{ width: LABEL_W }}>{tr("Semaine du", "Week of")}</div>
              <div className="relative" style={{ width: trackW }} aria-hidden="true">
                {weeks.map((w) => <span key={w} className="absolute top-0 flex h-full items-center border-l border-line pl-1.5 text-[13px] font-extrabold text-[#3f4d70]" style={{ left: (w - start) * DAY_W }}>{dayNum(isoOfIndex(w), locale)}</span>)}
                {todayX !== null && <span className="absolute bottom-0 -translate-x-1/2 rounded-t-md bg-[#1d63d6] px-2 py-0.5 text-xs font-black text-white" style={{ left: todayX }}>{tr("Aujourd'hui", "Today")}</span>}
              </div>
            </div>

            {groups.map(({ type, rows: list }) => {
              const col = colorsOf(type);
              return (
                <section key={type} aria-label={L.type(type)}>
                  <h2 className="sticky left-0 m-0 flex items-center gap-2 border-b-2 border-line bg-white px-4 py-1.5 text-sm font-black uppercase tracking-wide" style={{ color: col.ink }}>
                    <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: col.solid }} />
                    {L.type(type)} <span className="font-bold text-muted">({list.length})</span>
                  </h2>
                  <ul className="m-0 list-none p-0">
                    {list.map(({ e, s, f }) => {
                      const left = Math.max(s, start), right = Math.min(f ?? end, end);
                      const open = f === null && !e.indicative;
                      const x = (left - start) * DAY_W, w = Math.max(DAY_W, (right - left + 1) * DAY_W);
                      const theory = e.status === "theory";
                      return (
                        <li key={e.id} className="border-b border-[#e6eefb] last:border-b-0">
                          <Link href={`/events/${e.id}`} aria-label={ariaOf(e)} className="group flex items-stretch hover:bg-[#f2f7ff]" style={{ height: ROW_H }}>
                            <span className="sticky left-0 z-10 flex shrink-0 flex-col justify-center gap-0.5 bg-white px-4 group-hover:bg-[#f2f7ff]" style={{ width: LABEL_W }}>
                              <span className="line-clamp-2 text-[15px] font-black leading-tight text-ink">{e.name}</span>
                              <span className="flex items-center gap-1.5 text-xs font-bold text-muted"><StatusBadge status={e.status} /></span>
                            </span>
                            <span className="relative block" style={{ width: trackW, background: grid }} aria-hidden="true">
                              <span
                                className="absolute top-1/2 flex h-8 -translate-y-1/2 items-center gap-1 overflow-hidden whitespace-nowrap rounded-lg px-2 text-xs font-extrabold"
                                style={{
                                  left: x, width: w,
                                  background: theory ? `repeating-linear-gradient(135deg, ${col.tint} 0 8px, #fff 8px 16px)` : col.solid,
                                  color: theory ? col.ink : "#fff",
                                  border: theory ? `2px dashed ${col.solid}` : "none",
                                  borderTopLeftRadius: s < start ? 2 : undefined, borderBottomLeftRadius: s < start ? 2 : undefined,
                                  borderTopRightRadius: (f ?? Infinity) > end || open ? 2 : undefined, borderBottomRightRadius: (f ?? Infinity) > end || open ? 2 : undefined,
                                }}
                              >
                                {s < start && <span>◀</span>}
                                {w >= 96 && <span className="truncate">{dayNum(e.start!, locale)}{f !== null && f !== s ? ` → ${dayNum(e.end!, locale)}` : ""}{open ? " →" : ""}</span>}
                                {((f ?? Infinity) > end || open) && w < 96 && <span className="ml-auto">▶</span>}
                              </span>
                              {todayX !== null && <span className="absolute inset-y-0 w-0.5 bg-[#1d63d6]/70" style={{ left: todayX }} />}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}
      <NoDatePanel events={undated} />
    </>
  );
}
