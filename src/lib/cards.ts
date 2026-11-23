import type { CardPlayer } from "@/components/players/PlayerCard";
import type { Player } from "./types";

export const toCard = (p: Player): CardPlayer => ({
  slug: p.slug, name: p.name, position: p.position, school: p.school, tags: p.tags, title: p.title, special: p.special, hasPortrait: p.hasPortrait,
  owned: p.testAccount.owned, rank: p.testAccount.rank, level: p.testAccount.level, score: p.testAccount.score, talentPct: p.testAccount.talentPct,
});
