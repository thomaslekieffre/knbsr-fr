/**
 * Validation du contenu AVANT écriture : réutilise les schémas de scripts/*.mjs (même code que `validate:data` et
 * `build-data`) et ajoute les contrôles pour les fichiers sans schéma partagé (événements, codes, masquage).
 * Renvoie des messages en français, un par champ.
 */
import { validateTierPatch as rawTier } from "../../../scripts/tierlist-schema.mjs";
import { validateCommunityList as rawCommunity } from "../../../scripts/community-schema.mjs";
import { validateForecast, validIso } from "../../../scripts/forecast-schema.mjs";
import { validateFiche } from "../../../scripts/player-schema.mjs";
import { checkGuideFile as rawGuide } from "../../../scripts/guides-schema.mjs";
import { checkAdminPath } from "./paths.ts";

export type KnownPlayers = Map<string, string | null>;
// Les schémas sont en JavaScript : on précise leurs signatures.
const validateTierPatch = rawTier as (j: unknown, slugs: KnownPlayers | null, file: string) => string[];
const validateCommunityList = rawCommunity as (j: unknown, slugs: KnownPlayers | null, file: string) => string[];
const checkGuideFile = rawGuide as (f: string, text: string, slugs: Set<string> | null) => { errors: string[] };
export type ValidationContext = { known: KnownPlayers };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const isHttp = (v: unknown) => typeof v === "string" && /^https?:\/\/\S+$/.test(v);
export const EVENT_ID_RE = /^[a-z0-9][a-z0-9-]{0,89}$/;
export const EVENT_STATUSES = ["confirmed", "theory"];

/** Liste manuelle d'événements (data/events.json). */
export function validateEvents(j: unknown, file = "data/events.json"): string[] {
  const errs: string[] = [];
  if (!Array.isArray(j)) return [`${file} : tableau attendu`];
  const ids = new Set<string>();
  j.forEach((e, i) => {
    const at = `${file}[${i}]`;
    if (!isObj(e)) return errs.push(`${at} : objet attendu`);
    if (!isStr(e.id) || !EVENT_ID_RE.test(e.id)) errs.push(`${at}.id : identifiant [a-z0-9-] attendu (90 caractères maximum)`);
    else if (ids.has(e.id)) errs.push(`${at}.id : « ${e.id} » en double`);
    else ids.add(e.id);
    if (!isStr(e.name)) errs.push(`${at}.name : nom obligatoire`);
    else if (e.name.length > 200) errs.push(`${at}.name : 200 caractères maximum`);
    if (e.type !== undefined && !isStr(e.type)) errs.push(`${at}.type : chaîne non vide attendue`);
    if (e.start != null && !validIso(e.start)) errs.push(`${at}.start : date YYYY-MM-DD valide attendue`);
    if (e.end != null && !validIso(e.end)) errs.push(`${at}.end : date YYYY-MM-DD valide attendue`);
    if (validIso(e.start) && validIso(e.end) && (e.end as string) < (e.start as string)) errs.push(`${at}.end : doit être postérieure ou égale au début`);
    if (e.region !== undefined && !isStr(e.region)) errs.push(`${at}.region : chaîne attendue (EU pour être affiché)`);
    if (e.status !== undefined && !EVENT_STATUSES.includes(e.status as string)) errs.push(`${at}.status : confirmed ou theory attendu`);
    if (e.players !== undefined && !(Array.isArray(e.players) && e.players.every((x) => typeof x === "string"))) errs.push(`${at}.players : tableau de noms attendu`);
    if (e.sources !== undefined) {
      if (!Array.isArray(e.sources)) errs.push(`${at}.sources : tableau de liens attendu`);
      else e.sources.forEach((s, k) => { if (!isHttp(s)) errs.push(`${at}.sources[${k}] : lien http(s) attendu`); });
    }
    if (e.note !== undefined && e.note !== null && typeof e.note !== "string") errs.push(`${at}.note : chaîne attendue`);
  });
  return errs;
}

export function validateHidden(j: unknown, file = "data/hidden-events.json"): string[] {
  if (!Array.isArray(j)) return [`${file} : tableau attendu`];
  return j.flatMap((x, i) => (typeof x === "string" && EVENT_ID_RE.test(x) ? [] : [`${file}[${i}] : identifiant d'événement attendu`]));
}

