"use client";
import { useMemo, useState } from "react";
import { Badge, Notice, Panel } from "@/components/ui";
import { TierBoard, type TierPlayer } from "@/components/tier/parts";
import { SCOPES } from "@/lib/tierScope";
import { TIERS, type TierKey, type TierPatch } from "@/lib/types";
import { decodeTierlist } from "@/lib/userTierlist";
import { extractShareData } from "@/lib/admin/shareLink";
import { TIER_ROWS, emptyPatch, joinLoc, locParts, movePlayer, newPatchFrom, placementOf, setPlacement, slugsByRow } from "@/lib/admin/tierEdit";
import { getBundle, jsonText, listDir, readFile, type PlayerRow } from "./api";
import TierRows from "./TierRows";
import { ConfirmDialog, Field, GRID, LoadState, OutcomeNotice, UndoButton, slugify, today, useApply, useLoad } from "./ui";

type Community = { v: 1; id: string; scope: string; title: string; author: string; date: string; contact?: string; tiers: Record<string, string[]> };
type Loaded = { players: PlayerRow[]; patches: { id: string; backups: number }[]; community: { file: string; data: Community | null; backups: number }[] };

async function load(): Promise<Loaded> {
  const [bundle, pd, cd] = await Promise.all([getBundle(), listDir("data/tierlists"), listDir("data/community-tierlists")]);
  const patches = pd.ok ? pd.files.map((f) => ({ id: f.name.replace(/\.json$/, ""), backups: f.backups })) : [];
  const community: Loaded["community"] = [];
  if (cd.ok) for (const f of cd.files) {
    const r = await readFile(f.path);
    let data: Community | null = null;
    try { if (r.ok && r.content) data = JSON.parse(r.content) as Community; } catch { /* liste illisible : affichée sans détail */ }
    community.push({ file: f.path, data, backups: f.backups });
  }
  return { players: bundle.players, patches, community };
}

const SCOPE_LABEL = (s: string) => (s === "global" ? "Globale" : s === "?" ? "Poste inconnu" : s);

export default function TierAdmin() {
  const { data, error, loading, reload } = useLoad(load);
  const [section, setSection] = useState<"patch" | "community">("patch");
  const playerMap: Record<string, TierPlayer> = useMemo(() => Object.fromEntries((data?.players ?? []).map((p) => [p.slug, { slug: p.slug, name: p.name, school: p.school, position: p.position, hasPortrait: p.hasPortrait }])), [data]);
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Section" className="flex gap-2">
        <button type="button" className="pill !min-h-[44px] !px-5" aria-pressed={section === "patch"} onClick={() => setSection("patch")}>Patchs officiels</button>
        <button type="button" className="pill !min-h-[44px] !px-5" aria-pressed={section === "community"} onClick={() => setSection("community")}>Listes communautaires</button>
      </div>
      <LoadState loading={loading} error={error} />
      {data && (section === "patch" ? <PatchEditor data={data} playerMap={playerMap} reload={reload} /> : <CommunityEditor data={data} playerMap={playerMap} reload={reload} />)}
    </div>
  );
}

