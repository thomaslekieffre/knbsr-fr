"use client";
import { useMemo, useState } from "react";
import { Badge, Panel } from "@/components/ui";
import { norm } from "@/lib/data";
import { getBundle, jsonText, readFile, type PlayerRow } from "./api";
import { ConfirmDialog, Field, GRID, LoadState, OutcomeNotice, UndoButton, slugify, useApply, useLoad } from "./ui";

type SkillD = { slot: string; name: string; description: string; talent_text: string; is_ultimate: boolean; type: string };
type BondD = { name: string; progress: string; activated: boolean; members: string; description: string };
type Draft = { slug: string; exists: boolean; backups: number; raw: Record<string, unknown>; name: string; position: string; school: string; title: string; cv: string; tags: string; special: boolean; skills: SkillD[]; bonds: BondD[] };

const POS = ["", "PG", "SG", "SF", "PF", "C"];
const s = (v: unknown) => (typeof v === "string" ? v : "");
const missing = (p: PlayerRow) => p.skills.filter((k) => !k.description).length;

function toDraft(slug: string, merged: PlayerRow | undefined, manual: Record<string, unknown> | null, backups: number): Draft {
  const raw = manual ?? { slug, name: merged?.name ?? slug };
  const rawSkills = Array.isArray(raw.skills) ? (raw.skills as Record<string, unknown>[]) : null;
  const rawBonds = Array.isArray(raw.bonds) ? (raw.bonds as Record<string, unknown>[]) : null;
  return {
    slug, exists: !!manual, backups, raw,
    name: s(raw.name) || merged?.name || slug,
    position: s(raw.position) && raw.position !== "?" ? s(raw.position) : manual ? "" : merged?.position ?? "",
    school: s(raw.school) || (manual ? "" : merged?.school ?? ""), title: s(raw.title) || (manual ? "" : merged?.title ?? ""), cv: s(raw.cv) || (manual ? "" : merged?.cv ?? ""),
    tags: (Array.isArray(raw.tags) ? (raw.tags as string[]) : manual ? [] : merged?.tags ?? []).join(", "),
    special: raw.special === true || (!manual && merged?.special === true),
    // À défaut de compétences dans le fichier manuel, on part de la fiche fusionnée (noms/ordre/ultime déjà connus).
    skills: (rawSkills ?? merged?.skills.map((k) => ({ slot: k.slot, name: k.name, description: k.description, talent_text: k.talentText, is_ultimate: k.isUltimate, type: k.type })) ?? []).map((k) => ({
      slot: typeof k.slot === "number" ? String(k.slot) : "", name: s(k.name), description: s(k.description), talent_text: s(k.talent_text), is_ultimate: k.is_ultimate === true, type: s(k.type),
    })),
    bonds: (rawBonds ?? merged?.bonds ?? []).map((b) => ({
      name: s(b.name), progress: s(b.progress), activated: b.activated === true, members: (Array.isArray(b.members) ? (b.members as string[]) : []).join("\n"), description: s(b.description),
    })),
  };
}

function fromDraft(d: Draft): Record<string, unknown> {
  const out: Record<string, unknown> = { ...d.raw, slug: d.slug, name: d.name.trim() };
  const put = (k: string, v: unknown, empty: boolean) => { if (empty) delete out[k]; else out[k] = v; };
  put("position", d.position, !d.position);
  put("school", d.school.trim(), !d.school.trim());
  put("title", d.title.trim(), !d.title.trim());
  put("cv", d.cv.trim(), !d.cv.trim());
  const tags = d.tags.split(",").map((t) => t.trim()).filter(Boolean);
  put("tags", tags, tags.length === 0);
  put("special", true, !d.special);
  put("skills", d.skills.map((k, i) => {
    const o: Record<string, unknown> = { slot: k.slot.trim() !== "" && Number.isFinite(Number(k.slot)) ? Number(k.slot) : i + 1, name: k.name.trim(), is_ultimate: k.is_ultimate };
    if (k.description.trim()) o.description = k.description.trim();
    if (k.talent_text.trim()) o.talent_text = k.talent_text.trim();
    if (k.type.trim()) o.type = k.type.trim();
    return o;
  }), d.skills.length === 0);
  put("bonds", d.bonds.map((b) => {
    const o: Record<string, unknown> = { name: b.name.trim(), members: b.members.split("\n").map((m) => m.trim()).filter(Boolean), activated: b.activated };
    if (b.progress.trim()) o.progress = b.progress.trim();
    if (b.description.trim()) o.description = b.description.trim();
    return o;
  }), d.bonds.length === 0);
  return out;
}

