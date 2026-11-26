"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { Badge, Notice } from "@/components/ui";
import { loc, patches } from "@/lib/tierlists";
import { ROUTE_SCOPES, diffScope, entriesOf, hasEntries, hasGlobal, isRanked, scopeSlug, tierIn, type TierScope } from "@/lib/tierScope";
import { TIERS, type TierKey } from "@/lib/types";
import { PlayerTile, ROW_CLS, TierLabel, type TierPlayer } from "./parts";

export type { TierPlayer };

export default function TierListView({ players, scope, initialPatchId }: { players: Record<string, TierPlayer>; scope: TierScope; initialPatchId?: string }) {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [patchId, setPatchId] = useState(patches.some((p) => p.patch.id === initialPatchId) ? initialPatchId! : patches[patches.length - 1]?.patch.id ?? "");
  const [view, setView] = useState<"tiers" | "changes">("tiers");
  const [sel, setSel] = useState<string | null>(null);
  const isGlobal = scope === "global";
  const scopeLabel = isGlobal ? tr("Globale", "Global") : scope === "?" ? tr("Poste ?", "Position ?") : scope;

  const idx = Math.max(0, patches.findIndex((p) => p.patch.id === patchId));
  const cur = patches[idx];
  const prev = idx > 0 ? patches[idx - 1] : undefined;
  const isLatest = idx === patches.length - 1;
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  if (!cur) return <p>{t("common.soon")}</p>;
  const tabs = ROUTE_SCOPES.filter((p) => p !== "?" || hasEntries(cur, "?") || scope === "?");

  const rows: TierKey[] = [...TIERS, "unranked"];
  const selected = sel ? players[sel] : null;
  const selPlacement = sel ? rows.flatMap((k) => entriesOf(cur, scope, k)).find((e) => e.slug === sel) : undefined;
  const selTier = sel ? tierIn(cur, scope, sel) : null;
  const reason = loc(selPlacement?.reason, lang);
  const notes = loc(cur.notes, lang);
  const changes = diffScope(prev, cur, scope);
  const KIND = { new: tr("Nouveau", "New"), up: tr("Monté", "Up"), down: tr("Descendu", "Down"), removed: tr("Retiré du classement", "Dropped from ranking") };
  const rankedHere = isRanked(cur, scope);
  const globalMissing = isGlobal && !hasGlobal(cur);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <nav aria-label={tr("Périmètre de la tier list", "Tier list scope")} className="flex flex-wrap gap-2">
          {tabs.map((p) => <Link key={p} href={`/tier-list/${scopeSlug(p)}${patchId !== patches[patches.length - 1]?.patch.id ? `?patch=${encodeURIComponent(patchId)}` : ""}`} className="pill !px-6 !text-base" aria-current={p === scope ? "page" : undefined}>{p === "global" ? tr("Globale", "Global") : p === "?" ? tr("Poste ?", "Position ?") : p}</Link>)}
        </nav>
        <label className="field">{tr("Patch", "Patch")}
          <select className="input" value={patchId} onChange={(e) => { setPatchId(e.target.value); setSel(null); }}>
            {[...patches].reverse().map((p, i) => <option key={p.patch.id} value={p.patch.id}>{p.patch.name}{i === 0 ? ` – ${tr("dernier", "latest")}` : ""}{p.draft ? ` (${tr("brouillon", "draft")})` : ""}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {cur.draft && <span className="rounded-full bg-[#9a4a00] px-3 py-1 text-xs font-black uppercase tracking-wide text-white">{tr("Brouillon · à valider", "Draft · to be validated")}</span>}
        <span className="text-sm font-bold text-muted">{cur.patch.region} · {fmt(cur.patch.date)}{!isLatest && ` · ${tr("version précédente", "older version")}`}</span>
      </div>
      {cur.draft && (
        <Notice tone="warn" title={tr("Classement non validé", "Ranking not validated")}>
          <p className="m-0">{tr("Ce patch est un brouillon : tant qu'il est marqué ainsi, ses rangs (s'il y en a) ne sont pas validés. Chaque placement affiche sa justification et sa source.", "This patch is a draft: while it is marked so, its tiers (if any) are not validated. Each placement shows its reason and source.")}</p>
        </Notice>
      )}
      {notes && <p className="m-0 max-w-3xl text-[15px] font-bold leading-relaxed text-[#33466f]">{notes}</p>}

      <div role="group" aria-label={tr("Vue", "View")} className="flex flex-wrap gap-2">
        <button type="button" className="btn2 !py-2" aria-pressed={view === "tiers"} onClick={() => setView("tiers")}>{tr("Classement", "Tiers")}</button>
        <button type="button" className="btn2 !py-2" aria-pressed={view === "changes"} onClick={() => setView("changes")}>{tr("Changements depuis le patch précédent", "Changes since previous patch")}</button>
      </div>

      {view === "changes" ? (
        <section aria-label={tr("Changements", "Changes")} className="panel">
          <h2 className="panel-head m-0">{tr("Changements", "Changes")} · {scopeLabel}{prev && <span className="text-[15px] not-italic">{tr("depuis", "since")} {prev.patch.name}</span>}</h2>
          <div className="p-5">
            {!prev ? <p className="m-0 font-bold text-muted">{tr("Premier patch : aucun patch précédent à comparer.", "First patch: no previous patch to compare with.")}</p>
              : changes.length === 0 ? <p className="m-0 font-bold text-muted">{tr("Aucun changement dans cette tier list depuis le patch précédent.", "No change in this tier list since the previous patch.")}</p>
              : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {changes.map((c) => (
                    <li key={c.slug} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
                      <Badge tone={c.kind === "up" ? "ok" : c.kind === "down" ? "warn" : "info"}>{c.kind === "up" ? "▲ " : c.kind === "down" ? "▼ " : ""}{KIND[c.kind]}</Badge>
                      <Link href={`/players/${c.slug}`} className="font-black underline">{players[c.slug]?.name ?? c.slug}</Link>
                      <span className="text-sm font-bold text-muted">{c.from && c.from !== "unranked" ? c.from : tr("non classé", "unranked")} → {c.to && c.to !== "unranked" ? c.to : tr("non classé", "unranked")}</span>
                    </li>
                  ))}
                </ul>
              )}
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-3">
            {globalMissing
              ? <Notice tone="info" title={tr("Pas encore établie", "Not established yet")}><p className="m-0">{tr("La tier list globale (tous postes confondus) n'est pas encore établie pour ce patch : elle est publiée à la main, jamais déduite des classements par poste.", "The global tier list (all positions) has not been established for this patch yet: it is published by hand, never derived from the per-position rankings.")}</p></Notice>
              : !rankedHere && <p className="m-0 rounded-xl bg-white/70 p-3 text-sm font-bold text-muted">{isGlobal ? tr("Aucun joueur classé dans la globale pour ce patch.", "No ranked player in the global list for this patch.") : tr("Aucun joueur classé à ce poste dans ce patch.", "No ranked player at this position in this patch.")}</p>}
            {!globalMissing && rows.map((k) => {
              const list = entriesOf(cur, scope, k);
              if (k === "unranked" && list.length === 0) return null;
              return (
                <section key={k} aria-label={k === "unranked" ? tr("Non classés", "Unranked") : `Tier ${k}`} className={ROW_CLS}>
                  <TierLabel k={k} />
                  <ul className="m-0 flex flex-1 list-none flex-wrap items-center gap-3 p-3.5 pl-2">
                    {list.map((e) => {
                      const pl = players[e.slug];
                      if (!pl) return null;
                      return <li key={e.slug}><PlayerTile player={pl} selected={sel === e.slug} onClick={() => setSel(e.slug)} /></li>;
                    })}
                    {list.length === 0 && <li className="text-sm font-bold text-muted">{tr("Aucun joueur dans ce rang pour l'instant", "No player in this tier yet")}</li>}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4" aria-live="polite">
            <section className="panel">
              <h2 className="panel-head m-0 !text-lg">{tr("Joueur sélectionné", "Selected player")}</h2>
              <div className="flex flex-col gap-3.5 p-5">
                {selected ? (
                  <>
                    <div className="flex items-center gap-3.5">
                      {selected.hasPortrait && <Image src={`/portraits/${selected.slug}.png`} alt={selected.name} width={92} height={118} className="h-auto w-[92px] rounded-[10px] border-[3px] border-white bg-[#b9d3f3] shadow-[0_3px_8px_rgba(20,50,110,.3)]" />}
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[22px] font-black leading-tight">{selected.name}</span>
                        <span className="text-sm font-extrabold text-muted">{[selected.school, selected.position].filter(Boolean).join(" · ")}</span>
                        {selTier && <span className="text-sm font-black text-blue-deep">{selTier === "unranked" ? tr("Non classé", "Unranked") : `Tier ${selTier}`}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 rounded-xl border-2 border-line bg-soft p-3.5">
                      <span className="text-xs font-black uppercase tracking-wider text-blue-deep">{tr("Pourquoi ce rang", "Why this tier")}</span>
                      <span className="text-sm leading-relaxed text-[#33466f]">{reason ?? tr("Justification : à venir. Chaque placement citera sa source.", "Reason: coming soon. Each placement will cite its source.")}</span>
                      {selPlacement?.source && (
                        <span className="break-words text-xs font-bold text-muted">{t("common.source")} : {/^https?:\/\//.test(selPlacement.source) ? <a className="text-blue-deep underline" href={selPlacement.source} target="_blank" rel="noopener noreferrer">{selPlacement.source.replace(/^https?:\/\//, "")}<span className="sr-only"> ({lang === "fr" ? "nouvel onglet" : "new tab"})</span></a> : selPlacement.source}</span>
                      )}
                    </div>
                    <Link href={`/players/${selected.slug}`} className="btn self-start !py-2 !text-[15px]">{tr("Fiche complète", "Full profile")}</Link>
                  </>
                ) : <p className="m-0 text-sm font-bold text-muted">{tr("Sélectionne un joueur pour voir sa justification et sa source.", "Select a player to see their reason and source.")}</p>}
              </div>
            </section>
            <div className="rounded-2xl border-[3px] border-[#ffd9a8] bg-[#fff4e6] p-5">
              <span className="text-xs font-black uppercase tracking-wider text-[#8f4300]">{tr("Comment on classe", "How we rank")}</span>
              <p className="m-0 mt-2 text-sm leading-relaxed text-[#5a3a12]">{tr("Un rang reflète un avis daté et sourcé, pas une vérité : il bouge à chaque patch. Chaque version de la tier list est conservée ; le sélecteur de patch permet de comparer.", "A tier reflects a dated, sourced opinion, not a truth: it moves with every patch. Each version of the tier list is kept; use the patch selector to compare.")}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
