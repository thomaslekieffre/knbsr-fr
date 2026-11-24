"use client";
import { useMemo, useState } from "react";
import { Badge, Panel } from "@/components/ui";
import { norm } from "@/lib/data";
import { getBundle, jsonText, type EventRow } from "./api";
import { ConfirmDialog, Field, GRID, LoadState, OutcomeNotice, UndoButton, slugify, useApply, useLoad } from "./ui";

type Form = { original: string | null; id: string; name: string; type: string; start: string; end: string; status: "confirmed" | "theory"; region: string; players: string; sources: string; note: string };
type Row = EventRow & { origin: "manuel" | "extrait" | "prévision"; displayed: boolean };

const EMPTY: Form = { original: null, id: "", name: "", type: "event", start: "", end: "", status: "theory", region: "EU", players: "", sources: "", note: "" };
const toForm = (e: EventRow, original: string | null): Form => ({
  original, id: e.id, name: e.name, type: e.type ?? "event", start: e.start ?? "", end: e.end ?? "", status: e.status === "confirmed" ? "confirmed" : "theory",
  region: (e.region ?? "EU").toUpperCase(), players: (e.players ?? []).join("\n"), sources: (e.sources ?? []).join("\n"), note: e.note ?? "",
});
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export default function EventsAdmin() {
  const { data, error, loading, reload } = useLoad(getBundle);
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [form, setForm] = useState<Form | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [region, setRegion] = useState("");
  const [origin, setOrigin] = useState("");
  const [toDelete, setToDelete] = useState<Row | null>(null);

  const rows: Row[] = useMemo(() => {
    if (!data) return [];
    const hidden = new Set(data.hidden);
    const manualIds = new Set(data.manualEvents.map((e) => e.id));
    const shown = new Set(data.events.map((e) => e.id));
    const manual: Row[] = data.manualEvents.map((e) => ({ ...e, origin: "manuel", displayed: shown.has(e.id) && !hidden.has(e.id) }));
    const other: Row[] = data.events.filter((e) => !manualIds.has(e.id)).map((e) => ({ ...e, origin: e.indicative ? "prévision" : "extrait", displayed: true }));
    return [...manual, ...other].sort((a, b) => (b.start ?? "").localeCompare(a.start ?? "") || a.name.localeCompare(b.name));
  }, [data]);

  const filtered = rows.filter((r) => {
    if (q && !norm(`${r.name} ${r.id}`).includes(norm(q))) return false;
    if (status && r.status !== status) return false;
    if (region === "EU" && (r.region ?? "EU").toUpperCase() !== "EU") return false;
    if (region === "other" && (r.region ?? "EU").toUpperCase() === "EU") return false;
    if (origin && r.origin !== origin) return false;
    return true;
  });

  const writeManual = (list: unknown[], text: string) => run([{ path: "data/events.json", content: jsonText(list) }], text);

  const save = async () => {
    if (!form || !data) return;
    const start = form.start.trim();
    const id = form.id.trim() || slugify(`${start || "tbd"}-${form.region}-${form.name}`).slice(0, 90);
    const entry: Record<string, unknown> = {
      id, name: form.name.trim(), type: form.type.trim() || "event", start: start || null, end: form.end.trim() || null,
      players: lines(form.players), region: form.region.trim().toUpperCase(), status: form.status, sources: lines(form.sources),
    };
    if (form.note.trim()) entry.note = form.note.trim();
    const list = [...data.manualEvents] as Record<string, unknown>[];
    const at = form.original === null ? -1 : list.findIndex((e) => e.id === form.original);
    if (at >= 0) list[at] = { ...list[at], ...entry, ...(form.note.trim() ? {} : { note: undefined }) };
    else list.push(entry);
    const ok = await writeManual(list.map((e) => JSON.parse(JSON.stringify(e))), form.original === null ? `Événement « ${entry.name} » ajouté.` : `Événement « ${entry.name} » modifié.`);
    if (ok) setForm(null);
  };

  const remove = async (r: Row) => {
    if (!data) return;
    setToDelete(null);
    await writeManual(data.manualEvents.filter((e) => e.id !== r.id), `Événement « ${r.name} » supprimé.`);
  };
  const setHidden = (ids: string[], text: string) => run([{ path: "data/hidden-events.json", content: jsonText([...new Set(ids)].sort()) }], text);

  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const badge = (r: Row) => (r.origin === "manuel" ? <Badge tone="info">manuel</Badge> : r.origin === "prévision" ? <Badge tone="warn">prévision</Badge> : <Badge>extrait</Badge>);

  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={loading} error={error} />
      <OutcomeNotice outcome={outcome} />
      {data && (
        <>
          {form && (
            <Panel title={form.original === null ? "Nouvel événement" : `Modifier : ${form.original}`}>
              <form className="flex flex-col gap-4 p-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
                <div className={GRID}>
                  <Field label="Nom *"><input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} required maxLength={200} /></Field>
                  <Field label="Identifiant" hint="Laisse vide pour le générer (date-région-nom). Lettres minuscules, chiffres, tirets."><input className="input" value={form.id} onChange={(e) => set({ id: e.target.value })} maxLength={90} /></Field>
                  <Field label="Type" hint="gacha, collab, anniversaire, event, player…"><input className="input" value={form.type} onChange={(e) => set({ type: e.target.value })} /></Field>
                  <Field label="Début"><input className="input" type="date" value={form.start} onChange={(e) => set({ start: e.target.value })} /></Field>
                  <Field label="Fin (facultative)"><input className="input" type="date" value={form.end} onChange={(e) => set({ end: e.target.value })} /></Field>
                  <Field label="Statut">
                    <select className="input" value={form.status} onChange={(e) => set({ status: e.target.value as Form["status"] })}>
                      <option value="theory">Théorie (non confirmé)</option>
                      <option value="confirmed">Confirmé (annonce officielle)</option>
                    </select>
                  </Field>
                  <Field label="Région" hint="Seule la région EU est affichée sur le site."><input className="input" value={form.region} onChange={(e) => set({ region: e.target.value })} /></Field>
                </div>
                <div className={GRID}>
                  <Field label="Joueurs concernés (un nom complet par ligne)"><textarea className="input min-h-[96px]" value={form.players} onChange={(e) => set({ players: e.target.value })} /></Field>
                  <Field label="Sources (un lien par ligne)"><textarea className="input min-h-[96px]" value={form.sources} onChange={(e) => set({ sources: e.target.value })} /></Field>
                  <Field label="Note"><textarea className="input min-h-[96px]" value={form.note} onChange={(e) => set({ note: e.target.value })} /></Field>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className="btn !py-2.5" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
                  <button type="button" className="btn2 !py-2.5" onClick={() => setForm(null)}>Fermer</button>
                </div>
              </form>
            </Panel>
          )}

          <Panel title="Événements" aside={`${filtered.length} / ${rows.length}`}>
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-end gap-3">
                <Field label="Rechercher" className="min-w-[200px] flex-1"><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou identifiant" /></Field>
                <Field label="Statut"><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Tous</option><option value="confirmed">Confirmé</option><option value="theory">Théorie</option></select></Field>
                <Field label="Région"><select className="input" value={region} onChange={(e) => setRegion(e.target.value)}><option value="">Toutes</option><option value="EU">EU</option><option value="other">Autres (non affichées)</option></select></Field>
                <Field label="Origine"><select className="input" value={origin} onChange={(e) => setOrigin(e.target.value)}><option value="">Toutes</option><option value="manuel">Manuel</option><option value="extrait">Extrait</option><option value="prévision">Prévision</option></select></Field>
                <button type="button" className="btn !py-2.5" onClick={() => { setOutcome(null); setForm({ ...EMPTY }); }}>Nouvel événement</button>
                <UndoButton path="data/events.json" backups={data.backups.events} busy={busy} onUndo={(p) => void undo(p)} />
              </div>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {filtered.map((r) => (
                  <li key={`${r.origin}-${r.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="m-0 break-words font-black">{r.name}</p>
                      <p className="m-0 break-all text-xs font-bold text-muted">{r.id} · {r.start ?? "sans date"}{r.end ? ` → ${r.end}` : ""}</p>
                    </div>
                    {badge(r)}
                    <Badge tone={r.status === "confirmed" ? "ok" : "neutral"}>{r.status === "confirmed" ? "confirmé" : "théorie"}</Badge>
                    <Badge tone={(r.region ?? "EU").toUpperCase() === "EU" ? "info" : "warn"}>{(r.region ?? "EU").toUpperCase()}</Badge>
                    {!r.displayed && <Badge tone="warn">non affiché</Badge>}
                    <span className="flex flex-wrap gap-2">
                      {r.origin === "manuel" ? (
                        <>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => { setOutcome(null); setForm(toForm(r, r.id)); }}>Modifier</button>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => { setOutcome(null); setForm({ ...toForm(r, null), id: `${r.id}-copie`.slice(0, 90), name: `${r.name} (copie)` }); }}>Dupliquer</button>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => setToDelete(r)} aria-label={`Supprimer ${r.name}`}>Supprimer</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => { setOutcome(null); setForm({ ...toForm(r, null), region: "EU" }); }} title="Crée une entrée manuelle de même identifiant, prioritaire sur l'extraction">Surcharger</button>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => void setHidden([...data.hidden, r.id], `Événement « ${r.name} » masqué.`)}>Masquer</button>
                        </>
                      )}
                    </span>
                  </li>
                ))}
                {filtered.length === 0 && <li className="font-bold text-muted">Aucun événement ne correspond.</li>}
              </ul>
            </div>
          </Panel>

          <Panel title="Événements masqués" aside={`${data.hidden.length}`}>
            <div className="flex flex-col gap-3 p-5">
              <p className="m-0 text-sm font-bold text-muted">Ces identifiants (data/hidden-events.json) sont ignorés à l&apos;affichage ; les extractions d&apos;origine ne sont pas modifiées.</p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {data.hidden.map((id) => (
                  <li key={id} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
                    <code className="min-w-0 flex-1 break-all text-sm font-bold">{id}</code>
                    <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => void setHidden(data.hidden.filter((x) => x !== id), "Événement de nouveau affiché.")}>Réafficher</button>
                  </li>
                ))}
                {data.hidden.length === 0 && <li className="font-bold text-muted">Aucun événement masqué.</li>}
              </ul>
              <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const id = String(f.get("hid") ?? "").trim(); if (id) void setHidden([...data.hidden, id], `« ${id} » masqué.`); e.currentTarget.reset(); }}>
                <Field label="Masquer un identifiant" className="min-w-[240px] flex-1"><input name="hid" className="input" placeholder="2026-xx-eu-…" /></Field>
                <button type="submit" className="btn2 !min-h-[44px] !py-2" disabled={busy}>Masquer</button>
                <UndoButton path="data/hidden-events.json" backups={data.backups.hidden} busy={busy} onUndo={(p) => void undo(p)} />
              </form>
            </div>
          </Panel>
        </>
      )}
      <ConfirmDialog open={!!toDelete} title="Supprimer cet événement ?" confirmLabel="Supprimer" onConfirm={() => toDelete && void remove(toDelete)} onCancel={() => setToDelete(null)}>
        <p className="m-0">« {toDelete?.name} » sera retiré de data/events.json. Tu pourras annuler cette suppression juste après avec « Annuler la dernière modification ».</p>
      </ConfirmDialog>
    </div>
  );
}
