"use client";
import { useMemo, useState } from "react";
import { Badge, Panel } from "@/components/ui";
import { parseGuideText, serializeGuide } from "@/lib/admin/guideFile";
import { norm } from "@/lib/data";
import { blocksOf } from "./md";
import { getBundle, listDir, readFile } from "./api";
import { ConfirmDialog, Field, GRID, LoadState, OutcomeNotice, UndoButton, slugify, today, useApply, useLoad } from "./ui";

const CATEGORIES = ["bases", "attaque", "defense", "progression", "systemes"];
type Lang = { title: string; summary: string; source: string; body: string };
type Draft = { slug: string; isNew: boolean; category: string; status: string; players: string[]; fr: Lang; en: Lang; backups: { fr: number; en: number } };
const blank = (): Lang => ({ title: "", summary: "", source: "", body: "" });

async function load() {
  const [dir, bundle] = await Promise.all([listDir("content/guides"), getBundle()]);
  const files = dir.ok ? dir.files : [];
  const slugs = new Map<string, { fr: number; en: number }>();
  for (const f of files) {
    const m = /^(.+)\.(fr|en)\.md$/.exec(f.name);
    if (!m) continue;
    const e = slugs.get(m[1]) ?? { fr: -1, en: -1 };
    e[m[2] as "fr" | "en"] = f.backups;
    slugs.set(m[1], e);
  }
  return { slugs: [...slugs.keys()].sort(), players: bundle.players };
}

