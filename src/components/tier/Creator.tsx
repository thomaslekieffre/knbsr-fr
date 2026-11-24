"use client";
import Link from "next/link";
import { useMemo, useState, type DragEvent } from "react";
import { useLang, useTr } from "@/i18n";
import { Badge, Notice, Panel } from "@/components/ui";
import { norm } from "@/lib/data";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { useHash, useHydrated } from "@/lib/useBrowser";
import { SCOPES, emptyTiers, scopeSlug, type TierScope } from "@/lib/tierScope";
import { TIERS, type Tier } from "@/lib/types";
import {
  MAX_AUTHOR, MAX_TITLE, countPlayers, dataFromHash, decodeTierlist, defaultTitle, fitToScope, moveSlug, newId, parseLocalLists, slugsOf,
  type KnownPlayers, type LocalTierlist,
} from "@/lib/userTierlist";
import { PlayerTile, ROW_CLS, TierLabel, type TierPlayer } from "./parts";
import { SharePanel } from "./SharePanel";

const LISTS_KEY = "kuroba.tierlists.v1";
const CURRENT_KEY = "kuroba.tierlists.current";
const NO_LISTS: unknown[] = [];

const stamp = () => Date.now();
const blank = (scope: TierScope = "global", lang: "fr" | "en" = "fr"): LocalTierlist => ({ v: 1, id: newId(), scope, title: defaultTitle(scope, lang), tiers: emptyTiers(), updated: 0 });

export default function Creator({ players }: { players: Record<string, TierPlayer> }) {
  const hydrated = useHydrated();
  const tr = useTr();
  if (!hydrated) return <p className="m-0 font-bold text-muted" role="status">{tr("Chargement du créateur…", "Loading the creator…")}</p>;
  return <CreatorLoaded players={players} />;
}

