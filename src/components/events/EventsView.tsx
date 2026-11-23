"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useT, useTr } from "@/i18n";
import { Badge, Notice } from "@/components/ui";
import { EVENT_REGION_GROUPS, regionLabel, type GameEvent } from "@/lib/types";
import { StatusBadge, typeKeys, useEventLabels } from "./eventUi";

export default function EventsView({ events, collectedAt, limits }: { events: GameEvent[]; collectedAt: string | null; limits: string[] }) {
  const t = useT();
  const tr = useTr();
  const L = useEventLabels();
  const [region, setRegion] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState<"" | GameEvent["status"]>("");
  const [desc, setDesc] = useState(true);
  const types = useMemo(() => typeKeys(events), [events]);
  const regions = EVENT_REGION_GROUPS.filter((g) => events.some((e) => (g.regions as readonly string[]).includes(e.region))).map((g) => g.label);

  const groups = useMemo(() => {
    const list = events.filter((e) => (!region || regionLabel(e.region) === region) && (!type || e.type === type) && (!status || e.status === status));
    const m = new Map<string, GameEvent[]>();
    for (const e of list) m.set(e.start?.slice(0, 7) ?? "", [...(m.get(e.start?.slice(0, 7) ?? "") ?? []), e]);
    const dir = desc ? -1 : 1;
    const keys = [...m.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b) * dir);
    if (m.has("")) keys.push("");
    return keys.map((k) => [k, (m.get(k) ?? []).sort((a, b) => String(a.start).localeCompare(String(b.start)) * dir)] as const);
  }, [events, region, type, status, desc]);
  const shown = groups.reduce((n, [, l]) => n + l.length, 0);
  const dirty = region || type || status;

  return (
    <>
      <Notice tone="info" title={tr("Roadmap non annoncée", "Roadmap not announced")}>
        <p className="m-0">
          {tr("La roadmap des prochaines sorties de la version globale n'est pas annoncée officiellement. Une théorie communautaire suppose que la globale suit l'ordre du serveur NA (1 portail toutes les 2 semaines pour les 3 premiers, puis 1 toutes les 3 semaines). Elle n'est pas confirmée, aucune date n'est estimée ici.", "The roadmap for upcoming releases of the global version has not been officially announced. A community theory assumes the global version follows the NA server order (1 portal every 2 weeks for the first 3, then 1 every 3 weeks). It is unconfirmed and no date is estimated here.")}{" "}
          <a href="https://kurokonobasket.streetrivals.workers.dev/fr/" target="_blank" rel="noopener noreferrer" className="font-extrabold underline">{tr("Théorie (Street Rivals FR, section « Ordre de sortie »)", "Theory (Street Rivals FR, “Release order” section)")}</a>{" · "}
          <Link href="/sources#theorie-sortie" className="font-extrabold underline">{tr("Sources", "Sources")}</Link>
        </p>
      </Notice>

      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-muted">
        <Badge tone="ok">✓ {t("common.confirmed")}</Badge> {tr("annonce officielle sourcée", "official, sourced announcement")}
        <Badge tone="warn">? {t("common.theory")}</Badge> {tr("non confirmé (jamais une date inventée)", "unconfirmed (never an invented date)")}
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3.5 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-5" aria-label={tr("Filtres", "Filters")}>
        <div role="group" aria-label={tr("Région", "Region")} className="flex flex-wrap gap-2">
          {(["", ...regions] as const).map((r) => <button key={r || "all"} type="button" className="pill" aria-pressed={region === r} onClick={() => setRegion(r)}>{r || `${tr("Région", "Region")} : ${t("common.all")}`}</button>)}
        </div>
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
        <button type="button" className="btn2 !py-2" aria-pressed={desc} onClick={() => setDesc((d) => !d)}>{desc ? tr("Récents d'abord", "Newest first") : tr("Anciens d'abord", "Oldest first")}</button>
        {dirty && <button type="button" className="btn2 !py-2" onClick={() => { setRegion(""); setType(""); setStatus(""); }}>{t("common.reset")}</button>}
      </form>
      <p role="status" aria-live="polite" className="m-0 text-sm font-bold text-muted">{shown} / {events.length}</p>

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
                          <Badge tone="info">{regionLabel(e.region)}</Badge>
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

      {events.length < 15 && (
        <p className="m-0 rounded-2xl border-[3px] border-dashed border-[#b9cdf0] bg-white/60 px-4 py-3 text-center text-sm font-bold text-muted">
          {tr("Peu d'événements pour l'instant : la liste sera complétée avec les annonces du jeu.", "Few events for now: the list will be completed with in-game announcements.")}
        </p>
      )}

      <div className="rounded-2xl border-[3px] border-white bg-white/70 p-4 text-[13px] leading-relaxed text-muted">
        <p className="m-0 font-bold">{tr("Limites de la collecte", "Collection limits")}{collectedAt ? ` (${tr("relevé le", "collected on")} ${collectedAt})` : ""} :</p>
        {limits.length ? limits.map((l, i) => <p key={i} className="m-0 mt-1">{l}</p>) : <p className="m-0 mt-1">{tr("Liste probablement incomplète.", "The list is probably incomplete.")}</p>}
      </div>
    </>
  );
}
