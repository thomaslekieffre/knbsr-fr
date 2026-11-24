import communityJson from "@/data/community-tierlists.generated.json";
import type { Tier } from "./types";
import type { TierScope } from "./tierScope";

/** data/community-tierlists/*.json (validé par scripts/validate-data.mjs, copié par build-data) : publiées par l'équipe. Récentes d'abord. */
export type CommunityList = { v: 1; id: string; scope: TierScope; title: string; author: string; date: string; contact?: string; tiers: Partial<Record<Tier, string[]>> };
export const communityLists = communityJson as unknown as CommunityList[];
