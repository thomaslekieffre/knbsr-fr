"use client";
import Link from "next/link";
import { useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import raw from "@/data/tips.json";
import { getPlayer } from "@/lib/data";
import { Badge, Card, PageHeader } from "./ui";

type Side = "offense" | "defense" | "team";
type Tip = { id: string; side: Side; title_fr: string; title_en: string; text_fr: string; text_en: string; source: string; players?: string[]; status?: string };
const tips = raw.tips as Tip[];

export default function TipsView() {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [side, setSide] = useState<"" | Side>("");
  const tabs: ["" | Side, string][] = [["", t("common.all")], ["offense", tr("Offensif", "Offense")], ["defense", tr("Défensif", "Defense")], ["team", tr("Équipe", "Team")]];
  const list = tips.filter((x) => !side || x.side === side);

  return (
    <>
      <PageHeader title={t("nav.tips")} lead={tr("Conseils tirés uniquement des données relevées ; chaque entrée cite sa source. Brouillon tant que non validé en jeu.", "Tips drawn only from the collected data; each entry cites its source. Draft until validated in-game.")} />
      <div role="group" aria-label={tr("Catégorie", "Category")} className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={`h-10 rounded-lg border px-3 text-sm font-semibold ${side === k ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface hover:bg-surface-2"}`}>{label}</button>
        ))}
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((x) => (
          <li key={x.id}>
            <Card className="h-full">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{lang === "fr" ? x.title_fr : x.title_en}</h2>
                <Badge tone="info">{tabs.find(([k]) => k === x.side)?.[1]}</Badge>
                {x.status !== "validated" && <Badge tone="warn">{t("common.draft")}</Badge>}
              </div>
              <p className="mt-2 text-sm">{lang === "fr" ? x.text_fr : x.text_en}</p>
              {x.players && (
                <p className="mt-2 text-sm text-muted">
                  {x.players.map((s, i) => <span key={s}>{i > 0 && ", "}{getPlayer(s) ? <Link className="underline" href={`/players/${s}`}>{getPlayer(s)!.name}</Link> : s}</span>)}
                </p>
              )}
              <p className="mt-2 text-xs text-muted">{t("common.source")} : {x.source}</p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
