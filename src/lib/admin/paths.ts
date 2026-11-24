/**
 * Liste blanche des fichiers que l'admin peut lire/écrire. Le chemin reçu est comparé tel quel (aucune
 * normalisation) à des motifs stricts : tout ce qui n'y correspond pas exactement est refusé
 * (`..`, chemin absolu, antislash, majuscules, octet nul, extension autre que .json/.md…).
 */
export type AdminKind = "events" | "codes" | "forecast" | "hidden" | "tierlist" | "community" | "player" | "guide";

const ID = "[a-z0-9][a-z0-9-]{0,79}";
const RULES: { kind: AdminKind; re: RegExp }[] = [
  { kind: "events", re: /^data\/events\.json$/ },
  { kind: "codes", re: /^data\/codes\.json$/ },
  { kind: "forecast", re: /^data\/roadmap-forecast\.json$/ },
  { kind: "hidden", re: /^data\/hidden-events\.json$/ },
  { kind: "tierlist", re: new RegExp(`^data/tierlists/(${ID})\\.json$`) },
  { kind: "community", re: new RegExp(`^data/community-tierlists/(${ID})\\.json$`) },
  { kind: "player", re: new RegExp(`^data/players/(${ID})\\.json$`) },
  { kind: "guide", re: new RegExp(`^content/guides/(${ID})\\.(fr|en)\\.md$`) },
];

export type PathCheck = { ok: true; kind: AdminKind; rel: string; id: string | null } | { ok: false; reason: string };

export function checkAdminPath(rel: unknown): PathCheck {
  if (typeof rel !== "string" || rel.length === 0 || rel.length > 200) return { ok: false, reason: "Chemin invalide." };
  for (const { kind, re } of RULES) {
    const m = re.exec(rel);
    if (m) return { ok: true, kind, rel, id: m[1] ?? null };
  }
  return { ok: false, reason: "Chemin hors liste blanche." };
}

export const isAdminPath = (rel: unknown): boolean => checkAdminPath(rel).ok;

/** Dossiers listables (une entrée = un fichier de la liste blanche). */
export const LIST_DIRS = ["data/tierlists", "data/community-tierlists", "data/players", "content/guides"] as const;
export const isListDir = (d: unknown): d is (typeof LIST_DIRS)[number] => typeof d === "string" && (LIST_DIRS as readonly string[]).includes(d);

/** Fichiers générés par `build-data` : inclus dans la publication (suivis par git) mais jamais écrits par l'API. */
export const isGeneratedPath = (rel: string): boolean => /^src\/data\/[a-z0-9.-]+\.generated\.json$/.test(rel);
/** Fichiers pris en compte par « Publier ». */
export const isPublishablePath = (rel: string): boolean => isAdminPath(rel) || isGeneratedPath(rel);