/** Codes cadeau (data/codes.json) : { _note?, codes: [...] }. */
export function validateCodes(j: unknown, file = "data/codes.json"): string[] {
  const errs: string[] = [];
  if (!isObj(j) || !Array.isArray(j.codes)) return [`${file} : objet { codes: [...] } attendu`];
  const seen = new Set<string>();
  j.codes.forEach((c, i) => {
    const at = `${file}.codes[${i}]`;
    if (!isObj(c)) return errs.push(`${at} : objet attendu`);
    if (!isStr(c.code) || !/^[A-Za-z0-9_-]{2,40}$/.test(c.code)) errs.push(`${at}.code : 2 à 40 caractères (lettres, chiffres, _ ou -)`);
    else if (seen.has(c.code.toLowerCase())) errs.push(`${at}.code : « ${c.code} » en double`);
    else seen.add(c.code.toLowerCase());
    if (c.reward != null && typeof c.reward !== "string") errs.push(`${at}.reward : chaîne ou null attendu`);
    if (!isStr(c.region)) errs.push(`${at}.region : chaîne attendue (eu, unknown…)`);
    if (c.expires != null && !validIso(c.expires)) errs.push(`${at}.expires : date YYYY-MM-DD valide ou null attendu`);
    if (c.permanent !== undefined && typeof c.permanent !== "boolean") errs.push(`${at}.permanent : booléen attendu`);
    if (c.permanent === true && c.expires) errs.push(`${at} : un code permanent n'a pas de date de fin`);
    if (typeof c.verified !== "boolean") errs.push(`${at}.verified : booléen attendu`);
    if (!validIso(c.added)) errs.push(`${at}.added : date YYYY-MM-DD valide attendue`);
    if (!isStr(c.source)) errs.push(`${at}.source : source obligatoire`);
  });
  return errs;
}

/** Valide le contenu texte destiné à `rel` (déjà vérifié par checkAdminPath). Renvoie les erreurs en français. */
export function validateContent(rel: string, content: string, ctx: ValidationContext): string[] {
  const c = checkAdminPath(rel);
  if (!c.ok) return [c.reason];
  if (content.length > 1_000_000) return [`${rel} : fichier trop volumineux (1 Mo maximum)`];
  if (c.kind === "guide") {
    const r = checkGuideFile(`${c.id}.${rel.endsWith(".fr.md") ? "fr" : "en"}.md`, content, new Set(ctx.known.keys()))
    return r.errors;
  }
  let j: unknown;
  try {
    j = JSON.parse(content);
  } catch (e) {
    return [`${rel} : JSON illisible (${(e as Error).message})`];
  }
  const name = rel.split("/").pop() as string;
  switch (c.kind) {
    case "events": return validateEvents(j, rel);
    case "hidden": return validateHidden(j, rel);
    case "codes": return validateCodes(j, rel);
    case "forecast": return validateForecast(j) as string[];
    case "tierlist": {
      const errs = validateTierPatch(j, ctx.known, name);
      const id = (j as { patch?: { id?: string } })?.patch?.id;
      if (id && id !== c.id) errs.push(`${name}.patch.id (« ${id} ») doit être égal au nom du fichier`);
      return errs;
    }
    case "community": {
      const errs = validateCommunityList(j, ctx.known, name);
      const id = (j as { id?: string })?.id;
      if (id && id !== c.id) errs.push(`${name}.id (« ${id} ») doit être égal au nom du fichier`);
      return errs;
    }
    case "player": {
      const errs: string[] = [];
      validateFiche(j, errs, name);
      const slug = (j as { slug?: string })?.slug;
      if (slug !== c.id) errs.push(`${name}.slug : doit être « ${c.id} » (nom du fichier)`);
      return errs;
    }
  }
  return [];
}

/** Extrait le paramètre `d` d'un lien `/tier-list/partage#d=…` (URL complète, chemin ou fragment seul). */
export function extractShareData(input: string): string {
  const s = input.trim();
  const hash = s.includes("#") ? s.slice(s.indexOf("#") + 1) : s.startsWith("d=") ? s : "";
  for (const part of hash.split("&")) if (part.startsWith("d=")) return part.slice(2);
  return "";
}
