"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useT, useTr } from "@/i18n";
import { Badge } from "@/components/ui";
import type { Forecast, ForecastItem, GameEvent } from "@/lib/types";
import { StatusBadge, typeKeys, useEventLabels } from "./eventUi";
import EventsCalendar from "./EventsCalendar";
import Roadmap from "./Roadmap";
import { useUrlParams } from "./calendarUi";

export default function EventsView({ events, collectedAt, limits, portraitSlugs, forecast }: { events: GameEvent[]; collectedAt: string | null; limits: string[]; portraitSlugs: string[]; forecast: Forecast }) {
  const t = useT();
  const tr = useTr();
  const L = useEventLabels();
  const [type, setType] = useState("");
  const [status, setStatus] = useState<"" | GameEvent["status"]>("");
  const [desc, setDesc] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const types = useMemo(() => typeKeys(events), [events]);
  const portraits = useMemo(() => new Set(portraitSlugs), [portraitSlugs]);
  const [params, setParams] = useUrlParams();
  const isList = params.get("vue") === "liste";
  const filtered = useMemo(() => events.filter((e) => (!type || e.type === type) && (!status || e.status === status)), [events, type, status]);
  /** Roadmap → calendrier : sélectionne le marqueur de la bannière et amène son mois ; retire un filtre qui le masquerait. */
  const reveal = (item: ForecastItem, toCalendar: boolean) => {
    const ev = events.find((e) => e.id === item.eventId);
    if (ev && ((type && ev.type !== type) || (status && ev.status !== status))) { setType(""); setStatus(""); }
    setSelectedId(item.eventId);
    if (toCalendar || !isList) setParams({ vue: null, mois: item.start.slice(0, 7) });
    if (toCalendar) setTimeout(() => document.getElementById("filtres-evenements")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };
  const viewSwitch = (
    <div role="group" aria-label={tr("Affichage", "View")} className="flex flex-wrap gap-2">
      <button type="button" className="pill !min-h-11" aria-pressed={!isList} onClick={() => setParams({ vue: null })}>{tr("Calendrier", "Calendar")}</button>
      <button type="button" className="pill !min-h-11" aria-pressed={isList} onClick={() => setParams({ vue: "liste" })}>{tr("Liste", "List")}</button>
    </div>
  );

  const groups = useMemo(() => {
    const list = filtered;
    const m = new Map<string, GameEvent[]>();
    for (const e of list) m.set(e.start?.slice(0, 7) ?? "", [...(m.get(e.start?.slice(0, 7) ?? "") ?? []), e]);
    const dir = desc ? -1 : 1;
    const keys = [...m.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b) * dir);
    if (m.has("")) keys.push("");
    return keys.map((k) => [k, (m.get(k) ?? []).sort((a, b) => String(a.start).localeCompare(String(b.start)) * dir)] as const);
  }, [filtered, desc]);
  const shown = groups.reduce((n, [, l]) => n + l.length, 0);
  const dirty = type || status;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-muted">
        <Badge tone="ok">✓ {t("common.confirmed")}</Badge> {tr("annonce officielle sourcée", "official, sourced announcement")}
        <Badge tone="warn">? {t("common.theory")}</Badge> {tr("non confirmé (jamais une date inventée)", "unconfirmed (never an invented date)")}
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3.5 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-5" aria-label={tr("Filtres", "Filters")} id="filtres-evenements">
        <label className="field">Type
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">{t("common.all")}</option>
            {types.map((k) => <option key={k} value={k}>{L.type(k)}</option>)}
          </select>
        </label>
        <label className="field">{tr("Statut", "Status")}
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as "" | GameEvent["status"])}>
            <option value="">{t("common.all")}</option>
            <option value="confirmed">{t("common.confirmed")}</option>
            <option value="theory">{t("common.theory")}</option>
          </select>
        </label>
        {isList && <button type="button" className="btn2 !py-2" aria-pressed={desc} onClick={() => setDesc((d) => !d)}>{desc ? tr("Récents d'abord", "Newest first") : tr("Anciens d'abord", "Oldest first")}</button>}
        {dirty && <button type="button" className="btn2 !py-2" onClick={() => { setType(""); setStatus(""); }}>{t("common.reset")}</button>}
      </form>
      <p role="status" aria-live="polite" className="m-0 text-sm font-bold text-muted">{(isList ? shown : filtered.length)} / {events.length}</p>

      {!isList ? (
        <EventsCalendar events={filtered} allEvents={events} portraits={portraits} monthParam={params.get("mois")} onMonth={(k) => setParams({ mois: k })} viewSwitch={viewSwitch} selectedId={selectedId} onSelect={setSelectedId} />
      ) : (<>
      <div className="flex flex-wrap items-center justify-end gap-3">{viewSwitch}</div>
      {shown === 0 ? <p className="py-10 text-center font-bold text-muted">{t("common.noResult")}</p> : (
        <div className="flex flex-col gap-2 border-l-4 border-[#b9cdf0] pl-4 sm:pl-6">
          {groups.map(([k, list], gi) => {
            const year = k.slice(0, 4);
            const yearHead = k && (gi === 0 || groups[gi - 1][0].slice(0, 4) !== year) ? year : null;
            return (
              <section key={k || "tbd"} aria-label={k ? `${L.month(k)} ${year}` : t("common.soon")} className="relative pb-4">
                {yearHead && <h2 className="m-0 mb-3 -ml-[22px] inline-block bg-gradient-to-r from-[#17418f] to-[#2a78f0] px-5 py-1 text-2xl font-black italic text-white sm:-ml-[34px]" style={{ clipPath: "polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)", paddingRight: 34 }}>{yearHead}</h2>}
                <h3 className="relative m-0 mb-2 text-lg font-black capitalize before:absolute before:-left-[26px] before:top-1.5 before:h-3 before:w-3 before:rounded-full before:border-[3px] before:border-white before:bg-blue sm:before:-left-[34px]">{k ? L.month(k) : tr("Date non communiquée", "Date not announced")}</h3>
                <ul className="m-0 grid list-none gap-3 p-0 lg:grid-cols-2">
                  {list.map((e) => (
                    <li key={e.id}>
                      <article className="panel h-full p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>{L.type(e.type)}</Badge>
                          <StatusBadge status={e.status} />
                        </div>
                        <h4 className="m-0 mt-2 text-[17px] font-black leading-snug"><Link href={`/events/${e.id}`} className="hover:underline">{e.name}</Link></h4>
                        <p className="m-0 mt-1 text-sm font-bold text-muted"><time>{L.range(e)}</time></p>
                        {e.players.length > 0 && (
                          <p className="m-0 mt-1.5 text-sm">
                            {e.players.map((n, j) => <span key={n}>{j > 0 && ", "}{e.playerSlugs[j] ? <Link className="font-bold text-blue-deep underline" href={`/players/${e.playerSlugs[j]}`}>{n}</Link> : n}</span>)}
                          </p>
                        )}
                        <p className="m-0 mt-2 text-xs font-bold">
                          <Link href={`/events/${e.id}`} className="text-blue-deep underline">{tr("Détails et sources", "Details and sources")}{e.sources.length ? ` (${e.sources.length})` : ""}</Link>
                        </p>
                      </article>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      </>)}

      <Roadmap forecast={forecast} portraits={portraits} selectedId={selectedId} onSelect={(i) => reveal(i, false)} onShow={(i) => reveal(i, true)} />

      {events.filter((e) => !e.indicative).length < 15 && (
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-3 text-center text-sm font-bold text-muted">
          {tr("événements EU relevés jusqu'ici, à compléter", "EU events collected so far, to be completed")}
        </p>
      )}

      <div className="rounded-2xl border-[3px] border-white bg-white/70 p-4 text-[13px] leading-relaxed text-muted">
        <p className="m-0 font-bold">{tr("Limites de la collecte", "Collection limits")}{collectedAt ? ` (${tr("relevé le", "collected on")} ${collectedAt})` : ""} :</p>
        {limits.length ? limits.map((l, i) => <p key={i} className="m-0 mt-1">{l}</p>) : <p className="m-0 mt-1">{tr("Liste probablement incomplète.", "The list is probably incomplete.")}</p>}
      </div>
    </>
  );
}