// ---------------------------------------------------------------- Patchs officiels
function PatchEditor({ data, playerMap, reload }: { data: Loaded; playerMap: Record<string, TierPlayer>; reload: () => Promise<void> }) {
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [id, setId] = useState<string | null>(null);
  const [patch, setPatch] = useState<TierPatch | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [scope, setScope] = useState("global");
  const [backups, setBackups] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nf, setNf] = useState({ id: "", name: "", date: today(), region: "EU" });

  const open = async (pid: string) => {
    setOutcome(null);
    const f = await readFile(`data/tierlists/${pid}.json`);
    if (!f.ok || !f.content) { setOutcome({ kind: "error", text: f.ok ? "Fichier introuvable." : f.error }); return; }
    setId(pid); setPatch(JSON.parse(f.content) as TierPatch); setIsNew(false); setBackups(f.backups);
  };

  const create = async () => {
    setOutcome(null);
    const nid = slugify(nf.id);
    if (!nid || !nf.name.trim()) { setOutcome({ kind: "error", text: "Identifiant et nom obligatoires." }); return; }
    if (data.patches.some((p) => p.id === nid)) { setOutcome({ kind: "error", text: `Le patch « ${nid} » existe déjà.` }); return; }
    // Copie du dernier patch (par date), comme `npm run tier:new`.
    const all: TierPatch[] = [];
    for (const p of data.patches) { const f = await readFile(`data/tierlists/${p.id}.json`); if (f.ok && f.content) all.push(JSON.parse(f.content) as TierPatch); }
    all.sort((a, b) => a.patch.date.localeCompare(b.patch.date) || a.patch.id.localeCompare(b.patch.id));
    const info = { id: nid, name: nf.name.trim(), date: nf.date, region: nf.region.trim() || "EU" };
    const prev = all[all.length - 1];
    const created = prev ? newPatchFrom(prev, info, data.players) : newPatchFrom(emptyPatch(info), info, data.players);
    setId(nid); setPatch(created); setIsNew(true); setBackups(0); setScope("global");
    setOutcome({ kind: "ok", text: prev ? `Brouillon créé depuis « ${prev.patch.name} » : pas encore enregistré. Place les joueurs puis enregistre.` : "Brouillon vide créé : pas encore enregistré." });
  };

  const save = async () => {
    if (!patch || !id) return;
    const ok = await run([{ path: `data/tierlists/${id}.json`, content: jsonText(patch) }], `Patch « ${patch.patch.name} » enregistré.`);
    if (ok) { await open(id); }
  };

  const rowsData = patch ? slugsByRow(patch, scope) : null;
  const inScope = (p: PlayerRow) => scope === "global" || (p.position ?? "?") === scope;
  const bank = patch && rowsData ? data.players.filter((p) => inScope(p) && !TIER_ROWS.some((k) => rowsData[k].includes(p.slug))).map((p) => p.slug) : [];
  const missingFor = (slug: string) => {
    if (!patch) return false;
    const pl = placementOf(patch, scope, slug);
    return !!pl && pl.tier !== "unranked" && !pl.entry.reason;
  };

  return (
    <>
      <OutcomeNotice outcome={outcome} />
      <Panel title="Patchs de tier list" aside={`${data.patches.length}`}>
        <div className="flex flex-col gap-4 p-5">
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {data.patches.map((p) => <li key={p.id}><button type="button" className="pill !min-h-[44px] !px-4" aria-pressed={id === p.id && !isNew} onClick={() => void open(p.id)}>{p.id}</button></li>)}
          </ul>
          <form className="flex flex-col gap-3 rounded-xl border-2 border-line bg-soft p-4" onSubmit={(e) => { e.preventDefault(); void create(); }}>
            <h3 className="m-0 text-base font-black">Nouveau patch (copie du dernier, nouveaux joueurs en « non classés », brouillon)</h3>
            <div className={GRID}>
              <Field label="Identifiant *" hint="ex. patch-2-0"><input className="input" value={nf.id} onChange={(e) => setNf({ ...nf, id: e.target.value })} /></Field>
              <Field label="Nom *"><input className="input" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} /></Field>
              <Field label="Date *"><input className="input" type="date" value={nf.date} onChange={(e) => setNf({ ...nf, date: e.target.value })} /></Field>
              <Field label="Région"><input className="input" value={nf.region} onChange={(e) => setNf({ ...nf, region: e.target.value })} /></Field>
            </div>
            <div><button type="submit" className="btn2 !min-h-[44px] !py-2" disabled={busy}>Créer le brouillon</button></div>
          </form>
        </div>
      </Panel>

      {patch && id && rowsData && (
        <Panel title={`Patch : ${patch.patch.name}`} aside={<Badge tone={patch.draft ? "warn" : "ok"}>{patch.draft ? "brouillon" : "publié"}</Badge>}>
          <div className="flex flex-col gap-5 p-5">
            <div className={GRID}>
              <Field label="Identifiant (nom du fichier)"><input className="input" value={patch.patch.id} disabled /></Field>
              <Field label="Nom"><input className="input" value={patch.patch.name} onChange={(e) => setPatch({ ...patch, patch: { ...patch.patch, name: e.target.value } })} /></Field>
              <Field label="Date"><input className="input" type="date" value={patch.patch.date} onChange={(e) => setPatch({ ...patch, patch: { ...patch.patch, date: e.target.value } })} /></Field>
              <Field label="Région"><input className="input" value={patch.patch.region} onChange={(e) => setPatch({ ...patch, patch: { ...patch.patch, region: e.target.value } })} /></Field>
              <Field label="Brouillon">
                <select className="input" value={patch.draft ? "oui" : "non"} onChange={(e) => setPatch({ ...patch, draft: e.target.value === "oui" })}><option value="oui">Oui (affiché comme provisoire)</option><option value="non">Non (publié)</option></select>
              </Field>
            </div>
            <div role="group" aria-label="Périmètre" className="flex flex-wrap gap-2">
              {SCOPES.map((s) => s).concat(["?" as never]).map((s) => <button key={s} type="button" className="pill !min-h-[44px] !px-4" aria-pressed={scope === s} onClick={() => setScope(s)}>{SCOPE_LABEL(s)}</button>)}
            </div>
            {scope === "global" && <Notice tone="info" title="Liste globale"><p className="m-0">Établie à la main, tous postes confondus ; indépendante des listes par poste. Un joueur classé doit avoir une justification ; la source est facultative.</p></Notice>}
            <TierRows
              rows={TIER_ROWS} slugs={rowsData} players={playerMap} bank={bank}
              onMove={(slug, to) => setPatch(movePlayer(patch, scope, slug, to as TierKey | null))}
              flagged={missingFor}
              detail={(slug, row) => (row && row !== "unranked" ? <PlacementForm key={`${scope}-${slug}`} patch={patch} scope={scope} slug={slug} onChange={setPatch} /> : <p className="m-0 text-sm font-bold text-[#5a3a12]">Un joueur « non classé » n&apos;a pas besoin de justification.</p>)}
            />
            <Field label="Notes du patch (français / anglais)">
              <span className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))]">
                <textarea className="input min-h-[72px]" aria-label="Notes en français" placeholder="FR" value={locParts(patch.notes).fr} onChange={(e) => setPatch(withNotes(patch, e.target.value, locParts(patch.notes).en))} />
                <textarea className="input min-h-[72px]" aria-label="Notes en anglais" placeholder="EN" value={locParts(patch.notes).en} onChange={(e) => setPatch(withNotes(patch, locParts(patch.notes).fr, e.target.value))} />
              </span>
            </Field>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn !py-2.5" disabled={busy} onClick={() => void save()}>{busy ? "Enregistrement…" : "Enregistrer le patch"}</button>
              <UndoButton path={`data/tierlists/${id}.json`} backups={backups} busy={busy} onUndo={(p) => void undo(p).then(() => open(id))} />
              {!isNew && <button type="button" className="btn2 !py-2.5" onClick={() => setConfirmDelete(true)} disabled={busy}>Supprimer le patch</button>}
              <button type="button" className="btn2 !py-2.5" onClick={() => { setPatch(null); setId(null); }}>Fermer</button>
            </div>
          </div>
        </Panel>
      )}
      <ConfirmDialog open={confirmDelete} title="Supprimer ce patch ?" confirmLabel="Supprimer" onCancel={() => setConfirmDelete(false)}
        onConfirm={() => { const x = id; setConfirmDelete(false); if (x) void run([{ path: `data/tierlists/${x}.json`, content: null }], `Patch ${x} supprimé.`).then((ok) => { if (ok) { setPatch(null); setId(null); } }); }}>
        <p className="m-0">Le fichier data/tierlists/{id}.json sera supprimé et le site n&apos;affichera plus ce patch. Annulation possible juste après.</p>
      </ConfirmDialog>
    </>
  );
}

