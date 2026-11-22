import playersJson from "@/data/players.generated.json";
import roadmapJson from "@/data/roadmap.generated.json";
import type { Player, RoadmapEntry } from "./types";

export const players = playersJson as unknown as Player[];
export const roadmap = roadmapJson as unknown as RoadmapEntry[];

export const getPlayer = (slug: string) => players.find((p) => p.slug === slug);
export const schools = () => [...new Set(players.map((p) => p.school).filter((s): s is string => !!s))].sort();

/** Couleur déterministe (teinte) pour les portraits génériques : dérivée de l'école, sinon du nom. */
export function hueOf(p: Pick<Player, "school" | "name">): number {
  const s = p.school || p.name;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}
export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