function CreatorLoaded({ players }: { players: Record<string, TierPlayer> }) {
  const tr = useTr();
  const { lang } = useLang();
  const known: KnownPlayers = useMemo(() => new Map(Object.values(players).map((p) => [p.slug, p.position])), [players]);
  const [rawLists, setRawLists] = useLocalStorage<unknown[]>(LISTS_KEY, NO_LISTS);
  const [currentId, setCurrentId] = useLocalStorage<string>(CURRENT_KEY, "");
  const lists = useMemo(() => parseLocalLists(rawLists, known), [rawLists, known]);
  const hash = useHash();

  // Brouillon initial (calculé une seule fois) : liste partagée à dupliquer (#d=…), sinon dernière liste ouverte, sinon une liste vide.
  const [init] = useState(() => {
    const d = dataFromHash(hash);
    if (d) {
      const r = decodeTierlist(d, known);
      if (r.ok) return { list: { ...r.value, id: newId(), title: `${r.value.title}${tr(" (copie)", " (copy)")}`.slice(0, MAX_TITLE), updated: 0 } as LocalTierlist, copied: true };
      return { list: blank("global", lang), copied: false, invalid: true };
    }
    return { list: lists.find((l) => l.id === currentId) ?? blank("global", lang), copied: false };
  });
  const [list, setList] = useState<LocalTierlist>(init.list);
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState(init.copied ? tr("Liste partagée copiée : modifie-la librement, elle est enregistrée dans ton navigateur.", "Shared list copied: edit it freely, it is saved in your browser.") : "");
  const [over, setOver] = useState<Tier | "bank" | null>(null);
  const [q, setQ] = useState("");
  const [school, setSchool] = useState("");
  const [bankPos, setBankPos] = useState("");

  const persist = (next: LocalTierlist) => {
    const saved = { ...next, updated: stamp() };
    setList(saved);
    setCurrentId(saved.id);
    setRawLists([saved, ...lists.filter((l) => l.id !== saved.id)].slice(0, 50));
  };
  const edit = (patch: Partial<LocalTierlist>) => persist({ ...list, ...patch });

  const scopePos = list.scope === "global" ? null : list.scope;
  const placed = useMemo(() => new Set(slugsOf(list.tiers)), [list.tiers]);
  const schools = useMemo(() => [...new Set(Object.values(players).map((p) => p.school).filter((s): s is string => !!s))].sort(), [players]);
  const bank = useMemo(() => {
    const nq = norm(q.trim());
    return Object.values(players)
      .filter((p) => !placed.has(p.slug))
      .filter((p) => (scopePos ? (p.position ?? "?") === scopePos : !bankPos || (p.position ?? "?") === bankPos))
      .filter((p) => !school || p.school === school)
      .filter((p) => !nq || norm(p.name).includes(nq) || norm(p.school ?? "").includes(nq))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [players, placed, scopePos, bankPos, school, q]);

  const eligible = (slug: string) => !!players[slug] && (list.scope === "global" || (players[slug].position ?? "?") === list.scope);
  const place = (slug: string, to: Tier | null) => {
    if (!eligible(slug)) return;
    persist({ ...list, tiers: moveSlug(list.tiers, slug, to) });
    const name = players[slug]?.name ?? slug;
    setMsg(to ? tr(`${name} placé en ${to}.`, `${name} placed in ${to}.`) : tr(`${name} retiré de la liste.`, `${name} removed from the list.`));
    setSel(null);
  };
  const changeScope = (scope: TierScope) => {
    const tiers = fitToScope(list.tiers, scope, known);
    const dropped = countPlayers(list.tiers) - countPlayers(tiers);
    const auto = list.title === defaultTitle(list.scope, "fr") || list.title === defaultTitle(list.scope, "en");
    persist({ ...list, scope, tiers, title: auto ? defaultTitle(scope, lang) : list.title });
    setSel(null);
    setBankPos("");
    setMsg(dropped > 0 ? tr(`${dropped} joueur(s) d'un autre poste retiré(s) de la liste.`, `${dropped} player(s) from another position removed from the list.`) : "");
  };
  const reset = () => {
    let ok = true;
    try { ok = window.confirm(tr("Remettre tous les joueurs dans la banque ?", "Put every player back in the bank?")); } catch {}
    if (!ok) return;
    persist({ ...list, tiers: emptyTiers() });
    setSel(null);
    setMsg(tr("Liste réinitialisée.", "List reset."));
  };
  const openList = (l: LocalTierlist) => { setList(l); setCurrentId(l.id); setSel(null); setMsg(tr(`« ${l.title} » ouverte.`, `"${l.title}" opened.`)); };
  const newList = () => { const b = blank(list.scope, lang); setList(b); setCurrentId(b.id); setSel(null); setMsg(tr("Nouvelle liste vide (enregistrée dès la première modification).", "New empty list (saved on first change).")); };
  const removeList = (l: LocalTierlist) => {
    let ok = true;
    try { ok = window.confirm(tr(`Supprimer « ${l.title} » de ce navigateur ?`, `Delete "${l.title}" from this browser?`)); } catch {}
    if (!ok) return;
    setRawLists(lists.filter((x) => x.id !== l.id));
    if (l.id === list.id) { const b = blank(list.scope, lang); setList(b); setCurrentId(b.id); setSel(null); }
  };

  // Glisser-déposer (souris) ; au clavier / tactile : sélection puis boutons de rang.
  const dragStart = (slug: string) => (e: DragEvent) => { e.dataTransfer.setData("text/plain", slug); e.dataTransfer.effectAllowed = "move"; };
  const dropOn = (to: Tier | null) => (e: DragEvent) => {
    e.preventDefault();
    setOver(null);
    const slug = e.dataTransfer.getData("text/plain");
    if (slug) place(slug, to);
  };
  const dragOver = (target: Tier | "bank") => (e: DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== target) setOver(target); };

  const selPlayer = sel ? players[sel] : null;
  const selTier = sel ? TIERS.find((k) => list.tiers[k].includes(sel)) ?? null : null;
  const onKey = (e: React.KeyboardEvent) => {
    if (!sel || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const k = e.key.toUpperCase();
    if ((TIERS as readonly string[]).includes(k)) { e.preventDefault(); place(sel, k as Tier); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); place(sel, null); }
    else if (e.key === "Escape") setSel(null);
  };

  const total = countPlayers(list.tiers);
  const posOptions = ["PG", "SG", "SF", "PF", "C", "?"];

  return (
    <div className="flex flex-col gap-5" onKeyDown={onKey}>
      {init.invalid && <Notice tone="warn" title={tr("Lien de partage invalide", "Invalid share link")}><p className="m-0">{tr("Les données du lien n'ont pas pu être lues : on repart d'une liste vide.", "The link data could not be read: starting from an empty list.")}</p></Notice>}

      <Panel title={tr("Ma tier list", "My tier list")} aside={<span className="text-sm">{tr("enregistrée dans ce navigateur", "saved in this browser")}</span>}>
        <div className="grid gap-4 p-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))]">
          <label className="field">{tr("Périmètre", "Scope")}
            <select className="input" value={list.scope} onChange={(e) => changeScope(e.target.value as TierScope)}>
              {SCOPES.map((s) => <option key={s} value={s}>{s === "global" ? tr("Globale (tous postes)", "Global (all positions)") : `${tr("Poste", "Position")} ${s}`}</option>)}
            </select>
          </label>
          <label className="field">{tr("Titre", "Title")}
            <input className="input" value={list.title} maxLength={MAX_TITLE} onChange={(e) => edit({ title: e.target.value })} />
          </label>
          <label className="field">{tr("Auteur (facultatif)", "Author (optional)")}
            <input className="input" value={list.author ?? ""} maxLength={MAX_AUTHOR} placeholder={tr("Ton pseudo", "Your nickname")} onChange={(e) => edit({ author: e.target.value || undefined })} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-5">
          <Badge tone="info">{total} {tr(total > 1 ? "joueurs placés" : "joueur placé", total > 1 ? "players placed" : "player placed")}</Badge>
          <button type="button" className="btn2 !py-2" onClick={reset} disabled={total === 0}>{tr("Réinitialiser", "Reset")}</button>
          <p className="m-0 text-sm font-bold text-muted" role="status" aria-live="polite">{msg}</p>
        </div>
      </Panel>

      {selPlayer && (
        <section aria-label={tr("Joueur sélectionné", "Selected player")} className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-2xl border-[3px] border-[var(--orange-bright)] bg-[#fff4e6] p-3 shadow-[0_6px_18px_rgba(20,50,110,.25)]">
          <span className="font-black">{selPlayer.name}{selTier ? ` · ${tr("rang", "tier")} ${selTier}` : ""}</span>
          <span className="text-sm font-bold text-[#5a3a12]">{tr("Déplacer vers…", "Move to…")}</span>
          <span className="flex flex-wrap gap-2" role="group" aria-label={tr("Déplacer vers un rang", "Move to a tier")}>
            {TIERS.map((k) => <button key={k} type="button" className="btn2 !min-h-[44px] !min-w-[44px] !px-4 !py-1.5" aria-pressed={selTier === k} onClick={() => place(sel!, k)}>{k}</button>)}
          </span>
          {selTier && <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => place(sel!, null)}>{tr("Retirer", "Remove")}</button>}
          <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => setSel(null)}>{tr("Annuler", "Cancel")}</button>
          <span className="w-full text-xs font-bold text-[#5a3a12]">{tr("Astuce clavier : touches S A B C D pour placer, Suppr pour retirer, Échap pour annuler.", "Keyboard tip: S A B C D keys to place, Delete to remove, Esc to cancel.")}</span>
        </section>
      )}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-3">
          {TIERS.map((k) => (
            <section key={k} aria-label={`Tier ${k}`} className={`${ROW_CLS} ${over === k ? "!border-[var(--orange-bright)]" : ""}`} onDragOver={dragOver(k)} onDragLeave={() => setOver(null)} onDrop={dropOn(k)}>
              <TierLabel k={k} />
              <ul className="m-0 flex flex-1 list-none flex-wrap items-center gap-3 p-3.5 pl-2">
                {list.tiers[k].map((slug) => players[slug] && (
                  <li key={slug}><PlayerTile player={players[slug]} selected={sel === slug} onClick={() => setSel(sel === slug ? null : slug)} draggable onDragStart={dragStart(slug)} label={`${players[slug].name}, ${tr("rang", "tier")} ${k}`} /></li>
                ))}
                {sel && selTier !== k && <li><button type="button" className="btn2 !min-h-[44px] !py-2" onClick={() => place(sel, k)}>{tr(`Placer en ${k}`, `Place in ${k}`)}</button></li>}
                {list.tiers[k].length === 0 && !sel && <li className="text-sm font-bold text-muted">{tr("Glisse un joueur ici, ou sélectionne-le puis choisis ce rang", "Drag a player here, or select one then pick this tier")}</li>}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3" onDragOver={dragOver("bank")} onDragLeave={() => setOver(null)} onDrop={dropOn(null)}>
          <Panel title={tr("Banque de joueurs", "Player bank")} aside={`${bank.length}`} className={over === "bank" ? "!border-[var(--orange-bright)]" : ""}>
            <div className="flex flex-col gap-3 p-4">
              <label className="field">{tr("Rechercher", "Search")}
                <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Nom ou école, sans accents", "Name or school, accent-free")} />
              </label>
              <label className="field">{tr("École", "School")}
                <select className="input" value={school} onChange={(e) => setSchool(e.target.value)}>
                  <option value="">{tr("Toutes les écoles", "All schools")}</option>
                  {schools.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              {!scopePos && (
                <div role="group" aria-label={tr("Poste", "Position")} className="flex flex-wrap gap-1.5">
                  <button type="button" className="pill !min-h-[44px] !px-4" aria-pressed={bankPos === ""} onClick={() => setBankPos("")}>{tr("Tous", "All")}</button>
                  {posOptions.map((p) => <button key={p} type="button" className="pill !min-h-[44px] !px-4" aria-pressed={bankPos === p} onClick={() => setBankPos(p)}>{p}</button>)}
                </div>
              )}
              <ul className="m-0 flex max-h-[560px] list-none flex-wrap gap-2.5 overflow-y-auto p-1">
                {bank.map((p) => <li key={p.slug}><PlayerTile player={p} selected={sel === p.slug} onClick={() => setSel(sel === p.slug ? null : p.slug)} draggable onDragStart={dragStart(p.slug)} label={`${p.name}, ${tr("dans la banque", "in the bank")}`} /></li>)}
                {bank.length === 0 && <li className="text-sm font-bold text-muted">{placed.size > 0 && !q && !school && !bankPos ? tr("Tous les joueurs de ce périmètre sont placés.", "All players in this scope are placed.") : tr("Aucun joueur ne correspond.", "No player matches.")}</li>}
              </ul>
            </div>
          </Panel>
        </div>
      </div>

      <SharePanel list={list} players={players} />

      <Panel title={tr("Mes tier lists", "My tier lists")} aside={`${lists.length}`}>
        <div className="flex flex-col gap-3 p-5">
          <p className="m-0 text-sm font-bold text-muted">{tr("Stockées uniquement dans ce navigateur (localStorage) : si tu vides les données du site, elles disparaissent. Partage le lien pour en garder une trace.", "Stored only in this browser (localStorage): clearing site data erases them. Share the link to keep a copy.")}</p>
          <div><button type="button" className="btn !py-2.5" onClick={newList}>{tr("Nouvelle liste", "New list")}</button></div>
          {lists.length === 0 ? <p className="m-0 font-bold text-muted">{tr("Aucune liste enregistrée pour l'instant : elle apparaît ici dès ta première modification.", "No saved list yet: it appears here after your first change.")}</p> : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {lists.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-2 border-line bg-soft px-4 py-2.5">
                  <span className="min-w-0 break-words font-black">{l.title}</span>
                  <Badge tone="info">{l.scope === "global" ? tr("Globale", "Global") : l.scope}</Badge>
                  <span className="text-sm font-bold text-muted">{countPlayers(l.tiers)} {tr("joueurs", "players")}</span>
                  {l.id === list.id && <Badge tone="ok">{tr("Ouverte", "Open")}</Badge>}
                  <span className="ml-auto flex flex-wrap gap-2">
                    <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => openList(l)} disabled={l.id === list.id}>{tr("Ouvrir", "Open")}</button>
                    <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={() => removeList(l)} aria-label={`${tr("Supprimer", "Delete")} ${l.title}`}>{tr("Supprimer", "Delete")}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="m-0 text-sm"><Link href={`/tier-list/${scopeSlug(list.scope)}`} className="font-bold text-blue-deep underline">{tr("Voir la tier list officielle de ce périmètre", "See the official tier list for this scope")}</Link></p>
        </div>
      </Panel>
    </div>
  );
}
