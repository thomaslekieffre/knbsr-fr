import patchesJson from "@/data/tierlists.generated.json";
import { TIERS, TIER_POS, type Loc, type TierKey, type TierPatch, type TierPlacement, type TierPos } from "./types";

/** Patchs triés par date croissante : le dernier est la version courante. */
export const patches = patchesJson as unknown as TierPatch[];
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

export type TierChange = { slug: string; kind: "up" | "down" | "new" | "removed"; from: TierKey | null; to: TierKey | null };

/** Changements calculés automatiquement entre deux patchs : monté / descendu / nouveau (absent ou non classé avant) / retiré. */
export function diffPatches(prev: TierPatch | undefined, cur: TierPatch, pos: TierPos): TierChange[] {
  if (!prev) return [];
  const slugs = new Set<string>();
  for (const p of [prev, cur]) for (const t of [...TIERS, "unranked" as const]) placements(p, pos, t).forEach((e) => slugs.add(e.slug));
  const out: TierChange[] = [];
  const order = (t: TierKey | null) => (t == null || t === "unranked" ? 99 : TIERS.indexOf(t));
  for (const slug of slugs) {
    const a = tierOf(prev, slug);
    const b = tierOf(cur, slug);
    const ra = a && a !== "unranked", rb = b && b !== "unranked";
    if (!ra && rb) out.push({ slug, kind: "new", from: a, to: b });
    else if (ra && !rb) out.push({ slug, kind: "removed", from: a, to: b });
    else if (ra && rb && a !== b) out.push({ slug, kind: order(b) < order(a) ? "up" : "down", from: a, to: b });
  }
  const k = { new: 0, up: 1, down: 2, removed: 3 };
  return out.sort((x, y) => k[x.kind] - k[y.kind]);
}
