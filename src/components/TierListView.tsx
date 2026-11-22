"use client";
import Link from "next/link";
import { useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import tierJson from "@/data/tierlist.json";
import { getPlayer, players } from "@/lib/data";
import { POSITIONS, type Position, type TierList } from "@/lib/types";
import Portrait from "./Portrait";
import { Badge, Notice, PageHeader } from "./ui";

const tierData = tierJson as unknown as TierList;

export default function TierListView() {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [pos, setPos] = useState<Position>("PG");
  const draft = tierData.status !== "validated";
  const entries = tierData.entries.filter((e) => e.position === pos);
  const ranked = new Set(entries.map((e) => e.slug));
  const unranked = players.filter((p) => p.position === pos && !ranked.has(p.slug));
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "long" });

  return (
    <>
      <PageHeader title={t("nav.tier")} lead={tr("Classement par poste, avec justification pour chaque perso.", "Ranking per position, with a justification for each character.")}>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {draft && <Badge tone="warn">{t("common.draft")}</Badge>}
          <span className="text-muted">{tr("Mise à jour", "Updated")} : {tierData.updated ? fmt(tierData.updated) : t("common.soon")}</span>
        </p>
      </PageHeader>
      {draft && (
        <Notice title={tr("Données non confirmées", "Unconfirmed data")}>
          {tr("Cette tier list est un brouillon : elle n'est pas validée et ne doit pas être prise pour un avis définitif.", "This tier list is a draft: it is not validated and should not be taken as final.")}
        </Notice>
      )}

      <div role="tablist" aria-label={tr("Poste", "Position")} className="my-4 flex gap-2">
        {POSITIONS.map((p) => (
          <button key={p} role="tab" aria-selected={pos === p} onClick={() => setPos(p)}
            className={`h-10 min-w-12 rounded-lg border px-3 text-sm font-semibold ${pos === p ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface hover:bg-surface-2"}`}>
            {p}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="grid gap-3">
        {tierData.tiers.map((tier) => {
          const list = entries.filter((e) => e.tier === tier);
          return (
            <section key={tier} aria-label={`Tier ${tier}`} className="flex gap-3 rounded-xl border border-border bg-surface p-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent text-xl font-bold text-accent-fg">{tier}</span>
              {list.length ? (
                <ul className="grid flex-1 gap-2">
                  {list.map((e) => {
                    const p = getPlayer(e.slug);
                    if (!p) return null;
                    const reason = lang === "fr" ? e.reason_fr : e.reason_en;
                    return (
                      <li key={e.slug} className="flex items-start gap-2">
                        <Portrait player={p} size={40} />
                        <div className="text-sm">
                          <Link href={`/players/${p.slug}`} className="font-semibold underline">{p.name}</Link>
                          <p className="text-muted">{reason || t("common.soon")}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="self-center text-sm text-muted">—</p>}
            </section>
          );
        })}
        <section className="rounded-xl border border-dashed border-border p-3">
          <h2 className="font-semibold">{tr("Non classés", "Unranked")} <span className="text-sm font-normal text-muted">({t("common.soon")})</span></h2>
          {unranked.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {unranked.map((p) => <li key={p.slug}><Link href={`/players/${p.slug}`} className="rounded-lg border border-border bg-surface px-2 py-1 text-sm hover:border-accent">{p.name}</Link></li>)}
            </ul>
          ) : <p className="mt-1 text-sm text-muted">—</p>}
        </section>
      </div>
    </>
  );
}
