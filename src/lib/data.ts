import playersJson from "@/data/players.generated.json";
import eventsJson from "@/data/events.generated.json";
import guidesJson from "@/data/guides.generated.json";
import forecastJson from "@/data/roadmap-forecast.generated.json";
import codesJson from "../../data/codes.json";
import type { GiftCode } from "./codes";
import type { Forecast, GameEvent, Guide, Player } from "./types";

export const players = playersJson as unknown as Player[];
export const events = eventsJson as unknown as GameEvent[];

export const codes = (codesJson as { codes: GiftCode[] }).codes;
export const forecast = forecastJson as unknown as Forecast;
/** Les brouillons ne sont visibles qu'en local (next dev) : en production, seuls les contenus validés sont publiés. */
export const SHOW_DRAFTS = process.env.NODE_ENV !== "production";
export const guides = (guidesJson as unknown as Guide[]).filter((g) => SHOW_DRAFTS || g.status === "validated");
export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);
export const getPlayer = (slug: string) => players.find((p) => p.slug === slug);
export const getEvent = (id: string) => events.find((e) => e.id === id);
export const schools = () => [...new Set(players.map((p) => p.school).filter((s): s is string => !!s))].sort();

/** Teinte déterministe pour les fonds sans visuel : dérivée de l'école, sinon du nom. */
export function hueOf(p: Pick<Player, "school" | "name">): number {
  const s = p.school || p.name;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}
export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
/** Comparaison sans accents ni casse. */
export const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Joueurs sous forme légère pour les vues de tier list (portrait, poste, école) : transmis aux composants clients. */
export const tierPlayerMap = (): Record<string, { slug: string; name: string; school?: string; position: string | null; hasPortrait?: boolean }> =>
  Object.fromEntries(players.map((p) => [p.slug, { slug: p.slug, name: p.name, school: p.school, position: p.position, hasPortrait: p.hasPortrait }]));
