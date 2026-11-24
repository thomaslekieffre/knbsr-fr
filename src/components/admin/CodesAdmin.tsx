"use client";
import { useState } from "react";
import { Badge, Panel } from "@/components/ui";
import { codeStatus, sortCodes } from "@/lib/codes";
import { getBundle, jsonText, readFile, type CodeRow } from "./api";
import { ConfirmDialog, Field, GRID, LoadState, OutcomeNotice, UndoButton, today, useApply, useLoad } from "./ui";

type Form = { original: string | null; code: string; reward: string; region: string; expires: string; permanent: boolean; verified: boolean; added: string; source: string };
const EMPTY = (): Form => ({ original: null, code: "", reward: "", region: "eu", expires: "", permanent: false, verified: false, added: today(), source: "" });

const STATE_LABEL = { expired: ["Périmé", "neutral"], limited: ["Durée limitée", "warn"], permanent: ["Permanent", "ok"], open: ["Actif", "ok"], unverified: ["Non vérifié", "info"] } as const;

/** Aperçu du statut calculé exactement comme sur le site (src/lib/codes.ts). */
function statusBadge(c: Pick<CodeRow, "expires" | "verified" | "permanent">) {
  const s = codeStatus(c, today());
  const [label, tone] = STATE_LABEL[s.state];
  return <Badge tone={tone}>{label}{s.state === "limited" ? ` · J-${s.daysLeft}` : ""}</Badge>;
}

export default function CodesAdmin() {
  const { data, error, loading, reload } = useLoad(getBundle);
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [form, setForm] = useState<Form | null>(null);
  const [toDelete, setToDelete] = useState<CodeRow | null>(null);
  const set = (p: Partial<Form>) => setForm((f) => (f ? { ...f, ...p } : f));

  /** Relit le fichier pour conserver `_note` et tout champ inconnu. */
  const write = async (mutate: (codes: Record<string, unknown>[]) => Record<string, unknown>[], text: string) => {
    const f = await readFile("data/codes.json");
    if (!f.ok || f.content === null) { setOutcome({ kind: "error", text: f.ok ? "data/codes.json introuvable." : f.error }); return false; }
    const j = JSON.parse(f.content) as { codes: Record<string, unknown>[] };
    j.codes = mutate(j.codes);
    return run([{ path: "data/codes.json", content: jsonText(j) }], text);
  };

  const save = async () => {
    if (!form) return;
    const entry: Record<string, unknown> = {
      code: form.code.trim(), reward: form.reward.trim() || null, region: form.region.trim() || "unknown",
      expires: form.permanent ? null : form.expires || null, permanent: form.permanent, verified: form.verified, added: form.added, source: form.source.trim(),
    };
    const ok = await write((codes) => {
      const at = form.original === null ? -1 : codes.findIndex((c) => c.code === form.original);
      if (at >= 0) { const next = [...codes]; next[at] = { ...codes[at], ...entry }; return next; }
      return [...codes, entry];
    }, form.original === null ? `Code ${entry.code} ajouté.` : `Code ${entry.code} modifié.`);
    if (ok) setForm(null);
  };

  const sorted = data ? sortCodes(data.codes, today()) : [];
  const preview = form ? { expires: form.permanent ? null : form.expires || null, verified: form.verified, permanent: form.permanent } : null;
  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={loading} error={error} />
      <OutcomeNotice outcome={outcome} />
      {data && (
        <>
          {form && (
            <Panel title={form.original === null ? "Nouveau code" : `Modifier : ${form.original}`}>
              <form className="flex flex-col gap-4 p-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
                <div className={GRID}>
                  <Field label="Code *"><input className="input" value={form.code} onChange={(e) => set({ code: e.target.value })} required maxLength={40} /></Field>
                  <Field label="Récompense"><input className="input" value={form.reward} onChange={(e) => set({ reward: e.target.value })} placeholder="Diamants ×100, Or ×200…" /></Field>
                  <Field label="Région"><input className="input" value={form.region} onChange={(e) => set({ region: e.target.value })} /></Field>
                  <Field label="Dernier jour de validité" hint="Jour inclus. Ignoré si le code est permanent."><input className="input" type="date" value={form.permanent ? "" : form.expires} disabled={form.permanent} onChange={(e) => set({ expires: e.target.value })} /></Field>
                  <Field label="Date d'ajout"><input className="input" type="date" value={form.added} onChange={(e) => set({ added: e.target.value })} required /></Field>
                  <Field label="Source *"><input className="input" value={form.source} onChange={(e) => set({ source: e.target.value })} required placeholder="https://…" /></Field>
                </div>
                <div className="flex flex-wrap items-center gap-6 font-bold">
                  <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={form.permanent} onChange={(e) => set({ permanent: e.target.checked })} /> Permanent</label>
                  <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={form.verified} onChange={(e) => set({ verified: e.target.checked })} /> Vérifié sur le serveur EU</label>
                  {preview && <span className="flex items-center gap-2 text-sm">Statut calculé : {statusBadge(preview)}</span>}
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className="btn !py-2.5" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
                  <button type="button" className="btn2 !py-2.5" onClick={() => setForm(null)}>Fermer</button>
                </div>
              </form>
            </Panel>
          )}
          <Panel title="Codes cadeau" aside={`${data.codes.length}`}>
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn !py-2.5" onClick={() => { setOutcome(null); setForm(EMPTY()); }}>Nouveau code</button>
                <UndoButton path="data/codes.json" backups={data.backups.codes} busy={busy} onUndo={(p) => void undo(p)} />
              </div>
              <div className="scroll-x">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead><tr className="border-b-2 border-line text-muted"><th className="p-2">Code</th><th className="p-2">Récompense</th><th className="p-2">Fin</th><th className="p-2">Statut</th><th className="p-2">Vérifié</th><th className="p-2">Ajouté</th><th className="p-2"><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {sorted.map((c) => (
                      <tr key={c.code} className="border-b border-line align-top">
                        <th scope="row" className="p-2 font-black">{c.code}</th>
                        <td className="p-2 font-bold">{c.reward ?? <span className="text-muted">inconnue</span>}</td>
                        <td className="p-2 font-bold">{c.permanent ? "permanent" : c.expires ?? "—"}</td>
                        <td className="p-2">{statusBadge(c)}</td>
                        <td className="p-2 font-bold">{c.verified ? "oui" : "non"}</td>
                        <td className="p-2 font-bold">{c.added}</td>
                        <td className="p-2"><span className="flex flex-wrap gap-2">
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => { setOutcome(null); setForm({ original: c.code, code: c.code, reward: c.reward ?? "", region: c.region, expires: c.expires ?? "", permanent: !!c.permanent, verified: c.verified, added: c.added, source: c.source }); }} aria-label={`Modifier ${c.code}`}>Modifier</button>
                          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => setToDelete(c)} aria-label={`Supprimer ${c.code}`}>Supprimer</button>
                        </span></td>
                      </tr>
                    ))}
                    {sorted.length === 0 && <tr><td colSpan={7} className="p-3 font-bold text-muted">Aucun code.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>
        </>
      )}
      <ConfirmDialog open={!!toDelete} title="Supprimer ce code ?" confirmLabel="Supprimer"
        onConfirm={() => { const c = toDelete; setToDelete(null); if (c) void write((codes) => codes.filter((x) => x.code !== c.code), `Code ${c.code} supprimé.`); }} onCancel={() => setToDelete(null)}>
        <p className="m-0">Le code {toDelete?.code} sera retiré de data/codes.json. Tu pourras annuler juste après.</p>
      </ConfirmDialog>
    </div>
  );
}
