"use client";
import { useEffect, useState } from "react";
import { Notice, Panel } from "@/components/ui";
import { listDir, readFile, type DirList } from "./api";
import { ConfirmDialog, Field, LoadState, OutcomeNotice, UndoButton, useApply } from "./ui";

const FIXED = ["data/events.json", "data/codes.json", "data/hidden-events.json", "data/roadmap-forecast.json"];
const DIRS = ["data/tierlists", "data/community-tierlists", "data/players", "content/guides"];

/** Éditeur brut d'un fichier de la liste blanche (prévision des bannières, dépannage). Validation identique aux autres écrans. */
export default function FilesAdmin() {
  const [path, setPath] = useState("data/roadmap-forecast.json");
  const [custom, setCustom] = useState("");
  const [text, setText] = useState("");
  const [exists, setExists] = useState(true);
  const [backups, setBackups] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lists, setLists] = useState<Record<string, DirList>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const apply = (r: Awaited<ReturnType<typeof readFile>>) => {
    if (!r.ok) { setError(r.error); return; }
    setError(null);
    setText(r.content ?? "");
    setExists(r.exists);
    setBackups(r.backups);
  };
  const load = async (p = path) => {
    try { apply(await readFile(p)); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  const go = (p: string) => { setOutcome(null); setLoading(true); setPath(p); };
  const loadLists = async () => {
    const out: Record<string, DirList> = {};
    for (const d of DIRS) { try { out[d] = await listDir(d); } catch { /* affiché vide */ } }
    setLists(out);
  };
  const { busy, outcome, setOutcome, run, undo } = useApply(async () => { await load(); await loadLists(); });
  useEffect(() => {
    let alive = true;
    readFile(path).then((r) => { if (alive) apply(r); }).catch((e: Error) => { if (alive) setError(e.message); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [path]);
  useEffect(() => {
    let alive = true;
    (async () => { const out: Record<string, DirList> = {}; for (const d of DIRS) { try { out[d] = await listDir(d); } catch { /* vide */ } } if (alive) setLists(out); })();
    return () => { alive = false; };
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <Notice tone="info" title="Éditeur avancé">
        <p className="m-0">Pour les fichiers sans écran dédié (prévision des bannières) ou pour un dépannage. Le contenu est validé avec les mêmes schémas que partout ailleurs avant d&apos;être écrit.</p>
      </Notice>
      <Panel title="Fichier">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Fichier courant" className="min-w-[260px] flex-1">
              <select className="input" value={FIXED.includes(path) ? path : ""} onChange={(e) => { if (e.target.value) go(e.target.value); }}>
                <option value="">— autre fichier —</option>
                {FIXED.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Ou ouvrir / créer un chemin" className="min-w-[260px] flex-1"><input className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="data/tierlists/mon-patch.json" /></Field>
            <button type="button" className="btn2 !min-h-[44px] !py-2" onClick={() => go(custom.trim())} disabled={!custom.trim()}>Ouvrir</button>
          </div>
          {DIRS.map((d) => (
            <details key={d}>
              <summary className="cursor-pointer font-black">{d} ({lists[d]?.ok ? lists[d].files.length : "…"})</summary>
              <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                {lists[d]?.ok && lists[d].files.map((f) => <li key={f.path}><button type="button" className="pill !min-h-[44px] !px-3" aria-pressed={path === f.path} onClick={() => go(f.path)}>{f.name}</button></li>)}
              </ul>
            </details>
          ))}
        </div>
      </Panel>
      <Panel title={path} aside={exists ? undefined : "nouveau fichier"}>
        <div className="flex flex-col gap-4 p-5">
          <LoadState loading={loading} error={error} />
          {!error && (
            <>
              <label className="field">Contenu
                <textarea className="input min-h-[420px] font-mono !text-[13px] leading-snug" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn !py-2.5" disabled={busy || loading} onClick={() => void run([{ path, content: text }], `${path} enregistré.`)}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
                <UndoButton path={path} backups={backups} busy={busy} onUndo={(p) => void undo(p)} />
                {exists && /^(data\/(tierlists|community-tierlists|players)|content\/guides)\//.test(path) && <button type="button" className="btn2 !py-2.5" onClick={() => setConfirmDelete(true)} disabled={busy}>Supprimer le fichier</button>}
              </div>
            </>
          )}
          <OutcomeNotice outcome={outcome} />
        </div>
      </Panel>
      <ConfirmDialog open={confirmDelete} title="Supprimer ce fichier ?" confirmLabel="Supprimer" onCancel={() => setConfirmDelete(false)} onConfirm={() => { setConfirmDelete(false); void run([{ path, content: null }], `${path} supprimé.`); }}>
        <p className="m-0">{path} sera supprimé du projet. La version précédente est gardée : « Annuler la dernière modification » la restaure.</p>
      </ConfirmDialog>
    </div>
  );
}
