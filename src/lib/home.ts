// Sélections de l'accueil : fonctions pures (aucune valeur codée en dur), testées par `npm test`.
import type { GameEvent, Guide, Player, TierPatch } from "./types.ts";
import { TIERS, TIER_POS } from "./types.ts";

/** Nom court pour une vignette : « Taiga Kagami » → « Kagami », « ZONE Taiga Kagami » → « ZONE Kagami ». */
export function shortName(name: string): string {
  const w = name.split(/\s+/).filter(Boolean);
  return w.length > 2 ? `${w[0]} ${w[w.length - 1]}` : w[w.length - 1] ?? name;
}

/** Fiche complète : compétences ET nœuds d'éveil relevés. */
export const isFullSheet = (p: Pick<Player, "skills" | "awakening">) => p.skills.length > 0 && (p.awakening?.nodes.length ?? 0) > 0;

export type HomeStats = { players: number; events: number; skills: number | null; nodes: number | null };

/** Chiffres de l'accueil. Compétences et nœuds par joueur : dérivés des fiches complètes (valeur la plus haute relevée), null si aucune. */
export function homeStats(players: Player[], events: Pick<GameEvent, "id">[]): HomeStats {
  const full = players.filter(isFullSheet);
  const max = (xs: number[]) => (xs.length ? Math.max(...xs) : null);
  return {
    players: players.length,
    events: events.length,
    skills: max(full.map((p) => p.skillSlots ?? p.skills.length)),
    nodes: max(full.map((p) => p.awakening?.nodes.length ?? 0)),
  };
}

/** Bande de joueurs : fiches complètes d'abord, puis joueurs possédés, puis le reste (ordre des données conservé). */
export function playerStrip<T extends Pick<Player, "skills" | "awakening" | "testAccount">>(players: T[], n = 8): T[] {
  const rank = (p: T) => (isFullSheet(p) ? 0 : p.testAccount.owned ? 1 : 2);
  return players.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).slice(0, n).map((x) => x.p);
}

/** Événements datés les plus récents (début décroissant, confirmés d'abord à date égale). */
export function recentEvents(events: GameEvent[], n = 5): GameEvent[] {
  return events
    .map((e, i) => ({ e, i }))
    .filter((x) => !!x.e.start && !x.e.indicative) // les dates indicatives (prévision) ne sont pas des événements survenus
    .sort((a, b) => b.e.start!.localeCompare(a.e.start!) || Number(b.e.status === "confirmed") - Number(a.e.status === "confirmed") || a.i - b.i)
    .slice(0, n)
    .map((x) => x.e);
}

/** Portraits de la carte tier list : tête de classement si des joueurs sont classés (S→D, postes dans l'ordre), sinon joueurs non classés. */
export function tierPicks(patch: TierPatch | undefined, n = 6): { ranked: boolean; slugs: string[] } {
  if (!patch) return { ranked: false, slugs: [] };
  const pick = (tiers: readonly string[]) => {
    const out: string[] = [];
    for (const t of tiers) for (const pos of TIER_POS) for (const e of (patch.positions[pos] as Record<string, { slug: string }[]> | undefined)?.[t] ?? []) if (!out.includes(e.slug)) out.push(e.slug);
    return out;
  };
  const ranked = pick(TIERS);
  return ranked.length ? { ranked: true, slugs: ranked.slice(0, n) } : { ranked: false, slugs: pick(["unranked"]).slice(0, n) };
}

/** Guides les plus récemment mis à jour (puis ordre alphabétique du slug). */
export function recentGuides(guides: Guide[], n = 3): Guide[] {
  return [...guides].sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug)).slice(0, n);
}

export type HeroCandidate = { slug: string; name: string };

/** Joueurs ayant un grand visuel (public/heroes/<slug>.png, champ hasHero), dans l'ordre des données : la liste se déduit des données, jamais en dur. */
export function heroPool(players: Pick<Player, "slug" | "name" | "hasHero">[]): HeroCandidate[] {
  return players.filter((p) => p.hasHero).map((p) => ({ slug: p.slug, name: p.name }));
}

/** Héros rendu par défaut côté serveur : le joueur mis en avant s'il a un grand visuel, sinon le premier de la liste (null si liste vide). */
export function defaultHero(pool: HeroCandidate[], preferredSlug?: string): HeroCandidate | null {
  return pool.find((p) => p.slug === preferredSlug) ?? pool[0] ?? null;
}

/** Tirage du héros : au hasard dans la liste en évitant le dernier slug affiché ; un seul joueur = pas de tirage. `rand` ∈ [0,1). */
export function pickHero(pool: HeroCandidate[], lastSlug: string | null | undefined, rand: () => number): HeroCandidate | null {
  if (pool.length <= 1) return pool[0] ?? null;
  const others = pool.filter((p) => p.slug !== lastSlug);
  const from = others.length ? others : pool;
  return from[Math.min(from.length - 1, Math.floor(rand() * from.length))];
}