function withNotes(p: TierPatch, fr: string, en: string): TierPatch {
  const n = joinLoc(fr, en);
  const next = { ...p };
  if (n === null) delete next.notes; else next.notes = n;
  return next;
}

function PlacementForm({ patch, scope, slug, onChange }: { patch: TierPatch; scope: string; slug: string; onChange: (p: TierPatch) => void }) {
  const entry = placementOf(patch, scope, slug)?.entry;
  const parts = locParts(entry?.reason);
  const [fr, setFr] = useState(parts.fr);
  const [en, setEn] = useState(parts.en);
  const [src, setSrc] = useState(entry?.source ?? "");
  const push = (nfr: string, nen: string, nsrc: string) => onChange(setPlacement(patch, scope, slug, { reason: joinLoc(nfr, nen), source: nsrc.trim() || null }));
  return (
    <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]">
      <Field label="Justification (FR) *"><textarea className="input min-h-[72px]" value={fr} onChange={(e) => { setFr(e.target.value); push(e.target.value, en, src); }} /></Field>
      <Field label="Justification (EN, facultative)"><textarea className="input min-h-[72px]" value={en} onChange={(e) => { setEn(e.target.value); push(fr, e.target.value, src); }} /></Field>
      <Field label="Source (facultatif)" hint="Lien ou relevé ; vide si le classement est ton propre avis"><input className="input" value={src} onChange={(e) => { setSrc(e.target.value); push(fr, en, e.target.value); }} /></Field>
    </div>
  );
}

