/**
 * Tier lists utilisateur : modèle, encodage compact dans l'URL (partage sans serveur), validation.
 * Fonctions pures, sans dépendance ni accès aux données : testables par `node --test`.
 *
 * Format de partage (version 1) : JSON compact `[1, "g"|"PG"|…, titre, auteur, [[S],[A],[B],[C],[D]]]`
 * encodé en UTF-8 puis base64url (sans compression : une liste complète tient en ~600 caractères).
 * La donnée n'est jamais interprétée comme du HTML : tout texte est assaini et rendu par React / canvas.
 */
import { TIERS } from "./types.ts";
import type { Tier } from "./types.ts";
import { emptyTiers, SCOPES } from "./tierScope.ts";
import type { TierScope, TierSlugs } from "./tierScope.ts";

export const FORMAT_VERSION = 1;
export const MAX_TITLE = 60;
export const MAX_AUTHOR = 40;
export const MAX_PLAYERS = 80;
/** Taille maximale de la donnée encodée (caractères base64url) : rejet au-delà, avant tout décodage. */
export const MAX_ENCODED = 6000;

export type UserTierlist = { v: 1; scope: TierScope; title: string; author?: string; tiers: TierSlugs };
export type LocalTierlist = UserTierlist & { id: string; updated: number };
/** slug -> poste du joueur (null/"?" = inconnu) : joueurs connus du site. */
export type KnownPlayers = ReadonlyMap<string, string | null>;

export type TierlistError =
  | "empty" | "too-large" | "bad-encoding" | "bad-format" | "bad-version" | "bad-scope"
  | "bad-text" | "unknown-player" | "wrong-position" | "duplicate" | "too-many";
export type Result<T> = { ok: true; value: T } | { ok: false; error: TierlistError; detail?: string };
const fail = (error: TierlistError, detail?: string): { ok: false; error: TierlistError; detail?: string } => ({ ok: false, error, detail });

const UNSAFE = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;
/** Retire contrôles et marques bidirectionnelles, compacte les espaces, tronque (en points de code). */
export function sanitizeText(s: string, max: number): string {
  return Array.from(s.replace(UNSAFE, " ").replace(/\s+/g, " ").trim()).slice(0, max).join("").trim();
}

export const defaultTitle = (scope: TierScope, lang: "fr" | "en" = "fr"): string =>
  scope === "global" ? (lang === "fr" ? "Ma tier list globale" : "My global tier list") : lang === "fr" ? `Ma tier list ${scope}` : `My ${scope} tier list`;

// ---- base64url ----
export function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function fromBase64Url(data: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(data) || data.length % 4 === 1) return null;
  try {
    const b64 = data.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

const SCOPE_CODE = (s: TierScope) => (s === "global" ? "g" : s);
const scopeFromCode = (c: unknown): TierScope | null => (c === "g" ? "global" : SCOPES.find((s) => s === c && s !== "global") ?? null);

export const countPlayers = (tiers: TierSlugs): number => TIERS.reduce((n, k) => n + tiers[k].length, 0);

/** Valide un objet quelconque (donnée décodée, stockage local, fichier communautaire) et le renvoie assaini. */
export function validateTierlist(input: unknown, known: KnownPlayers): Result<UserTierlist> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("bad-format");
  const o = input as Record<string, unknown>;
  if (o.v !== FORMAT_VERSION) return fail("bad-version");
  const scope = scopeFromCode(o.scope === "global" ? "g" : o.scope);
  if (!scope) return fail("bad-scope");
  if (typeof o.title !== "string" || (o.author !== undefined && typeof o.author !== "string")) return fail("bad-text");
  const tiersIn = o.tiers as Record<string, unknown> | undefined;
  if (!tiersIn || typeof tiersIn !== "object" || Array.isArray(tiersIn)) return fail("bad-format");
  const tiers = emptyTiers();
  const seen = new Set<string>();
  for (const k of TIERS) {
    const list = tiersIn[k];
    if (list === undefined) continue;
    if (!Array.isArray(list)) return fail("bad-format", k);
    for (const slug of list) {
      if (typeof slug !== "string") return fail("bad-format", k);
      if (!known.has(slug)) return fail("unknown-player", slug.slice(0, 40));
      if (scope !== "global" && (known.get(slug) ?? "?") !== scope) return fail("wrong-position", slug);
      if (seen.has(slug)) return fail("duplicate", slug);
      seen.add(slug);
      tiers[k as Tier].push(slug);
    }
  }
  if (seen.size > MAX_PLAYERS) return fail("too-many");
  const title = sanitizeText(o.title, MAX_TITLE) || defaultTitle(scope);
  const author = typeof o.author === "string" ? sanitizeText(o.author, MAX_AUTHOR) : "";
  return { ok: true, value: { v: 1, scope, title, ...(author ? { author } : {}), tiers } };
}

