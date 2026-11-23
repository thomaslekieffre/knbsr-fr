"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { Badge, Notice, PosTag } from "@/components/ui";
import { diffPatches, loc, patches, placements, tierOf } from "@/lib/tierlists";
import { TIERS, TIER_POS, type TierKey, type TierPos } from "@/lib/types";

export type TierPlayer = { slug: string; name: string; school?: string; position: string | null; hasPortrait?: boolean };

const TIER_BG: Record<string, string> = {
  S: "linear-gradient(#e8770a,#c85a00)", A: "linear-gradient(#e5565b,#c63238)", B: "linear-gradient(#a05be0,#7f37c4)",
  C: "linear-gradient(#2796d6,#146fa6)", D: "linear-gradient(#32b366,#1a8546)", unranked: "linear-gradient(#6b7794,#4f5c79)",
};
const short = (n: string) => { const w = n.split(" "); return w.length > 2 ? `${w[0]} ${w[w.length - 1]}` : w[w.length - 1]; };

export default function TierListView({ players }: { players: Record<string, TierPlayer> }) {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [patchId, setPatchId] = useState(patches[patches.length - 1]?.patch.id ?? "");
  const [pos, setPos] = useState<TierPos>("PG");
  const [view, setView] = useState<"tiers" | "changes">("tiers");
  const [sel, setSel] = useState<string | null>(null);

  const idx = Math.max(0, patches.findIndex((p) => p.patch.id === patchId));
  const cur = patches[idx];
  const prev = idx > 0 ? patches[idx - 1] : undefined;
  const isLatest = idx === patches.length - 1;
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  const tabs = useMemo(() => TIER_POS.filter((p) => p !== "?" || Object.keys(cur?.positions["?"] ?? {}).length > 0), [cur]);
  if (!cur) return <p>{t("common.soon")}</p>;

  const rows: TierKey[] = [...TIERS, "unranked"];
  const selected = sel ? players[sel] : null;
  const selPlacement = sel ? TIER_POS.flatMap((p) => [...TIERS, "unranked" as const].flatMap((k) => placements(cur, p, k))).find((e) => e.slug === sel) : undefined;
  const selTier = sel ? tierOf(cur, sel) : null;
  const reason = loc(selPlacement?.reason, lang);
  const notes = loc(cur.notes, lang);
  const changes = diffPatches(prev, cur, pos);
  const KIND = { new: tr("Nouveau", "New"), up: tr("Monté", "Up"), down: tr("Descendu", "Down"), removed: tr("Retiré du classement", "Dropped from ranking") };
  const rankedHere = TIERS.some((k) => placements(cur, pos, k).length > 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="group" aria-label={tr("Poste", "Position")} className="flex flex-wrap gap-2">
          {tabs.map((p) => <button key={p} type="button" className="pill !px-6 !text-base" aria-pressed={pos === p} onClick={() => { setPos(p); setSel(null); }}>{p === "?" ? tr("Poste ?", "Position ?") : p}</button>)}
        </div>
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
          <h2 className="panel-head m-0">{tr("Changements", "Changes")} · {pos}{prev && <span className="text-[15px] not-italic">{tr("depuis", "since")} {prev.patch.name}</span>}</h2>
          <div className="p-5">
            {!prev ? <p className="m-0 font-bold text-muted">{tr("Premier patch : aucun patch précédent à comparer.", "First patch: no previous patch to compare with.")}</p>
              : changes.length === 0 ? <p className="m-0 font-bold text-muted">{tr("Aucun changement à ce poste depuis le patch précédent.", "No change at this position since the previous patch.")}</p>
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
            {!rankedHere && <p className="m-0 rounded-xl bg-white/70 p-3 text-sm font-bold text-muted">{tr("Aucun perso classé à ce poste dans ce patch.", "No ranked character at this position in this patch.")}</p>}
            {rows.map((k) => {
              const list = placements(cur, pos, k);
              if (k === "unranked" && list.length === 0) return null;
              return (
                <section key={k} aria-label={k === "unranked" ? tr("Non classés", "Unranked") : `Tier ${k}`} className="flex min-h-[136px] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_5px_14px_rgba(20,50,110,.18)]">
                  <div className="flex w-[84px] shrink-0 items-center justify-center sm:w-[110px]" style={{ background: TIER_BG[k], clipPath: "polygon(0 0,100% 0,86% 100%,0 100%)" }}>
                    {k === "unranked"
                      ? <span className="px-2 text-center text-sm font-black italic leading-tight text-white">{tr("Non classés", "Unranked")}</span>
                      : <span className="text-6xl font-black italic text-white [text-shadow:0_3px_0_rgba(0,0,0,.25)] sm:text-7xl" aria-hidden="true">{k}</span>}
                  </div>
                  <ul className="m-0 flex flex-1 list-none flex-wrap items-center gap-3 p-3.5 pl-2">
                    {list.map((e) => {
                      const pl = players[e.slug];
                      if (!pl) return null;
                      const on = sel === e.slug;
                      return (
                        <li key={e.slug}>
                          <button type="button" onClick={() => setSel(e.slug)} aria-pressed={on} aria-label={pl.name} className="relative block w-[84px] overflow-hidden rounded-[10px] border-[3px] bg-slate text-left sm:w-24" style={{ borderColor: on ? "var(--orange-bright)" : "#fff", outline: on ? "2px solid var(--orange)" : undefined }}>
                            {pl.hasPortrait ? <Image src={`/portraits/${pl.slug}.jpg`} alt="" width={288} height={370} sizes="96px" className="block aspect-[288/340] w-full object-cover" /> : <span className="block aspect-[288/340]" />}
                            <PosTag pos={pl.position} size="sm" />
                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[rgba(10,16,36,.95)] px-[3px] pb-[3px] pt-3 text-center text-[11px] font-extrabold leading-[1.1] text-white">{short(pl.name)}</span>
                          </button>
                        </li>
                      );
                    })}
                    {list.length === 0 && <li className="text-sm font-bold text-muted">{tr("Aucun perso dans ce rang pour l'instant", "No character in this tier yet")}</li>}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4" aria-live="polite">
            <section className="panel">
              <h2 className="panel-head m-0 !text-lg">{tr("Perso sélectionné", "Selected character")}</h2>
              <div className="flex flex-col gap-3.5 p-5">
                {selected ? (
                  <>
                    <div className="flex items-center gap-3.5">
                      {selected.hasPortrait && <Image src={`/portraits/${selected.slug}.jpg`} alt={selected.name} width={92} height={118} className="h-auto w-[92px] rounded-[10px] border-[3px] border-white shadow-[0_3px_8px_rgba(20,50,110,.3)]" />}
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
                        <span className="break-words text-xs font-bold text-muted">{t("common.source")} : {/^https?:\/\//.test(selPlacement.source) ? <a className="text-blue-deep underline" href={selPlacement.source} target="_blank" rel="noopener noreferrer">{selPlacement.source.replace(/^https?:\/\//, "")}</a> : selPlacement.source}</span>
                      )}
                    </div>
                    <Link href={`/players/${selected.slug}`} className="btn self-start !py-2 !text-[15px]">{tr("Fiche complète", "Full profile")}</Link>
                  </>
                ) : <p className="m-0 text-sm font-bold text-muted">{tr("Sélectionne un perso pour voir sa justification et sa source.", "Select a character to see its reason and source.")}</p>}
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
