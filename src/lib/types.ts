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

/** Relevé du compte de test : valeurs propres à CE compte, pas des stats intrinsèques du joueur. */
export type TestAccount = { owned?: boolean; rank?: string; level?: number; levelMax?: boolean; score?: number; talentPct?: number };

export type PlayerSkin = { name: string; bonus?: string; rarity?: string; status?: string; image?: string };

export type Player = {
  slug: string;
  name: string;
  position: Position | null; // null = inconnu / "?" dans le jeu
  special?: boolean;
  school?: string;
  tags: string[];
  cv?: string;
  title?: string;
  hasPortrait?: boolean; // public/portraits/<slug>.png présent
  hasHero?: boolean; // public/heroes/<slug>.png présent
  hasSkillIcons?: boolean; // public/skills/<slug>/<1-5>.jpg présents
  hasSkillVideos?: boolean; // public/videos/<slug>/<1-5>.mp4 présents
  hasAwakeningIcons?: boolean; // public/awakening/<slug>/<1-6>.jpg présents
  image?: string; // optionnel : URL/chemin d'un portrait que TU as le droit d'utiliser
  statsBars?: Record<string, number>;
  statsBarsMax?: number;
  skillSlots?: number;
  skills: Skill[];
  talent?: Talent;
  bonds: Bond[];
  awakening?: Awakening;
  skins?: PlayerSkin[];
  testAccount: TestAccount;
  sources?: string[];
  unreadable?: string[]; // notes de relevé (textes tronqués / déduits à l'écran)
};

/** Événement : `confirmed` = annonce officielle ; `theory` = non confirmé. Aucune date n'est estimée par le site. */
export type GameEvent = {
  id: string;
  name: string;
  type: string; // gacha | collab | anniversaire | event | player | … (libre)
  start: string | null;
  end: string | null;
  players: string[];
  playerSlugs: (string | null)[];
  status: "confirmed" | "theory";
  sources: string[];
  note?: string;
  /** Date de début indicative calculée à partir d'une prévision communautaire (jamais officielle) : toujours `theory`, sans fin. */
  indicative?: boolean;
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
  /** Tier list globale (tous postes confondus), optionnelle : établie à la main, jamais déduite des postes. */
  global?: Partial<Record<TierKey, TierPlacement[]>>;
  notes?: Loc;
};

export type GuideCategory = "bases" | "attaque" | "defense" | "progression" | "systemes";
export const GUIDE_CATEGORIES: GuideCategory[] = ["bases", "attaque", "defense", "progression", "systemes"];
export type GuideText = { title: string; summary: string; source: string; body: string };
export type Guide = { slug: string; category: GuideCategory; status: "draft" | "validated"; updated: string; players: string[]; fr: GuideText; en: GuideText };

/** Prévision communautaire des bannières (src/data/roadmap-forecast.generated.json, issu de data/roadmap-forecast.json). Dates = indicatives. */
export type ForecastVariant = "MIRACLE" | "ZONE" | "SP" | "LAST GAME" | "CLASSIQUE";
export type ForecastItem = {
  order: number;
  wave: string | null;
  name: string;
  slug: string | null;
  variant: ForecastVariant;
  nickname: string | null;
  uncertain: boolean;
  weeksAfterPrevious: number | null;
  companion?: { name: string; slug: string | null; variant: ForecastVariant };
  /** Date de début indicative (n°0 : date confirmée de l'ancre). */
  start: string;
  end: string | null;
  label: string;
  /** Id de l'événement du calendrier (n°0 : événement d'ancre confirmé). */
  eventId: string;
};
export type Forecast = {
  source: { name: string; author: string; visual: string; note: string };
  anchor: { eventId: string; start: string; end: string };
  waves: { id: string; name: string; note: string | null }[];
  items: ForecastItem[];
};
