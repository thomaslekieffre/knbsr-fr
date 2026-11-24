/** Édition pure des tier lists officielles (même logique que scripts/tier-new.mjs) : testable par `node --test`. */
import type { Loc, TierKey, TierPatch, TierPlacement } from "../types.ts";

export const TIER_ROWS: TierKey[] = ["S", "A", "B", "C", "D", "unranked"];
export type PlayerLite = { slug: string; position: string | null };
export type Scope = string; // "global" ou un poste (PG, SG, SF, PF, C, ?)

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Crée le patch suivant en copiant `prev` ; les joueurs absents des postes arrivent en « non classés » ; brouillon. */
export function newPatchFrom(prev: TierPatch, info: { id: string; name: string; date: string; region?: string }, players: PlayerLite[]): TierPatch {
  const next = clone(prev);
  next.patch = { id: info.id, name: info.name, date: info.date, region: info.region || prev.patch.region };
  next.draft = true;
  delete next.notes;
  const known = new Set(Object.values(next.positions).flatMap((t) => Object.values(t ?? {}).flatMap((l) => (l ?? []).map((e) => e.slug))));
  for (const p of players) {
    if (known.has(p.slug)) continue;
    const pos = (["PG", "SG", "SF", "PF", "C"].includes(p.position ?? "") ? p.position : "?") as keyof TierPatch["positions"];
    const row = (next.positions[pos] ??= {});
    (row.unranked ??= []).push({ slug: p.slug });
  }
  return next;
}

/** Patch vide quand il n'existe aucun patch à copier. */
export const emptyPatch = (info: { id: string; name: string; date: string; region?: string }): TierPatch => ({
  patch: { id: info.id, name: info.name, date: info.date, region: info.region || "EU" }, draft: true, positions: {},
});

type Lists = Partial<Record<TierKey, TierPlacement[]>>;
const listsOf = (p: TierPatch, scope: Scope): Lists | undefined => (scope === "global" ? p.global : (p.positions as Record<string, Lists | undefined>)[scope]);

/** Slugs par rang pour un périmètre. */
export function slugsByRow(p: TierPatch, scope: Scope): Record<TierKey, string[]> {
  const l = listsOf(p, scope) ?? {};
  return Object.fromEntries(TIER_ROWS.map((k) => [k, (l[k] ?? []).map((e) => e.slug)])) as Record<TierKey, string[]>;
}
export const placementOf = (p: TierPatch, scope: Scope, slug: string): { tier: TierKey; entry: TierPlacement } | null => {
  const l = listsOf(p, scope) ?? {};
  for (const k of TIER_ROWS) { const e = (l[k] ?? []).find((x) => x.slug === slug); if (e) return { tier: k, entry: e }; }
  return null;
};

/** Déplace (ou retire si `to` est null) un joueur dans un périmètre ; conserve justification et source. Ne mute pas. */
export function movePlayer(p: TierPatch, scope: Scope, slug: string, to: TierKey | null): TierPatch {
  const next = clone(p);
  const found = placementOf(next, scope, slug);
  const entry: TierPlacement = found ? found.entry : { slug };
  const target: Lists = scope === "global" ? (next.global ??= {}) : ((next.positions as Record<string, Lists>)[scope] ??= {});
  for (const k of TIER_ROWS) if (target[k]) target[k] = target[k]!.filter((e) => e.slug !== slug);
  if (to) (target[to] ??= []).push(entry);
  // Nettoie les rangs vides pour garder un fichier lisible.
  for (const k of TIER_ROWS) if (target[k] && target[k]!.length === 0) delete target[k];
  if (scope === "global" && Object.keys(target).length === 0) delete next.global;
  if (scope !== "global" && Object.keys(target).length === 0) delete (next.positions as Record<string, Lists>)[scope];
  return next;
}

/** Met à jour justification / source d'un placement ; les champs vides sont retirés. */
export function setPlacement(p: TierPatch, scope: Scope, slug: string, patch: { reason?: Loc | null; source?: string | null }): TierPatch {
  const next = clone(p);
  const found = placementOf(next, scope, slug);
  if (!found) return next;
  const e = found.entry as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (v === null || v === "" || (typeof v === "object" && !v.fr && !v.en)) delete e[k]; else e[k] = v;
  }
  return next;
}

/** Texte FR/EN d'une justification (chaîne simple = langue de rédaction, le français). */
export function locParts(l: Loc | undefined): { fr: string; en: string } {
  if (!l) return { fr: "", en: "" };
  if (typeof l === "string") return { fr: l, en: "" };
  return { fr: l.fr ?? "", en: l.en ?? "" };
}
/** Recompose : chaîne simple si l'anglais est vide, sinon { fr, en }. */
export function joinLoc(fr: string, en: string): Loc | null {
  const f = fr.trim(), e = en.trim();
  if (!f && !e) return null;
  return e ? { fr: f, en: e } : f;
}