export default function GuidesAdmin() {
  const { data, error, loading, reload } = useLoad(load);
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [d, setD] = useState<Draft | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"fr" | "en">("fr");
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [pick, setPick] = useState("");

  const open = async (slug: string, isNew = false) => {
    setOutcome(null);
    try {
      const out: Draft = { slug, isNew, category: "bases", status: "draft", players: [], fr: blank(), en: blank(), backups: { fr: 0, en: 0 } };
      for (const lang of ["fr", "en"] as const) {
        const f = await readFile(`content/guides/${slug}.${lang}.md`);
        if (!f.ok) throw new Error(f.error);
        out.backups[lang] = f.backups;
        const p = f.content ? parseGuideText(f.content) : null;
        if (p) {
          out[lang] = { title: p.meta.title ?? "", summary: p.meta.summary ?? "", source: p.meta.source ?? "", body: p.body };
          if (lang === "fr") { out.category = p.meta.category ?? "bases"; out.status = p.meta.status ?? "draft"; out.players = (p.meta.players ?? "").split(",").map((x) => x.trim()).filter(Boolean); }
        }
      }
      setD(out);
      setTab("fr");
      setPreview(false);
    } catch (e) {
      setOutcome({ kind: "error", text: (e as Error).message });
    }
  };

  const save = async () => {
    if (!d) return;
    const mk = (l: Lang) => serializeGuide({ ...l, category: d.category, status: d.status, updated: today(), players: d.players }, l.body);
    const ok = await run(
      [{ path: `content/guides/${d.slug}.fr.md`, content: mk(d.fr) }, { path: `content/guides/${d.slug}.en.md`, content: mk(d.en) }],
      `Guide « ${d.fr.title} » enregistré (FR + EN, date de mise à jour : ${today()}).`,
    );
    if (ok) await open(d.slug);
  };

  const list = useMemo(() => (data?.slugs ?? []).filter((s) => !q || norm(s).includes(norm(q))), [data, q]);
  const set = (p: Partial<Draft>) => setD((x) => (x ? { ...x, ...p } : x));
  const setLang = (p: Partial<Lang>) => setD((x) => (x ? { ...x, [tab]: { ...x[tab], ...p } } : x));
  const cur = d ? d[tab] : null;
  const playerName = (slug: string) => data?.players.find((p) => p.slug === slug)?.name ?? slug;

  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={loading} error={error} />
      <OutcomeNotice outcome={outcome} />
      {data && (
        <>
          <Panel title="Guides" aside={`${data.slugs.length}`}>
            <div className="flex flex-col gap-4 p-5">
              <Field label="Rechercher" className="max-w-[420px]"><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {list.map((s) => <li key={s}><button type="button" className="pill !min-h-[44px] !px-4" aria-pressed={d?.slug === s} onClick={() => void open(s)}>{s}</button></li>)}
                {list.length === 0 && <li className="font-bold text-muted">Aucun guide.</li>}
              </ul>
              <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const s = slugify(newSlug); if (s) { setNewSlug(""); void open(s, !data.slugs.includes(s)); } }}>
                <Field label="Nouveau guide (identifiant)" hint="Devient le nom des fichiers <identifiant>.fr.md et .en.md." className="min-w-[260px] flex-1"><input className="input" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} /></Field>
                <button type="submit" className="btn2 !min-h-[44px] !py-2" disabled={!slugify(newSlug)}>Créer</button>
              </form>
            </div>
          </Panel>

          {d && cur && (
            <Panel title={`Guide : ${d.slug}`} aside={<Badge tone={d.status === "validated" ? "ok" : "warn"}>{d.status === "validated" ? "validé" : "brouillon"}</Badge>}>
              <form className="flex flex-col gap-5 p-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
                <div className={GRID}>
                  <Field label="Catégorie"><select className="input" value={d.category} onChange={(e) => set({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
                  <Field label="Statut"><select className="input" value={d.status} onChange={(e) => set({ status: e.target.value })}><option value="draft">draft (non validé en jeu)</option><option value="validated">validated</option></select></Field>
                  <Field label="Joueurs liés">
                    <span className="flex flex-wrap gap-2">
                      <select className="input min-w-0 flex-1" value={pick} onChange={(e) => setPick(e.target.value)}>
                        <option value="">Ajouter un joueur…</option>
                        {data.players.filter((p) => !d.players.includes(p.slug)).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                      </select>
                      <button type="button" className="btn2 !min-h-[44px] !py-1.5" disabled={!pick} onClick={() => { set({ players: [...d.players, pick] }); setPick(""); }}>Ajouter</button>
                    </span>
                  </Field>
                </div>
                {d.players.length > 0 && (
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Joueurs liés">
                    {d.players.map((s) => <li key={s}><button type="button" className="pill !min-h-[44px] !px-3" onClick={() => set({ players: d.players.filter((x) => x !== s) })} aria-label={`Retirer ${playerName(s)}`}>{playerName(s)} ×</button></li>)}
                  </ul>
                )}
                <div role="group" aria-label="Langue" className="flex gap-2">
                  {(["fr", "en"] as const).map((l) => <button key={l} type="button" className="pill !min-h-[44px] !px-5" aria-pressed={tab === l} onClick={() => setTab(l)}>{l === "fr" ? "Français" : "English"}</button>)}
                </div>
                <div className={GRID}>
                  <Field label={`Titre (${tab.toUpperCase()}) *`}><input className="input" value={cur.title} required onChange={(e) => setLang({ title: e.target.value })} /></Field>
                  <Field label={`Résumé (${tab.toUpperCase()}) *`}><input className="input" value={cur.summary} required onChange={(e) => setLang({ summary: e.target.value })} /></Field>
                  <Field label={`Source (${tab.toUpperCase()}) *`} hint="Ce qui a été relevé, version du jeu."><input className="input" value={cur.source} required onChange={(e) => setLang({ source: e.target.value })} /></Field>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-black">Texte (markdown)</span>
                  <button type="button" className="pill !min-h-[44px] !px-4" aria-pressed={preview} onClick={() => setPreview(!preview)}>Aperçu</button>
                </div>
                {preview ? <div className="prose-game rounded-xl border-2 border-line bg-soft p-4">{blocksOf(cur.body)}</div> : (
                  <textarea className="input min-h-[360px] font-mono !text-[13px] leading-snug" aria-label="Texte du guide en markdown" value={cur.body} onChange={(e) => setLang({ body: e.target.value })} spellCheck />
                )}
                <p className="m-0 text-sm font-bold text-muted">Les deux langues sont écrites ensemble (FR + EN obligatoires) ; la date de mise à jour est celle d&apos;aujourd&apos;hui.</p>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className="btn !py-2.5" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer le guide"}</button>
                  <UndoButton path={`content/guides/${d.slug}.${tab}.md`} backups={Math.max(0, d.backups[tab])} busy={busy} onUndo={(p) => void undo(p).then(() => open(d.slug))} />
                  {!d.isNew && <button type="button" className="btn2 !py-2.5" onClick={() => setConfirmDelete(true)} disabled={busy}>Supprimer le guide</button>}
                  <button type="button" className="btn2 !py-2.5" onClick={() => setD(null)}>Fermer</button>
                </div>
              </form>
            </Panel>
          )}
        </>
      )}
      <ConfirmDialog open={confirmDelete} title="Supprimer ce guide ?" confirmLabel="Supprimer" onCancel={() => setConfirmDelete(false)}
        onConfirm={() => { const x = d; setConfirmDelete(false); if (x) void run([{ path: `content/guides/${x.slug}.fr.md`, content: null }, { path: `content/guides/${x.slug}.en.md`, content: null }], `Guide ${x.slug} supprimé.`).then((ok) => { if (ok) setD(null); }); }}>
        <p className="m-0">Les fichiers {d?.slug}.fr.md et {d?.slug}.en.md seront supprimés. Annulation possible par fichier juste après (bouton « Annuler la dernière modification », une langue à la fois).</p>
      </ConfirmDialog>
    </div>
  );
}
