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
  hasPortrait?: boolean; // public/portraits/<slug>.jpg présent
  hasHero?: boolean; // public/heroes/<slug>.jpg présent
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

/** Seules ces régions sont affichées (la version globale) ; les entrées d'une autre région sont ignorées à la fusion. */
export type EventRegion = "GLOBAL" | "EU" | "NA" | "US" | "SEA";
/** Groupes de filtre, dans l'ordre d'affichage. NA et US sont regroupés sous « NA/US ». */
export const EVENT_REGION_GROUPS = [
  { label: "GLOBAL", regions: ["GLOBAL"] },
  { label: "EU", regions: ["EU"] },
  { label: "NA/US", regions: ["NA", "US"] },
  { label: "SEA", regions: ["SEA"] },
] as const satisfies readonly { label: string; regions: readonly EventRegion[] }[];
export const regionLabel = (r: EventRegion): string => EVENT_REGION_GROUPS.find((g) => (g.regions as readonly string[]).includes(r))?.label ?? r;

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
export type TierKey = Tier | "unranked";
export type TierPos = Position | "?";
export const TIER_POS: TierPos[] = ["PG", "SG", "SF", "PF", "C", "?"];
/** Texte simple (langue de rédaction) ou bilingue. */
export type Loc = string | { fr?: string; en?: string };
export type TierPlacement = { slug: string; reason?: Loc; source?: string };
/** data/tierlists/<patchId>.json (copié tel quel dans src/data/tierlists.generated.json) */
export type TierPatch = {
  patch: { id: string; name: string; date: string; region: string };
  draft?: boolean;
  positions: Partial<Record<TierPos, Partial<Record<TierKey, TierPlacement[]>>>>;
  notes?: Loc;
};

export type GuideCategory = "bases" | "attaque" | "defense" | "progression" | "systemes";
export const GUIDE_CATEGORIES: GuideCategory[] = ["bases", "attaque", "defense", "progression", "systemes"];
export type GuideText = { title: string; summary: string; source: string; body: string };
export type Guide = { slug: string; category: GuideCategory; status: "draft" | "validated"; updated: string; players: string[]; fr: GuideText; en: GuideText };
