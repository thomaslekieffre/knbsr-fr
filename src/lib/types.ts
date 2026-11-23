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
export type TestAccount = { owned?: boolean; rank?: string; level?: number; score?: number; talentPct?: number };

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

export type RoadmapEntry = {
  name: string;
  type: "gacha" | "collab" | "anniversaire" | "event";
  start: string | null;
  end: string | null;
  players: string[];
  region: "JP" | "EU" | "GLOBAL" | "SEA";
  status: "confirmed" | "estimated";
  source: string;
};

export type TierEntry = { slug: string; position: Position; tier: string; reason_fr?: string; reason_en?: string };
export type TierList = { status: "draft" | "validated"; updated: string | null; tiers: string[]; entries: TierEntry[] };