export default function PlayersAdmin() {
  const { data, error, loading, reload } = useLoad(getBundle);
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [d, setD] = useState<Draft | null>(null);
  const [q, setQ] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [opening, setOpening] = useState(false);
  const [newName, setNewName] = useState("");

  const list = useMemo(() => (data?.players ?? []).filter((p) => (!q || norm(p.name).includes(norm(q))) && (!onlyMissing || missing(p) > 0)), [data, q, onlyMissing]);
  const totalMissing = (data?.players ?? []).reduce((n, p) => n + missing(p), 0);

  const open = async (slug: string) => {
    setOpening(true);
    setOutcome(null);
    try {
      const f = await readFile(`data/players/${slug}.json`);
      const merged = data?.players.find((p) => p.slug === slug);
      if (!f.ok) { setOutcome({ kind: "error", text: f.error }); return; }
      setD(toDraft(slug, merged, f.content ? (JSON.parse(f.content) as Record<string, unknown>) : null, f.backups));
      setTimeout(() => document.getElementById("player-editor")?.scrollIntoView({ block: "start" }), 50);
    } catch (e) {
      setOutcome({ kind: "error", text: (e as Error).message });
    } finally {
      setOpening(false);
    }
  };
  const refreshBackups = async (slug: string) => { const f = await readFile(`data/players/${slug}.json`); if (f.ok) setD((x) => (x && x.slug === slug ? { ...x, backups: f.backups, exists: f.exists } : x)); };

  const set = (p: Partial<Draft>) => setD((x) => (x ? { ...x, ...p } : x));
  const setSkill = (i: number, p: Partial<SkillD>) => setD((x) => (x ? { ...x, skills: x.skills.map((k, j) => (j === i ? { ...k, ...p } : k)) } : x));
  const setBond = (i: number, p: Partial<BondD>) => setD((x) => (x ? { ...x, bonds: x.bonds.map((k, j) => (j === i ? { ...k, ...p } : k)) } : x));
  const mergedLen = d ? data?.players.find((p) => p.slug === d.slug) : undefined;

  const save = async () => {
    if (!d) return;
    const ok = await run([{ path: `data/players/${d.slug}.json`, content: jsonText(fromDraft(d)) }], `Fiche de ${d.name} enregistrée.`);
    if (ok) await refreshBackups(d.slug);
  };

  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={loading} error={error} />
      <OutcomeNotice outcome={outcome} />
      {data && (
        <>
          <Panel title="Joueurs" aside={`${list.length} / ${data.players.length}`}>
            <div className="flex flex-col gap-4 p-5">
              <p className="m-0 text-sm font-bold text-muted">Seules les fiches manuelles (data/players/&lt;slug&gt;.json) sont modifiées : les fichiers du datamine ne sont jamais touchés. Compétences sans description : <strong>{totalMissing}</strong>.</p>
              <div className="flex flex-wrap items-end gap-3">
                <Field label="Rechercher" className="min-w-[220px] flex-1"><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom du joueur" /></Field>
                <button type="button" className="pill !min-h-[44px] !px-4" aria-pressed={onlyMissing} onClick={() => setOnlyMissing(!onlyMissing)}>Descriptions manquantes</button>
              </div>
              <ul className="m-0 grid list-none gap-2 p-0 [grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))]">
                {list.map((p) => (
                  <li key={p.slug}>
                    <button type="button" onClick={() => void open(p.slug)} disabled={opening} className="flex min-h-[44px] w-full flex-col gap-1 rounded-xl border-2 border-line bg-soft px-4 py-2.5 text-left" aria-current={d?.slug === p.slug ? "true" : undefined}>
                      <span className="font-black">{p.name}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted">
                        <Badge tone="info">{p.position ?? "?"}</Badge>{p.school ?? "école inconnue"}
                        {missing(p) > 0 ? <Badge tone="warn">{missing(p)} sans description</Badge> : p.skills.length > 0 && <Badge tone="ok">complet</Badge>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const slug = slugify(newName); if (slug) { setNewName(""); void open(slug); } }}>
                <Field label="Nouveau joueur (nom complet)" className="min-w-[240px] flex-1"><input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} /></Field>
                <button type="submit" className="btn2 !min-h-[44px] !py-2" disabled={!slugify(newName)}>Créer la fiche</button>
              </form>
            </div>
          </Panel>

          {d && (
            <div id="player-editor" className="scroll-mt-4">
              <Panel title={`Fiche : ${d.name}`} aside={<Badge tone={d.exists ? "ok" : "warn"}>{d.exists ? "fichier manuel existant" : "nouveau fichier manuel"}</Badge>}>
                <form className="flex flex-col gap-6 p-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
                  <div className={GRID}>
                    <Field label="Nom *"><input className="input" value={d.name} required onChange={(e) => set({ name: e.target.value })} /></Field>
                    <Field label="Poste"><select className="input" value={d.position} onChange={(e) => set({ position: e.target.value })}>{POS.map((p) => <option key={p} value={p}>{p || "Inconnu"}</option>)}</select></Field>
                    <Field label="École"><input className="input" value={d.school} onChange={(e) => set({ school: e.target.value })} /></Field>
                    <Field label="Titre"><input className="input" value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
                    <Field label="Doublage (CV)"><input className="input" value={d.cv} onChange={(e) => set({ cv: e.target.value })} /></Field>
                    <Field label="Tags" hint="Séparés par des virgules (Offense, Block…)"><input className="input" value={d.tags} onChange={(e) => set({ tags: e.target.value })} /></Field>
                  </div>
                  <label className="flex min-h-[44px] items-center gap-2 font-bold"><input type="checkbox" className="h-5 w-5" checked={d.special} onChange={(e) => set({ special: e.target.checked })} /> Carte spéciale (ex. ZONE)</label>

                  <section aria-labelledby="sk-h" className="flex flex-col gap-3">
                    <h3 id="sk-h" className="m-0 text-lg font-black">Compétences ({d.skills.length})</h3>
                    {mergedLen && d.skills.length < mergedLen.skills.length && <p role="note" className="m-0 rounded-xl bg-[#fff4e6] p-3 text-sm font-bold text-[#5a3a12]">Attention : la fiche fusionnée compte {mergedLen.skills.length} compétences ; une liste plus courte ne la remplacera pas sur le site.</p>}
                    <ol className="m-0 flex list-none flex-col gap-3 p-0">
                      {d.skills.map((k, i) => (
                        <li key={i} className="flex flex-col gap-3 rounded-xl border-2 border-line bg-soft p-4">
                          <div className="flex flex-wrap items-end gap-3">
                            <Field label="Emplacement" className="w-[110px]"><input className="input" inputMode="numeric" value={k.slot} onChange={(e) => setSkill(i, { slot: e.target.value })} /></Field>
                            <Field label="Nom *" className="min-w-[200px] flex-1"><input className="input" value={k.name} required onChange={(e) => setSkill(i, { name: e.target.value })} /></Field>
                            <label className="flex min-h-[44px] items-center gap-2 font-bold"><input type="checkbox" className="h-5 w-5" checked={k.is_ultimate} onChange={(e) => setSkill(i, { is_ultimate: e.target.checked })} /> Ultime</label>
                            {k.description.trim() ? <Badge tone="ok">décrite</Badge> : <Badge tone="warn">à décrire</Badge>}
                          </div>
                          <Field label="Description"><textarea className="input min-h-[88px]" value={k.description} onChange={(e) => setSkill(i, { description: e.target.value })} placeholder="Ce que fait la compétence, d'après le jeu." /></Field>
                          <details>
                            <summary className="cursor-pointer text-sm font-black">Texte de talent et type</summary>
                            <div className="mt-3 grid gap-3">
                              <Field label="Texte de talent"><textarea className="input min-h-[72px]" value={k.talent_text} onChange={(e) => setSkill(i, { talent_text: e.target.value })} /></Field>
                              <Field label="Type"><input className="input" value={k.type} onChange={(e) => setSkill(i, { type: e.target.value })} /></Field>
                            </div>
                          </details>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" className="btn2 !min-h-[44px] !py-1.5" disabled={i === 0} onClick={() => set({ skills: renum(move(d.skills, i, -1)) })}>Monter</button>
                            <button type="button" className="btn2 !min-h-[44px] !py-1.5" disabled={i === d.skills.length - 1} onClick={() => set({ skills: renum(move(d.skills, i, 1)) })}>Descendre</button>
                            <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => set({ skills: d.skills.filter((_, j) => j !== i) })}>Retirer</button>
                          </div>
                        </li>
                      ))}
                    </ol>
                    <div><button type="button" className="btn2 !min-h-[44px] !py-2" onClick={() => set({ skills: [...d.skills, { slot: String(d.skills.length + 1), name: "", description: "", talent_text: "", is_ultimate: false, type: "" }] })}>Ajouter une compétence</button></div>
                  </section>

                  <section aria-labelledby="bd-h" className="flex flex-col gap-3">
                    <h3 id="bd-h" className="m-0 text-lg font-black">Bonds ({d.bonds.length})</h3>
                    <ul className="m-0 flex list-none flex-col gap-3 p-0">
                      {d.bonds.map((b, i) => (
                        <li key={i} className="flex flex-col gap-3 rounded-xl border-2 border-line bg-soft p-4">
                          <div className="flex flex-wrap items-end gap-3">
                            <Field label="Nom *" className="min-w-[200px] flex-1"><input className="input" value={b.name} required onChange={(e) => setBond(i, { name: e.target.value })} /></Field>
                            <Field label="Progression" className="w-[130px]"><input className="input" value={b.progress} onChange={(e) => setBond(i, { progress: e.target.value })} placeholder="3/12" /></Field>
                            <label className="flex min-h-[44px] items-center gap-2 font-bold"><input type="checkbox" className="h-5 w-5" checked={b.activated} onChange={(e) => setBond(i, { activated: e.target.checked })} /> Activé</label>
                          </div>
                          <div className={GRID}>
                            <Field label="Membres requis (un nom complet par ligne)"><textarea className="input min-h-[88px]" value={b.members} onChange={(e) => setBond(i, { members: e.target.value })} /></Field>
                            <Field label="Description"><textarea className="input min-h-[88px]" value={b.description} onChange={(e) => setBond(i, { description: e.target.value })} /></Field>
                          </div>
                          <div><button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => set({ bonds: d.bonds.filter((_, j) => j !== i) })}>Retirer ce bond</button></div>
                        </li>
                      ))}
                    </ul>
                    <div><button type="button" className="btn2 !min-h-[44px] !py-2" onClick={() => set({ bonds: [...d.bonds, { name: "", progress: "", activated: false, members: "", description: "" }] })}>Ajouter un bond</button></div>
                  </section>

                  <div className="flex flex-wrap gap-3">
                    <button type="submit" className="btn !py-2.5" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer la fiche"}</button>
                    <UndoButton path={`data/players/${d.slug}.json`} backups={d.backups} busy={busy} onUndo={(p) => void undo(p).then(() => refreshBackups(d.slug)).then(() => open(d.slug))} />
                    {d.exists && <button type="button" className="btn2 !py-2.5" onClick={() => setConfirmDelete(true)} disabled={busy}>Supprimer la fiche manuelle</button>}
                    <button type="button" className="btn2 !py-2.5" onClick={() => setD(null)}>Fermer</button>
                  </div>
                </form>
              </Panel>
            </div>
          )}
        </>
      )}
      <ConfirmDialog open={confirmDelete} title="Supprimer la fiche manuelle ?" confirmLabel="Supprimer" onCancel={() => setConfirmDelete(false)}
        onConfirm={() => { const x = d; setConfirmDelete(false); if (x) void run([{ path: `data/players/${x.slug}.json`, content: null }], `Fiche manuelle de ${x.name} supprimée.`).then(() => open(x.slug)); }}>
        <p className="m-0">Le fichier data/players/{d?.slug}.json sera supprimé : le joueur reviendra aux données du datamine / de la graine. Annulation possible juste après.</p>
      </ConfirmDialog>
    </div>
  );
}

function move<T>(arr: T[], i: number, by: number): T[] {
  const next = [...arr];
  const j = i + by;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Renumérote les emplacements selon l'ordre affiché. */
const renum = (skills: SkillD[]): SkillD[] => skills.map((k, i) => ({ ...k, slot: String(i + 1) }));