// ---------------------------------------------------------------- Listes communautaires
function CommunityEditor({ data, playerMap, reload }: { data: Loaded; playerMap: Record<string, TierPlayer>; reload: () => Promise<void> }) {
  const { busy, outcome, setOutcome, run, undo } = useApply(reload);
  const [link, setLink] = useState("");
  const [cur, setCur] = useState<Community | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [backups, setBackups] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const known = useMemo(() => new Map(data.players.map((p) => [p.slug, p.position ?? null])), [data.players]);

  const doImport = () => {
    setOutcome(null);
    const d = extractShareData(link);
    if (!d) { setOutcome({ kind: "error", text: "Aucune donnée trouvée : colle un lien du type /tier-list/partage#d=…" }); return; }
    const r = decodeTierlist(d, known);
    if (!r.ok) { setOutcome({ kind: "error", text: `Lien refusé (${r.error}${r.detail ? ` : ${r.detail}` : ""}).` }); return; }
    const v = r.value;
    const author = v.author ?? "";
    let id = slugify(`${author || "anonyme"}-${v.title}`).slice(0, 70) || "liste";
    const ids = new Set(data.community.map((c) => c.file.split("/").pop()!.replace(/\.json$/, "")));
    for (let n = 2, base = id; ids.has(id); n++) id = `${base}-${n}`;
    setCur({ v: 1, id, scope: v.scope, title: v.title, author, date: today(), tiers: v.tiers });
    setIsNew(true); setBackups(0);
    setOutcome({ kind: "ok", text: "Lien décodé : vérifie le nom de l'auteur et l'identifiant, puis enregistre." });
  };

  const edit = (c: Community, backups: number) => { setOutcome(null); setCur(c); setIsNew(false); setBackups(backups); };
  const save = async () => {
    if (!cur) return;
    if (isNew && data.community.some((c) => c.file === `data/community-tierlists/${cur.id}.json`)) { setOutcome({ kind: "error", text: `L'identifiant « ${cur.id} » est déjà pris.` }); return; }
    const out: Community = { v: 1, id: cur.id, scope: cur.scope, title: cur.title.trim(), author: cur.author.trim(), date: cur.date, ...(cur.contact?.trim() ? { contact: cur.contact.trim() } : {}), tiers: Object.fromEntries(TIERS.map((k) => [k, cur.tiers[k] ?? []])) };
    const ok = await run([{ path: `data/community-tierlists/${cur.id}.json`, content: jsonText(out) }], `Liste « ${out.title} » enregistrée.`);
    if (ok) setIsNew(false);
  };

  const rows = [...TIERS] as string[];
  const slugs = cur ? Object.fromEntries(rows.map((k) => [k, cur.tiers[k] ?? []])) : {};
  const placed = new Set(Object.values(slugs).flat());
  const bank = cur ? data.players.filter((p) => (cur.scope === "global" || (p.position ?? "?") === cur.scope) && !placed.has(p.slug)).map((p) => p.slug) : [];
  const moveSlug = (slug: string, to: string | null) => setCur((c) => {
    if (!c) return c;
    const tiers: Record<string, string[]> = {};
    for (const k of rows) tiers[k] = (c.tiers[k] ?? []).filter((s) => s !== slug);
    if (to) tiers[to] = [...tiers[to], slug];
    return { ...c, tiers };
  });

  return (
    <>
      <OutcomeNotice outcome={outcome} />
      <Panel title="Importer un lien de partage">
        <form className="flex flex-col gap-3 p-5" onSubmit={(e) => { e.preventDefault(); doImport(); }}>
          <Field label="Lien /tier-list/partage#d=…" hint="Le lien est décodé et validé comme sur le site ; rien n'est écrit tant que tu n'as pas enregistré."><input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…/tier-list/partage#d=…" /></Field>
          <div><button type="submit" className="btn !py-2.5" disabled={!link.trim()}>Décoder</button></div>
        </form>
      </Panel>
      <Panel title="Listes communautaires" aside={`${data.community.length}`}>
        <ul className="m-0 flex list-none flex-col gap-2 p-5">
          {data.community.map((c) => (
            <li key={c.file} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
              <span className="min-w-0 flex-1 break-words font-black">{c.data?.title ?? c.file}</span>
              {c.data && <Badge tone="info">{SCOPE_LABEL(c.data.scope)}</Badge>}
              {c.data && <span className="text-sm font-bold text-muted">{c.data.author} · {c.data.date}</span>}
              {c.data && <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => edit(c.data!, c.backups)}>Modifier</button>}
            </li>
          ))}
          {data.community.length === 0 && <li className="font-bold text-muted">Aucune liste communautaire pour l&apos;instant.</li>}
        </ul>
      </Panel>
      {cur && (
        <Panel title={isNew ? "Nouvelle liste communautaire" : `Modifier : ${cur.id}`}>
          <div className="flex flex-col gap-5 p-5">
            <div className={GRID}>
              <Field label="Titre *"><input className="input" value={cur.title} maxLength={60} onChange={(e) => setCur({ ...cur, title: e.target.value })} /></Field>
              <Field label="Auteur *" hint="Nommé sur le site."><input className="input" value={cur.author} maxLength={40} onChange={(e) => setCur({ ...cur, author: e.target.value })} /></Field>
              <Field label="Identifiant" hint="Nom du fichier : [a-z0-9-]"><input className="input" value={cur.id} disabled={!isNew} onChange={(e) => setCur({ ...cur, id: slugify(e.target.value) })} /></Field>
              <Field label="Date"><input className="input" type="date" value={cur.date} onChange={(e) => setCur({ ...cur, date: e.target.value })} /></Field>
              <Field label="Périmètre"><select className="input" value={cur.scope} onChange={(e) => setCur({ ...cur, scope: e.target.value, tiers: Object.fromEntries(rows.map((k) => [k, (cur.tiers[k] ?? []).filter((s) => e.target.value === "global" || (known.get(s) ?? "?") === e.target.value)])) })}>{SCOPES.map((s) => <option key={s} value={s}>{SCOPE_LABEL(s)}</option>)}</select></Field>
              <Field label="Contact de l'auteur (https://…, facultatif)"><input className="input" value={cur.contact ?? ""} onChange={(e) => setCur({ ...cur, contact: e.target.value })} /></Field>
            </div>
            <TierRows rows={rows} slugs={slugs} players={playerMap} bank={bank} onMove={moveSlug} />
            <div>
              <h3 className="m-0 mb-2 text-base font-black">Aperçu</h3>
              <TierBoard tiers={{ S: slugs.S, A: slugs.A, B: slugs.B, C: slugs.C, D: slugs.D }} players={playerMap} />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn !py-2.5" disabled={busy} onClick={() => void save()}>{busy ? "Enregistrement…" : "Enregistrer"}</button>
              {!isNew && <UndoButton path={`data/community-tierlists/${cur.id}.json`} backups={backups} busy={busy} onUndo={(p) => void undo(p).then(reload)} />}
              {!isNew && <button type="button" className="btn2 !py-2.5" onClick={() => setConfirmDelete(true)} disabled={busy}>Supprimer</button>}
              <button type="button" className="btn2 !py-2.5" onClick={() => setCur(null)}>Fermer</button>
            </div>
          </div>
        </Panel>
      )}
      <ConfirmDialog open={confirmDelete} title="Supprimer cette liste ?" confirmLabel="Supprimer" onCancel={() => setConfirmDelete(false)}
        onConfirm={() => { const x = cur; setConfirmDelete(false); if (x) void run([{ path: `data/community-tierlists/${x.id}.json`, content: null }], `Liste ${x.id} supprimée.`).then((ok) => { if (ok) setCur(null); }); }}>
        <p className="m-0">Le fichier data/community-tierlists/{cur?.id}.json sera supprimé. Annulation possible juste après depuis cet écran (fichiers) ou « Fichiers JSON ».</p>
      </ConfirmDialog>
    </>
  );
}
