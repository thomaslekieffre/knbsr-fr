/**
 * Garde des routes de l'admin local : fonctions pures, testées par `node --test`.
 * Règles : développement uniquement (sinon 404), Host local, Origin/Referer de la même origine, JSON pour les écritures.
 */
export type GuardInput = {
  nodeEnv: string | undefined;
  method: string;
  host: string | null;
  origin: string | null;
  referer: string | null;
  contentType: string | null;
};
export type GuardResult = { ok: true } | { ok: false; status: 403 | 404 | 415; reason: string };

/** L'admin n'existe qu'en développement : tout autre NODE_ENV (production, test, absent) => indisponible. */
export const isAdminEnabled = (nodeEnv: string | undefined): boolean => nodeEnv === "development";

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(?::(\d{1,5}))?$/i;

/** Valeur d'en-tête Host acceptée (hôte local, port facultatif), normalisée en minuscules ; sinon null. */
export function normalizeLocalHost(host: string | null | undefined): string | null {
  if (typeof host !== "string") return null;
  const m = LOCAL_HOST.exec(host);
  if (!m) return null;
  if (m[2] !== undefined && Number(m[2]) > 65535) return null;
  return host.toLowerCase();
}

/** Origine (schéma + hôte + port) d'une URL absolue http(s), ou null. */
function originOf(value: string): string | null {
  try {
    const u = new URL(value);
    if (u.protocol !== "http:") return null;
    return u.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function checkAdminRequest(i: GuardInput): GuardResult {
  if (!isAdminEnabled(i.nodeEnv)) return { ok: false, status: 404, reason: "Introuvable" };
  const host = normalizeLocalHost(i.host);
  if (!host) return { ok: false, status: 403, reason: "Hôte refusé : l'admin n'accepte que localhost, 127.0.0.1 et [::1]." };
  const expected = `http://${host}`;
  // Origin prime ; sans Origin (GET même origine), le Referer sert de preuve. Aucun des deux => refus.
  if (i.origin !== null) {
    if (i.origin === "null" || originOf(i.origin) !== expected) return { ok: false, status: 403, reason: "Origine refusée (requête d'un autre site)." };
  } else if (i.referer !== null) {
    if (originOf(i.referer) !== expected) return { ok: false, status: 403, reason: "Referer refusé (requête d'un autre site)." };
  } else {
    return { ok: false, status: 403, reason: "Origin ou Referer de la même origine obligatoire." };
  }
  const method = i.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    if (!/^application\/json(\s*;|$)/i.test(i.contentType ?? "")) return { ok: false, status: 415, reason: "Content-Type application/json obligatoire." };
  }
  return { ok: true };
}
