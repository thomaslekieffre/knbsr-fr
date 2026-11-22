"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useT, useTr } from "@/i18n";
import { players, schools } from "@/lib/data";
import { POSITIONS, type Position } from "@/lib/types";
import { RANK_ORDER, rankIdx } from "@/lib/ranks";
import Portrait from "./Portrait";
import { Badge, PageHeader } from "./ui";

type Sort = "name" | "position" | "rank" | "level" | "score";
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
const inputCls = "h-10 rounded-lg border border-border bg-surface px-3 text-sm";

export default function PlayerCatalog() {
  const t = useT();
  const tr = useTr();
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<Position | "">("");
  const [school, setSchool] = useState("");
  const [rank, setRank] = useState("");
  const [owned, setOwned] = useState<"" | "yes" | "no">("");
  const [sort, setSort] = useState<Sort>("name");
  const schoolList = useMemo(() => schools(), []);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    const r = players.filter((p) => {
      if (nq && !norm(`${p.name} ${p.school ?? ""} ${p.title ?? ""} ${p.tags.join(" ")}`).includes(nq)) return false;
      if (pos && p.position !== pos) return false;
      if (school && p.school !== school) return false;
      if (rank && p.testAccount.rank !== rank) return false;
      if (owned === "yes" && !p.testAccount.owned) return false;
      if (owned === "no" && p.testAccount.owned) return false;
      return true;
    });
    const cmp: Record<Sort, (a: (typeof r)[0], b: (typeof r)[0]) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      position: (a, b) => POSITIONS.indexOf(a.position ?? ("Z" as Position)) - POSITIONS.indexOf(b.position ?? ("Z" as Position)) || a.name.localeCompare(b.name),
      rank: (a, b) => rankIdx(a.testAccount.rank) - rankIdx(b.testAccount.rank) || a.name.localeCompare(b.name),
      level: (a, b) => (b.testAccount.level ?? -1) - (a.testAccount.level ?? -1) || a.name.localeCompare(b.name),
      score: (a, b) => (b.testAccount.score ?? -1) - (a.testAccount.score ?? -1) || a.name.localeCompare(b.name),
    };
    return [...r].sort(cmp[sort]);
  }, [q, pos, school, rank, owned, sort]);

  const reset = () => { setQ(""); setPos(""); setSchool(""); setRank(""); setOwned(""); setSort("name"); };

  return (
    <>
      <PageHeader
        title={t("nav.players")}
        lead={tr(
          "Roster de la version EU. Rang, niveau et score proviennent d'un compte de test : ce ne sont pas des statistiques intrinsèques.",
          "EU roster. Rank, level and score come from a test account: they are not intrinsic stats.",
        )}
      />
      <form role="search" className="mb-4 grid gap-3" onSubmit={(e) => e.preventDefault()}>
        <label className="grid gap-1 text-sm font-medium">
          {t("common.search")}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Nom, école, titre, tag…", "Name, school, title, tag…")} className={inputCls} />
        </label>
        <div role="group" aria-label={tr("Poste", "Position")} className="flex flex-wrap gap-2">
          {POSITIONS.map((p) => (
            <button key={p} type="button" aria-pressed={pos === p} onClick={() => setPos(pos === p ? "" : p)}
              className={`h-10 min-w-12 rounded-lg border px-3 text-sm font-semibold ${pos === p ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface hover:bg-surface-2"}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium">
            {tr("École", "School")}
            <select value={school} onChange={(e) => setSchool(e.target.value)} className={inputCls}>
              <option value="">{t("common.all")}</option>
              {schoolList.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {tr("Rang (compte test)", "Rank (test account)")}
            <select value={rank} onChange={(e) => setRank(e.target.value)} className={inputCls}>
              <option value="">{t("common.all")}</option>
              {RANK_ORDER.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {tr("Possédé (compte test)", "Owned (test account)")}
            <select value={owned} onChange={(e) => setOwned(e.target.value as "" | "yes" | "no")} className={inputCls}>
              <option value="">{t("common.all")}</option>
              <option value="yes">{tr("Oui", "Yes")}</option>
              <option value="no">{tr("Non", "No")}</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {tr("Tri", "Sort")}
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={inputCls}>
              <option value="name">{tr("Nom", "Name")}</option>
              <option value="position">{tr("Poste", "Position")}</option>
              <option value="rank">{tr("Rang", "Rank")}</option>
              <option value="level">{tr("Niveau", "Level")}</option>
              <option value="score">Score</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted" aria-live="polite">
          <span>{list.length} / {players.length} {tr("personnages", "characters")}</span>
          <button type="button" onClick={reset} className="underline">{t("common.reset")}</button>
        </div>
      </form>

      {list.length === 0 ? (
        <p className="py-8 text-center text-muted">{tr("Aucun personnage ne correspond.", "No character matches.")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <li key={p.slug}>
              <Link href={`/players/${p.slug}`} className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface p-3 hover:border-accent">
                <Portrait player={p} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-sm text-muted">{p.school ?? t("common.soon")}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Badge>{p.position ?? "?"}</Badge>
                    {p.testAccount.rank && <Badge tone="info">{p.testAccount.rank}</Badge>}
                    {p.testAccount.level != null && <Badge>Lv {p.testAccount.level}</Badge>}
                    {p.special && <Badge tone="warn">{tr("Spécial", "Special")}</Badge>}
                    {p.testAccount.owned === false && <Badge>{tr("Non possédé", "Not owned")}</Badge>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
