"use client";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { applyOps, undoFile, type ApplyOp } from "./api";

/** Boîte de confirmation accessible (élément <dialog> modal : focus piégé, Échap, aria-labelledby). */
export function ConfirmDialog({ open, title, children, confirmLabel = "Confirmer", danger = true, onConfirm, onCancel }: {
  open: boolean; title: string; children: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`} onCancel={(e) => { e.preventDefault(); onCancel(); }} onClose={() => { if (open) onCancel(); }}
      className="m-auto w-[min(92vw,460px)] rounded-2xl border-4 border-white bg-white p-0 shadow-[0_12px_40px_rgba(10,20,50,.45)] backdrop:bg-[rgba(10,20,50,.55)]">
      <div className="flex flex-col gap-4 p-6">
        <h2 id={`${id}-t`} className="m-0 text-xl font-black">{title}</h2>
        <div id={`${id}-d`} className="text-sm font-bold leading-relaxed text-ink">{children}</div>
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="btn2 !min-h-[44px] !py-2" onClick={onCancel} autoFocus>Annuler</button>
          <button type="button" className={`btn !min-h-[44px] !py-2 ${danger ? "!bg-none !bg-[var(--red)] !shadow-[0_3px_0_#7a1810]" : ""}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}

export type Outcome = { kind: "ok" | "error"; text: string; details?: string[] } | null;

/** Bandeau de résultat : erreurs (role=alert) ou confirmation (role=status). */
export function OutcomeNotice({ outcome }: { outcome: Outcome }) {
  if (!outcome) return null;
  const bad = outcome.kind === "error";
  return (
    <div role={bad ? "alert" : "status"} className={`rounded-2xl border-[3px] p-4 text-sm ${bad ? "border-[#f1b0a8] bg-[#fdecea] text-[#7a1810]" : "border-[#9fdcb5] bg-[#e3f6ea] text-[#0f6a33]"}`}>
      <p className="m-0 font-black">{outcome.text}</p>
      {outcome.details && outcome.details.length > 0 && (
        <ul className="m-0 mt-2 grid list-disc gap-1 pl-5 font-bold">{outcome.details.map((d, i) => <li key={i} className="break-words">{d}</li>)}</ul>
      )}
    </div>
  );
}

/** Applique des opérations d'écriture ; expose l'état de chargement et le résultat. */
export function useApply(onDone?: () => void | Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const run = async (ops: ApplyOp[], success: string): Promise<boolean> => {
    setBusy(true);
    setOutcome(null);
    try {
      const r = await applyOps(ops);
      if (r.ok) {
        setOutcome({ kind: "ok", text: success, details: r.build.output.split("\n").filter(Boolean).slice(-2) });
        await onDone?.();
        return true;
      }
      setOutcome({ kind: "error", text: r.stage === "validation" ? "Rien n'a été écrit : corrige les champs suivants." : "L'enregistrement a échoué.", details: r.errors });
      return false;
    } catch (e) {
      setOutcome({ kind: "error", text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const undo = async (path: string): Promise<boolean> => {
    setBusy(true);
    setOutcome(null);
    try {
      const r = await undoFile(path);
      if (r.ok) {
        setOutcome({ kind: "ok", text: r.result === "removed" ? "Dernière modification annulée (fichier supprimé, car il venait d'être créé)." : "Dernière modification annulée : version précédente restaurée." });
        await onDone?.();
        return true;
      }
      setOutcome({ kind: "error", text: r.error });
      return false;
    } catch (e) {
      setOutcome({ kind: "error", text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, outcome, setOutcome, run, undo };
}

/** Bouton « Annuler la dernière modification » d'un fichier (désactivé sans sauvegarde). */
export function UndoButton({ path, backups, busy, onUndo }: { path: string; backups: number; busy?: boolean; onUndo: (path: string) => void }) {
  return (
    <button type="button" className="btn2 !min-h-[44px] !py-1.5" disabled={busy || backups === 0} onClick={() => onUndo(path)} title={backups ? `${backups} version(s) précédente(s) gardée(s)` : "Aucune version précédente"}>
      Annuler la dernière modification{backups ? ` (${backups})` : ""}
    </button>
  );
}

/** Chargement de données asynchrones avec état de chargement / erreur. */
export function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  const reload = useCallback(async () => {
    try { setData(await ref.current()); setError(null); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let alive = true;
    ref.current().then((d) => { if (alive) { setData(d); setError(null); } }).catch((e: Error) => { if (alive) setError(e.message); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { data, error, loading, reload };
}

export function LoadState({ loading, error }: { loading: boolean; error: string | null }) {
  if (error) return <p role="alert" className="m-0 rounded-2xl border-[3px] border-[#f1b0a8] bg-[#fdecea] p-4 font-bold text-[#7a1810]">{error}</p>;
  if (loading) return <p role="status" className="m-0 font-bold text-muted">Chargement…</p>;
  return null;
}

export const today = () => new Date().toISOString().slice(0, 10);

export const slugify = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`field ${className}`}>
      {label}
      {children}
      {hint && <span className="text-xs font-bold text-muted">{hint}</span>}
    </label>
  );
}

export const GRID = "grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]";
