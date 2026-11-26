"use client";
import { useMemo, useState } from "react";
import { useT, useTr } from "@/i18n";
import { norm } from "@/lib/data";
import { POSITIONS, type Position } from "@/lib/types";
import PlayerCard, { type CardPlayer } from "./PlayerCard";

type Sort = "name" | "position";

export default function PlayerCatalog({ players, schools }: { players: CardPlayer[]; schools: string[] }) {
  const t = useT();
  const tr = useTr();
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<Position | "">("");
  const [school, setSchool] = useState("");
  const [sort, setSort] = useState<Sort>("name");

  const list = useMemo(() => {
    const nq = norm(q.trim());
    const r = players.filter((p) => {
      if (nq && !norm(`${p.name} ${p.school ?? ""} ${p.title ?? ""} ${p.tags.join(" ")}`).includes(nq)) return false;
      if (pos && p.position !== pos) return false;
      if (school && p.school !== school) return false;
      return true;
    });
    const byName = (a: CardPlayer, b: CardPlayer) => a.name.localeCompare(b.name);
    const cmp: Record<Sort, (a: CardPlayer, b: CardPlayer) => number> = {
      name: byName,
      position: (a, b) => POSITIONS.indexOf(a.position ?? ("Z" as Position)) - POSITIONS.indexOf(b.position ?? ("Z" as Position)) || byName(a, b),
    };
    return [...r].sort(cmp[sort]);
  }, [players, q, pos, school, sort]);

  const reset = () => { setQ(""); setPos(""); setSchool(""); setSort("name"); };
  const dirty = q || pos || school || sort !== "name";

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3.5 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-5">
        <label className="field min-w-[220px] flex-[1_1_240px]">
          {t("common.search")}
          <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Nom, école, tag…", "Name, school, tag…")} />
        </label>
        <div role="group" aria-label={tr("Poste", "Position")} className="flex flex-wrap gap-2">
          {(["", ...POSITIONS] as const).map((p) => (
            <button key={p || "all"} type="button" className="pill" aria-pressed={pos === p} onClick={() => setPos(p)}>
              {p || t("common.all")}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="field">{tr("École", "School")}
            <select className="input" value={school} onChange={(e) => setSchool(e.target.value)}>
              <option value="">{t("common.all")}</option>
              {schools.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="field">{tr("Tri", "Sort")}
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="name">{tr("Nom", "Name")}</option>
              <option value="position">{tr("Poste", "Position")}</option>
            </select>
          </label>
        </div>
        {dirty && <button type="button" className="btn2 !py-2" onClick={reset}>{t("common.reset")}</button>}
      </form>

      <p role="status" aria-live="polite" className="m-0 text-sm font-bold text-muted">{list.length} / {players.length}</p>
      {list.length === 0 ? (
        <p className="py-10 text-center font-bold text-muted">{t("common.noResult")}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 sm:gap-[18px] md:grid-cols-4 xl:grid-cols-5 min-[1400px]:grid-cols-6">
          {list.map((p, i) => <li key={p.slug}><PlayerCard p={p} priority={i < 4} /></li>)}
        </ul>
      )}
    </>
  );
}
