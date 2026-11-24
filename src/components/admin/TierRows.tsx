"use client";
import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import { Panel } from "@/components/ui";
import { PlayerTile, ROW_CLS, TierLabel, type TierPlayer } from "@/components/tier/parts";
import { norm } from "@/lib/data";

/** Rangs + banque de joueurs, réutilisés par l'éditeur de patch officiel et celui des listes communautaires (même logique que le créateur public : sélection puis rang, ou glisser-déposer). */
export default function TierRows({ rows, slugs, players, bank, onMove, detail, flagged }: {
  rows: string[]; slugs: Record<string, string[]>; players: Record<string, TierPlayer>; bank: string[];
  onMove: (slug: string, to: string | null) => void; detail?: (slug: string, row: string | null) => ReactNode; flagged?: (slug: string) => boolean;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [over, setOver] = useState<string | null>(null);
  const selRow = sel ? rows.find((k) => slugs[k]?.includes(sel)) ?? null : null;
  const label = (k: string) => (k === "unranked" ? "Non classés" : k);

  const filtered = useMemo(() => {
    const nq = norm(q.trim());
    return bank.filter((s) => players[s] && (!nq || norm(players[s].name).includes(nq))).sort((a, b) => players[a].name.localeCompare(players[b].name));
  }, [bank, players, q]);

  const move = (slug: string, to: string | null) => { onMove(slug, to); if (to === null) setSel(null); };
  const dragStart = (slug: string) => (e: DragEvent) => { e.dataTransfer.setData("text/plain", slug); e.dataTransfer.effectAllowed = "move"; };
  const dropOn = (to: string | null) => (e: DragEvent) => { e.preventDefault(); setOver(null); const s = e.dataTransfer.getData("text/plain"); if (s && players[s]) move(s, to); };
  const dragOver = (t: string) => (e: DragEvent) => { e.preventDefault(); if (over !== t) setOver(t); };
  const tile = (slug: string, row: string | null) => (
    <li key={slug} className="relative">
      <PlayerTile player={players[slug]} selected={sel === slug} onClick={() => setSel(sel === slug ? null : slug)} draggable onDragStart={dragStart(slug)} label={`${players[slug].name}${row ? `, ${label(row)}` : ", dans la banque"}`} />
      {flagged?.(slug) && <span className="absolute -right-1 -top-1 z-[1] rounded-full bg-[var(--orange-bright)] px-1.5 text-xs font-black text-white" title="Justification ou source manquante" aria-label="Justification ou source manquante">!</span>}
    </li>
  );

  return (
    <div className="flex flex-col gap-4">
      {sel && players[sel] && (
        <section aria-label="Joueur sélectionné" className="sticky top-2 z-10 flex flex-col gap-3 rounded-2xl border-[3px] border-[var(--orange-bright)] bg-[#fff4e6] p-3 shadow-[0_6px_18px_rgba(20,50,110,.25)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-black">{players[sel].name}{selRow ? ` · ${label(selRow)}` : ""}</span>
            <span className="flex flex-wrap gap-2" role="group" aria-label="Déplacer vers un rang">
              {rows.map((k) => <button key={k} type="button" className="btn2 !min-h-[44px] !px-4 !py-1.5" aria-pressed={selRow === k} onClick={() => move(sel, k)}>{label(k)}</button>)}
            </span>
            {selRow && <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => move(sel, null)}>Retirer</button>}
            <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => setSel(null)}>Désélectionner</button>
          </div>
          {detail?.(sel, selRow)}
        </section>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-3">
          {rows.map((k) => (
            <section key={k} aria-label={`Rang ${label(k)}`} className={`${ROW_CLS} ${over === k ? "!border-[var(--orange-bright)]" : ""}`} onDragOver={dragOver(k)} onDragLeave={() => setOver(null)} onDrop={dropOn(k)}>
              <TierLabel k={k} />
              <ul className="m-0 flex flex-1 list-none flex-wrap items-center gap-3 p-3.5 pl-2">
                {(slugs[k] ?? []).map((s) => players[s] && tile(s, k))}
                {sel && selRow !== k && <li><button type="button" className="btn2 !min-h-[44px] !py-2" onClick={() => move(sel, k)}>Placer ici</button></li>}
                {(slugs[k] ?? []).length === 0 && !sel && <li className="text-sm font-bold text-muted">Aucun joueur</li>}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3" onDragOver={dragOver("bank")} onDragLeave={() => setOver(null)} onDrop={dropOn(null)}>
          <Panel title="Banque de joueurs" aside={`${filtered.length}`} className={over === "bank" ? "!border-[var(--orange-bright)]" : ""}>
            <div className="flex flex-col gap-3 p-4">
              <label className="field">Rechercher<input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom du joueur" /></label>
              <ul className="m-0 flex max-h-[520px] list-none flex-wrap gap-2.5 overflow-y-auto p-1">
                {filtered.map((s) => tile(s, null))}
                {filtered.length === 0 && <li className="text-sm font-bold text-muted">Aucun joueur hors liste.</li>}
              </ul>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
