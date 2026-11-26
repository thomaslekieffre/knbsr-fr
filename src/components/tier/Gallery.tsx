"use client";
import Link from "next/link";
import { useState } from "react";
import { useLang, useTr } from "@/i18n";
import { Badge, Notice, Panel } from "@/components/ui";
import { SCOPES, scopeSlug, type TierScope, type TierSlugs } from "@/lib/tierScope";
import { TierMini, type TierPlayer } from "./parts";

export type OfficialCard = { scope: TierScope; tiers: TierSlugs | null; patchName: string; date: string; draft: boolean; established: boolean };
export type HistoryRow = { id: string; name: string; date: string; draft: boolean; latest: boolean; globalEstablished: boolean };
export type CommunityCard = { id: string; title: string; author: string; date: string; scope: TierScope; tiers: TierSlugs; href: string | null; contact?: string };

const SOURCES = ["all", "official", "community"] as const;
type Source = (typeof SOURCES)[number];

export default function Gallery({ players, official, history, community }: { players: Record<string, TierPlayer>; official: OfficialCard[]; history: HistoryRow[]; community: CommunityCard[] }) {
  const tr = useTr();
  const { lang } = useLang();
  const [source, setSource] = useState<Source>("all");
  const [scope, setScope] = useState<"all" | TierScope>("all");
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const scopeName = (s: TierScope) => (s === "global" ? tr("Globale", "Global") : s);
  const SRC_LABEL: Record<Source, string> = { all: tr("Toutes", "All"), official: tr("Officielles", "Official"), community: tr("Communauté", "Community") };

  const off = source === "community" ? [] : official.filter((c) => scope === "all" || c.scope === scope);
  const com = source === "official" ? [] : community.filter((c) => scope === "all" || c.scope === scope);
  const showHistory = source !== "community";
  const showCommunity = source !== "official";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-[3px] border-white bg-white/80 p-4 shadow-[0_4px_14px_rgba(20,50,110,.12)]">
        <p className="m-0 max-w-2xl text-[15px] font-bold leading-relaxed text-[#33466f]">
          {tr("Une tier list globale et une par poste, mises à jour à chaque patch. Tu peux aussi composer la tienne et la partager avec un simple lien : tout reste dans ton navigateur.", "One global tier list and one per position, updated at every patch. You can also build your own and share it with a plain link: everything stays in your browser.")}
        </p>
        <Link href="/tier-list/creer" className="btn !px-8 !py-3.5 !text-lg">{tr("Créer ma tier list", "Create my tier list")}</Link>
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div role="group" aria-label={tr("Origine", "Origin")} className="flex flex-wrap gap-2">
          {SOURCES.map((s) => <button key={s} type="button" className="pill" aria-pressed={source === s} onClick={() => setSource(s)}>{SRC_LABEL[s]}</button>)}
        </div>
        <div role="group" aria-label={tr("Poste", "Position")} className="flex flex-wrap gap-2">
          <button type="button" className="pill" aria-pressed={scope === "all"} onClick={() => setScope("all")}>{tr("Tous", "All")}</button>
          {SCOPES.map((s) => <button key={s} type="button" className="pill" aria-pressed={scope === s} onClick={() => setScope(s)}>{scopeName(s)}</button>)}
        </div>
      </div>

      {source !== "community" && (
        <Panel title={tr("Tier lists officielles", "Official tier lists")} aside={official[0] ? `${tr("patch", "patch")} ${official[0].patchName}` : undefined}>
          <div className="p-5">
            {off.length === 0 ? <p className="m-0 font-bold text-muted">{tr("Aucune tier list officielle ne correspond à ce filtre.", "No official tier list matches this filter.")}</p> : (
              <ul className="m-0 grid list-none gap-5 p-0 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
                {off.map((c) => (
                  <li key={c.scope} className="card relative flex flex-col gap-3 rounded-2xl border-[3px] border-line bg-white p-3">
                    <TierMini tiers={c.tiers} players={players} />
                    <div className="flex flex-col gap-1">
                      <h3 className="m-0 text-lg font-black leading-tight">
                        <Link href={`/tier-list/${scopeSlug(c.scope)}`} className="after:absolute after:inset-0 after:rounded-2xl">
                          {c.scope === "global" ? tr("Tier list globale", "Global tier list") : `${tr("Tier list", "Tier list")} ${c.scope}`}
                        </Link>
                      </h3>
                      <p className="m-0 text-sm font-bold text-muted">{tr("Équipe du site", "Site team")} · {c.patchName} · {fmt(c.date)}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {c.draft && <Badge tone="warn">{tr("Brouillon", "Draft")}</Badge>}
                        {!c.established && <Badge tone="neutral">{c.scope === "global" ? tr("Pas encore établie", "Not established yet") : tr("Pas encore classée", "Not ranked yet")}</Badge>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      )}

      {showHistory && (
        <Panel title={tr("Historique des patchs", "Patch history")} aside={`${history.length} ${tr(history.length > 1 ? "versions conservées" : "version conservée", history.length > 1 ? "versions kept" : "version kept")}`}>
          <ul className="m-0 flex list-none flex-col gap-2 p-5">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
                <span className="font-black">{h.name}</span>
                <span className="text-sm font-bold text-muted">{fmt(h.date)}</span>
                {h.latest && <Badge tone="info">{tr("Actuel", "Current")}</Badge>}
                {h.draft && <Badge tone="warn">{tr("Brouillon", "Draft")}</Badge>}
                <span className="ml-auto flex flex-wrap gap-1.5">
                  {SCOPES.map((s) => (
                    <Link key={s} href={`/tier-list/${scopeSlug(s)}${h.latest ? "" : `?patch=${encodeURIComponent(h.id)}`}`} className="btn2 !min-h-[44px] !px-3 !py-1.5 !text-sm" aria-label={`${h.name} · ${s === "global" ? tr("globale", "global") : s}`}>{scopeName(s)}</Link>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {showCommunity && (
        <Panel title={tr("Tier lists de la communauté", "Community tier lists")}>
          <div className="flex flex-col gap-4 p-5">
            <Notice tone="info" title={tr("Comment ça marche", "How it works")}>
              <p className="m-0">{tr("Les tier lists de la communauté sont publiées par l'équipe après envoi du lien (Discord) ; la publication automatique viendra plus tard.", "Community tier lists are published by the team after you send the link (Discord); automatic publishing will come later.")}</p>
            </Notice>
            {community.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-2xl border-[3px] border-dashed border-line bg-soft p-6">
                <p className="m-0 font-black">{tr("Aucune pour l'instant, crée la tienne.", "None yet, create yours.")}</p>
                <Link href="/tier-list/creer" className="btn !py-2.5">{tr("Créer ma tier list", "Create my tier list")}</Link>
              </div>
            ) : com.length === 0 ? <p className="m-0 font-bold text-muted">{tr("Aucune tier list de la communauté ne correspond à ce filtre.", "No community tier list matches this filter.")}</p> : (
              <ul className="m-0 grid list-none gap-5 p-0 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
                {com.map((c) => (
                  <li key={c.id} className="card relative flex flex-col gap-3 rounded-2xl border-[3px] border-line bg-white p-3">
                    <TierMini tiers={c.tiers} players={players} />
                    <div className="flex flex-col gap-1">
                      <h3 className="m-0 text-lg font-black leading-tight">
                        {c.href ? <Link href={c.href} className="after:absolute after:inset-0 after:rounded-2xl">{c.title}</Link> : c.title}
                      </h3>
                      <p className="m-0 text-sm font-bold text-muted">{tr("par", "by")} {c.author} · {fmt(c.date)}</p>
                      <div className="flex flex-wrap gap-1.5"><Badge tone="info">{scopeName(c.scope)}</Badge></div>
                      {c.contact && <a href={c.contact} target="_blank" rel="noopener noreferrer" className="relative z-[1] w-fit text-sm font-bold text-blue-deep underline">{tr("Contacter l'auteur", "Contact the author")}<span className="sr-only"> ({tr("nouvel onglet", "new tab")})</span></a>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      )}
    </>
  );
}
