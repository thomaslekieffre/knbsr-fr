import { getPlayer, players } from "./data";
import type { Bond, Player } from "./types";

export const TEAM_SIZE = 3;

export const parseTeam = (raw: string | null): (string | "")[] => {
  const parts = (raw ?? "").split(",").slice(0, TEAM_SIZE);
  const out: string[] = [];
  for (let i = 0; i < TEAM_SIZE; i++) out.push(parts[i] && getPlayer(parts[i]) && !out.includes(parts[i]) ? parts[i] : "");
  return out;
};
export const serializeTeam = (slugs: string[]) => (slugs.some(Boolean) ? slugs.join(",") : "");

export type BondStatus = { bond: Bond; owner: string; active: boolean; missing: string[] };

/** Bonds connus dont au moins un membre est dans l'équipe ; actif si tous les membres y sont. Dédupliqués par nom+membres. */
export function teamBonds(team: Player[]): BondStatus[] {
  const slugs = new Set(team.map((p) => p.slug));
  const seen = new Set<string>();
  const res: BondStatus[] = [];
  for (const p of players) {
    for (const b of p.bonds) {
      if (!b.memberSlugs.some((m) => slugs.has(m))) continue;
      const key = b.name + "|" + [...b.memberSlugs].sort().join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      const missing = b.members.filter((_, i) => !slugs.has(b.memberSlugs[i]));
      res.push({ bond: b, owner: p.name, active: missing.length === 0, missing });
    }
  }
  return res.sort((a, b) => Number(b.active) - Number(a.active));
}

/** Regroupe les membres par école connue. */
export function schoolGroups(team: Player[]) {
  const m = new Map<string, Player[]>();
  for (const p of team) if (p.school) m.set(p.school, [...(m.get(p.school) ?? []), p]);
  return [...m.entries()].map(([school, members]) => ({ school, members })).sort((a, b) => b.members.length - a.members.length);
}
