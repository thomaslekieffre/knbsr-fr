export type Position = "PG" | "SG" | "SF" | "PF" | "C";
export const POSITIONS: Position[] = ["PG", "SG", "SF", "PF", "C"];

export type Bond = {
  name: string;
  progress?: string; // ex. "3/12"
  activated?: boolean;
  members: string[]; // noms tels qu'affichés dans le jeu
  memberSlugs: string[]; // résolus par scripts/build-data.mjs
  description?: string;
};

export type AwakeningNode = { index?: string; name?: string; effect?: string; description?: string; unlocked?: boolean };
export type Awakening = {
  level?: number;
  stars?: number;
  stars_max?: number;
  nodes: AwakeningNode[]; // normalisé par scripts/build-data.mjs (ancien format chaînes accepté en entrée)
};

export type Skill = { slot?: number; name: string; description?: string; talentText?: string; isUltimate?: boolean; type?: string };
export type Talent = { name?: string; description?: string };

/** Relevé du compte de test : valeurs propres à CE compte, pas des stats intrinsèques du perso. */
export type TestAccount = { owned?: boolean; rank?: string; level?: number; levelMax?: boolean; score?: number; talentPct?: number };

export type Player = {
  slug: string;
  name: string;
  position: Position | null; // null = inconnu / "?" dans le jeu
  special?: boolean;
  school?: string;
  tags: string[];
  cv?: string;
  title?: string;
  image?: string; // optionnel : URL/chemin d'un portrait que TU as le droit d'utiliser
  statsBars?: Record<string, number>;
  statsBarsMax?: number;
  skillSlots?: number;
  skills: Skill[];
  talent?: Talent;
  bonds: Bond[];
  awakening?: Awakening;
  testAccount: TestAccount;
  sources?: string[];
  unreadable?: string[]; // notes de relevé (textes tronqués / déduits à l'écran)
};

export type EventRegion = "JP" | "EU" | "GLOBAL" | "SEA" | "US";
export const EVENT_REGIONS: EventRegion[] = ["JP", "EU", "GLOBAL", "SEA", "US"];

/** Événement : `confirmed` = annonce officielle ; `theory` = non confirmé. Aucune date n'est estimée par le site. */
export type GameEvent = {
  id: string;
  name: string;
  type: string; // gacha | collab | anniversaire | event | player | … (libre)
  start: string | null;
  end: string | null;
  players: string[];
  playerSlugs: (string | null)[];
  region: EventRegion;
  status: "confirmed" | "theory";
  sources: string[];
  note?: string;
};

export const TIERS = ["S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];
export type TierPlacement = { slug: string; reason?: string; source?: string };
/** data/tierlists/<patchId>.json */
export type TierPatch = {
  patch: { id: string; name: string; date: string; region: string };
  draft?: boolean;
  positions: Record<Position, Partial<Record<Tier | "unranked", TierPlacement[]>>>;
  notes?: string;
};
