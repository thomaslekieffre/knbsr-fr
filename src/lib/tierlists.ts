import patchesJson from "@/data/tierlists.generated.json";
import { diffScope, type TierScope } from "./tierScope.ts";
import { TIERS, TIER_POS, type Loc, type TierKey, type TierPatch, type TierPlacement, type TierPos } from "./types";

/** Patchs triés par date croissante : le dernier est la version courante. Les brouillons ne sont publiés qu'en local (jamais en production). */
export const patches = (patchesJson as unknown as TierPatch[]).filter((p) => process.env.NODE_ENV !== "production" || !p.draft);
export const latestPatch = () => patches[patches.length - 1];

export const loc = (v: Loc | undefined, lang: "fr" | "en"): string | undefined =>
  v == null ? undefined : typeof v === "string" ? v : v[lang] ?? v.fr ?? v.en;

export const placements = (p: TierPatch, pos: TierPos, tier: TierKey): TierPlacement[] => p.positions[pos]?.[tier] ?? [];
export const rankedCount = (p: TierPatch) =>
  TIER_POS.reduce((n, pos) => n + TIERS.reduce((m, t) => m + placements(p, pos, t).length, 0), 0);

/** Rang d'un joueur dans un patch : un rang, "unranked", ou null s'il est absent du patch. */
export function tierOf(p: TierPatch | undefined, slug: string): TierKey | null {
  if (!p) return null;
  for (const pos of TIER_POS) for (const t of [...TIERS, "unranked" as const]) if (placements(p, pos, t).some((e) => e.slug === slug)) return t;
  return null;
}

export type { TierChange } from "./tierScope.ts";

/** Compatibilité : changements par poste (ou globale), voir `diffScope`. */
export const diffPatches = (prev: TierPatch | undefined, cur: TierPatch, scope: TierScope) => diffScope(prev, cur, scope);
