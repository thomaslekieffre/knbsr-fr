/**
 * Logique pure des périmètres de tier list (globale ou un poste) : sans import de données,
 * testable par `node --test`.
 */
import { TIERS } from "./types.ts";
import type { Tier, TierKey, TierPatch, TierPlacement, TierPos } from "./types.ts";

export type TierScope = "global" | TierPos;
export type TierSlugs = Record<Tier, string[]>;

export const emptyTiers = (): TierSlugs => ({ S: [], A: [], B: [], C: [], D: [] });

/** Placements d'un rang pour un périmètre (la globale vient de la clé optionnelle `global`). */
export const entriesOf = (p: TierPatch, scope: TierScope, tier: TierKey): TierPlacement[] =>
  (scope === "global" ? p.global?.[tier] : p.positions[scope]?.[tier]) ?? [];

/** Vrai si au moins un joueur est classé (S–D) dans ce périmètre. */
export const isRanked = (p: TierPatch, scope: TierScope): boolean => TIERS.some((k) => entriesOf(p, scope, k).length > 0);

/** La globale est « établie » seulement si le patch porte une clé `global` avec au moins un joueur (classé ou non). */
export const hasGlobal = (p: TierPatch): boolean =>
  !!p.global && (["S", "A", "B", "C", "D", "unranked"] as TierKey[]).some((k) => (p.global?.[k]?.length ?? 0) > 0);

/** Rang d'un joueur dans un périmètre, ou null s'il n'y figure pas. */
export function tierIn(p: TierPatch | undefined, scope: TierScope, slug: string): TierKey | null {
  if (!p) return null;
  for (const t of [...TIERS, "unranked" as const]) if (entriesOf(p, scope, t).some((e) => e.slug === slug)) return t;
  return null;
}

/** Slugs classés (S–D) d'un périmètre. */
export const rankedTiers = (p: TierPatch, scope: TierScope): TierSlugs => {
  const out = emptyTiers();
  for (const k of TIERS) out[k] = entriesOf(p, scope, k).map((e) => e.slug);
  return out;
};

export type TierChange = { slug: string; kind: "up" | "down" | "new" | "removed"; from: TierKey | null; to: TierKey | null };

/** Changements entre deux patchs pour un périmètre : monté / descendu / nouveau (absent ou non classé avant) / retiré. */
export function diffScope(prev: TierPatch | undefined, cur: TierPatch, scope: TierScope): TierChange[] {
  if (!prev) return [];
  const slugs = new Set<string>();
  for (const p of [prev, cur]) for (const t of [...TIERS, "unranked" as const]) entriesOf(p, scope, t).forEach((e) => slugs.add(e.slug));
  const out: TierChange[] = [];
  const order = (t: TierKey | null) => (t == null || t === "unranked" ? 99 : TIERS.indexOf(t));
  for (const slug of slugs) {
    const a = tierIn(prev, scope, slug);
    const b = tierIn(cur, scope, slug);
    const ra = a && a !== "unranked", rb = b && b !== "unranked";
    if (!ra && rb) out.push({ slug, kind: "new", from: a, to: b });
    else if (ra && !rb) out.push({ slug, kind: "removed", from: a, to: b });
    else if (ra && rb && a !== b) out.push({ slug, kind: order(b) < order(a) ? "up" : "down", from: a, to: b });
  }
  const k = { new: 0, up: 1, down: 2, removed: 3 };
  return out.sort((x, y) => k[x.kind] - k[y.kind]);
}

export const SCOPES: TierScope[] = ["global", "PG", "SG", "SF", "PF", "C"];
/** Périmètres routables : la globale, les 5 postes, et « ? » (joueurs au poste inconnu, page `inconnu`, visible seulement si des données existent). */
export const ROUTE_SCOPES: TierScope[] = [...SCOPES, "?"];
/** Segment d'URL <-> périmètre : global, pg, sg, sf, pf, c, inconnu. */
export const scopeSlug = (s: TierScope): string => (s === "?" ? "inconnu" : s.toLowerCase());
export const scopeFromSlug = (v: string): TierScope | null => ROUTE_SCOPES.find((s) => scopeSlug(s) === v) ?? null;
/** Vrai si le périmètre a au moins une entrée (classée ou non) dans ce patch. */
export const hasEntries = (p: TierPatch, scope: TierScope): boolean => (["S", "A", "B", "C", "D", "unranked"] as TierKey[]).some((k) => entriesOf(p, scope, k).length > 0);