/** Encode une liste (déjà valide) ; null si elle dépasse la taille maximale. */
export function encodeTierlist(list: UserTierlist): string | null {
  const wire = [FORMAT_VERSION, SCOPE_CODE(list.scope), sanitizeText(list.title, MAX_TITLE), sanitizeText(list.author ?? "", MAX_AUTHOR), TIERS.map((k) => list.tiers[k])];
  const data = toBase64Url(JSON.stringify(wire));
  return data.length > MAX_ENCODED ? null : data;
}

export function decodeTierlist(data: string, known: KnownPlayers): Result<UserTierlist> {
  if (!data) return fail("empty");
  if (data.length > MAX_ENCODED) return fail("too-large");
  const json = fromBase64Url(data);
  if (json == null) return fail("bad-encoding");
  let wire: unknown;
  try {
    wire = JSON.parse(json);
  } catch {
    return fail("bad-encoding");
  }
  if (!Array.isArray(wire) || wire.length !== 5) return fail("bad-format");
  const [v, scope, title, author, rows] = wire as unknown[];
  if (!Array.isArray(rows) || rows.length !== TIERS.length) return fail("bad-format");
  const tiers: Record<string, unknown> = {};
  TIERS.forEach((k, i) => (tiers[k] = rows[i]));
  return validateTierlist({ v, scope: scope === "g" ? "global" : scope, title, author, tiers }, known);
}

/** Clés localStorage (listes enregistrées, liste ouverte). */
export const LISTS_KEY = "kuroba.tierlists.v1";
export const CURRENT_KEY = "kuroba.tierlists.current";

export const SHARE_PATH = "/tier-list/partage";
export const CREATE_PATH = "/tier-list/creer";

/** Chemin de partage (`/tier-list/partage#d=…`) ou null si trop gros. */
export function sharePath(list: UserTierlist, base: string = SHARE_PATH): string | null {
  const d = encodeTierlist(list);
  return d == null ? null : `${base}#d=${d}`;
}

/** Extrait `d` d'un fragment (`#d=…`, `d=…`, éventuels autres paramètres ignorés). */
export function dataFromHash(hash: string): string {
  const h = hash.replace(/^#/, "");
  for (const part of h.split("&")) if (part.startsWith("d=")) return part.slice(2);
  return "";
}

// ---- Édition (pure) ----
/** Place `slug` dans `to` (ou le retire si `to` est null), en garantissant l'unicité. Ne mute pas. */
export function moveSlug(tiers: TierSlugs, slug: string, to: Tier | null, index?: number): TierSlugs {
  const out = emptyTiers();
  for (const k of TIERS) out[k] = tiers[k].filter((s) => s !== slug);
  if (to) {
    const at = index == null ? out[to].length : Math.max(0, Math.min(index, out[to].length));
    out[to].splice(at, 0, slug);
  }
  return out;
}

/** Retire les joueurs inconnus ou qui ne correspondent pas au périmètre. */
export function fitToScope(tiers: TierSlugs, scope: TierScope, known: KnownPlayers): TierSlugs {
  const out = emptyTiers();
  for (const k of TIERS) out[k] = tiers[k].filter((s) => known.has(s) && (scope === "global" || (known.get(s) ?? "?") === scope));
  return out;
}

export const slugsOf = (tiers: TierSlugs): string[] => TIERS.flatMap((k) => tiers[k]);

/** Relit les listes enregistrées en localStorage : ignore les entrées illisibles, retire les joueurs devenus inconnus. */
export function parseLocalLists(raw: unknown, known: KnownPlayers): LocalTierlist[] {
  if (!Array.isArray(raw)) return [];
  const out: LocalTierlist[] = [];
  for (const item of raw.slice(0, 50)) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    if (typeof o.id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(o.id)) continue;
    const scope = scopeFromCode(o.scope === "global" ? "g" : o.scope);
    const t = o.tiers as Record<string, unknown> | undefined;
    if (!scope || !t || typeof t !== "object") continue;
    const clean: Record<string, string[]> = {};
    for (const k of TIERS) clean[k] = Array.isArray(t[k]) ? (t[k] as unknown[]).filter((s): s is string => typeof s === "string") : [];
    const fitted = fitToScope(clean as TierSlugs, scope, known);
    const seen = new Set<string>();
    for (const k of TIERS) fitted[k] = fitted[k].filter((s) => (seen.has(s) ? false : (seen.add(s), true)));
    const r = validateTierlist({ v: 1, scope, title: o.title, author: o.author, tiers: fitted }, known);
    if (r.ok) out.push({ ...r.value, id: o.id, updated: typeof o.updated === "number" && Number.isFinite(o.updated) ? o.updated : 0 });
  }
  return out;
}

export const newId = (): string => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
