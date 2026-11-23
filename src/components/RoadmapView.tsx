"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { players, roadmap } from "@/lib/data";
import type { RoadmapEntry } from "@/lib/types";
import { Badge, Card, Notice, PageHeader } from "./ui";

const TYPE_LABEL: Record<RoadmapEntry["type"], [string, string]> = {
  gacha: ["Gacha", "Gacha"],
  collab: ["Collab", "Collab"],
  anniversaire: ["Anniversaire", "Anniversary"],
  event: ["Événement", "Event"],
};
const inputCls = "h-10 rounded-lg border border-border bg-surface px-3 text-sm";

export default function RoadmapView() {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [region, setRegion] = useState<"" | RoadmapEntry["region"]>("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const fmt = (d: string | null) => (d ? new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : t("common.soon"));
  const bySlug = (name: string) => players.find((p) => p.name === name);

  const groups = useMemo(() => {
    const list = roadmap.filter((e) => (!region || e.region === region) && (!type || e.type === type) && (!status || e.status === status));
    const m = new Map<string, RoadmapEntry[]>();
    for (const e of list) {
      const k = e.start ? e.start.slice(0, 7) : "";
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()].sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)));
  }, [region, type, status]);

  const monthLabel = (k: string) => (k ? new Date(k + "-01T00:00:00").toLocaleDateString(locale, { month: "long", year: "numeric" }) : t("common.soon"));

  return (
    <>
      <PageHeader title={t("nav.roadmap")} lead={tr("Calendrier des sorties relevées. Seules les annonces officielles sont « confirmées » ; « estimation » signale une date dont l'année ou le jour est déduit.", "Release calendar as collected. Only official announcements are “confirmed”; “estimate” flags a date whose year or day is inferred."))} />
      <div className="mb-4">
        <Notice tone="info" title={tr("Décalage JP → global : non déterminable", "JP → global offset: cannot be determined")}>
          <p>
            {tr(
              "Le contenu global ne reprend pas l'ordre JP et aucun décalage fiable ne peut en être déduit. Les dates JP sont données à titre d'historique uniquement.",
              "Global content does not follow the JP order and no reliable offset can be derived. JP dates are shown as history only.",
            )}
          </p>
          <p className="mt-1">
            {tr(
              "Une théorie communautaire suppose que la version globale suit l'ordre du serveur NA (1 portail toutes les 2 semaines pour les 3 premiers, puis 1 toutes les 3 semaines). Elle n'est pas confirmée ; aucune date EU n'est estimée ici.",
              "A community theory assumes the global version follows the NA server order (1 portal every 2 weeks for the first 3, then 1 every 3 weeks). It is unconfirmed; no EU date is estimated here.",
            )}{" "}
            <Link href="/sources#theorie-sortie" className="underline">{tr("Voir la théorie et ses sources", "See the theory and its sources")}</Link>
          </p>
        </Notice>
      </div>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Badge tone="ok">{t("common.confirmed")}</Badge>
        <Badge tone="warn">{t("common.estimated")}</Badge>
      </div>
      <div className="mb-6 grid grid-cols-3 gap-3 sm:max-w-xl">
        <label className="grid gap-1 text-sm font-medium">{tr("Région", "Region")}
          <select value={region} onChange={(e) => setRegion(e.target.value as "" | RoadmapEntry["region"])} className={inputCls}>
            <option value="">{t("common.all")}</option><option>JP</option><option>GLOBAL</option><option>SEA</option><option>EU</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">Type
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
            <option value="">{t("common.all")}</option>
            {Object.entries(TYPE_LABEL).map(([k, [f, e]]) => <option key={k} value={k}>{tr(f, e)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">{tr("Statut", "Status")}
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
            <option value="">{t("common.all")}</option>
            <option value="confirmed">{t("common.confirmed")}</option>
            <option value="estimated">{t("common.estimated")}</option>
          </select>
        </label>
      </div>

      {roadmap.length === 0 ? (
        <Notice tone="info" title={tr("Roadmap vide pour l'instant", "Roadmap empty for now")}>
          {tr("Aucune entrée : ajoute-en dans data/roadmap.json ou fournis roadmap_jp.json (voir README).", "No entries yet: add some to data/roadmap.json or provide roadmap_jp.json (see README).")}
        </Notice>
      ) : groups.length === 0 ? (
        <p className="py-8 text-center text-muted">{tr("Aucune entrée pour ces filtres.", "No entry for these filters.")}</p>
      ) : (
        groups.map(([k, list]) => (
          <section key={k} className="mb-6">
            <h2 className="mb-2 text-lg font-semibold capitalize">{monthLabel(k)}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map((e, i) => (
                <li key={e.name + e.start + e.region + i}>
                  <Card className="h-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{e.name}</span>
                      <Badge>{e.region}</Badge>
                      <Badge>{tr(...TYPE_LABEL[e.type])}</Badge>
                      <Badge tone={e.status === "confirmed" ? "ok" : "warn"}>{e.status === "confirmed" ? t("common.confirmed") : t("common.estimated")}</Badge>
                    </div>
                    <p className="mt-1 text-sm">{fmt(e.start)}{e.end && ` → ${fmt(e.end)}`}</p>
                    {e.players.length > 0 && (
                      <p className="mt-1 text-sm text-muted">
                        {e.players.map((n, j) => <span key={n}>{j > 0 && ", "}{bySlug(n) ? <Link className="underline" href={`/players/${bySlug(n)!.slug}`}>{n}</Link> : n}</span>)}
                      </p>
                    )}
                    {e.source && <p className="mt-1 text-xs text-muted">{t("common.source")} : {e.source}</p>}
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
