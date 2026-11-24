/**
 * Opérations serveur de l'admin local (lecture/écriture de la liste blanche, régénération, git).
 * Importé UNIQUEMENT par les routes `*.dev.ts` : absent du build de production.
 */
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { AdminFsError, backupCount, readManaged, undoManaged, writeManaged } from "./fsops.ts";
import { gitState, publish } from "./git.ts";
import { checkAdminPath, isListDir } from "./paths.ts";
import { validateContent } from "./validate.ts";
import type { KnownPlayers } from "./validate.ts";

export const ROOT = process.cwd();
const MAX_OPS = 12;

export type BuildResult = { ok: boolean; output: string };

export function runBuild(root = ROOT): Promise<BuildResult> {
  return new Promise((resolve) => {
    execFile(process.execPath, ["scripts/build-data.mjs"], { cwd: root, timeout: 120_000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ ok: !err, output: `${stdout}${stderr}`.trim() });
    });
  });
}

const readJsonFile = <T,>(rel: string, fallback: T): T => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")) as T; } catch { return fallback; }
};

type GenPlayer = { slug: string; name: string; position: string | null };
export const loadPlayers = () => readJsonFile<Record<string, unknown>[]>("src/data/players.generated.json", []);
export function knownPlayers(): KnownPlayers {
  return new Map((loadPlayers() as unknown as GenPlayer[]).map((p) => [p.slug, p.position ?? null]));
}

/** Réindente comme le fichier existant (détecté), sinon 2 espaces ; fin de fichier par un saut de ligne. */
function canonicalJson(text: string, existing: string | null): string {
  const indent = existing ? /\n( +)\S/.exec(existing)?.[1].length ?? 2 : 2;
  return JSON.stringify(JSON.parse(text), null, Math.min(indent, 4)) + "\n";
}

export type Op = { path: string; content: string | null };
export type ApplyResult =
  | { ok: true; build: BuildResult; written: string[] }
  | { ok: false; stage: "request" | "validation" | "write" | "build"; errors: string[]; build?: BuildResult };

export async function applyOps(raw: unknown): Promise<ApplyResult> {
  const ops = (raw as { ops?: unknown })?.ops;
  if (!Array.isArray(ops) || ops.length === 0 || ops.length > MAX_OPS) return { ok: false, stage: "request", errors: [`ops : 1 à ${MAX_OPS} opérations attendues`] };
  const checked: Op[] = [];
  const errors: string[] = [];
  const known = knownPlayers();
  const seenPaths = new Set<string>();
  for (const o of ops) {
    const p = (o as Op)?.path;
    const c = checkAdminPath(p);
    if (!c.ok) { errors.push(`${String(p).slice(0, 80)} : ${c.reason}`); continue; }
    if (seenPaths.has(c.rel)) { errors.push(`${c.rel} : opération en double`); continue; }
    seenPaths.add(c.rel);
    const content = (o as Op).content;
    if (content !== null && typeof content !== "string") { errors.push(`${c.rel} : contenu texte ou null attendu`); continue; }
    if (content === null) {
      if (!["tierlist", "community", "player", "guide"].includes(c.kind)) { errors.push(`${c.rel} : suppression non autorisée pour ce fichier`); continue; }
      if (readManaged(ROOT, c.rel) === null) { errors.push(`${c.rel} : fichier inexistant`); continue; }
      checked.push({ path: c.rel, content: null });
      continue;
    }
    let text = content;
    if (c.rel.endsWith(".json")) {
      try { text = canonicalJson(content, readManaged(ROOT, c.rel)); } catch (e) { errors.push(`${c.rel} : JSON illisible (${(e as Error).message})`); continue; }
    } else if (!text.endsWith("\n")) text += "\n";
    if (c.kind === "player") {
      try { const j = JSON.parse(text) as { slug?: string; position?: string }; if (j.slug) known.set(j.slug, j.position && j.position !== "?" ? j.position : null); } catch { /* signalé par la validation */ }
    }
    checked.push({ path: c.rel, content: text });
  }
  if (errors.length) return { ok: false, stage: "validation", errors };
  for (const o of checked) if (o.content !== null) errors.push(...validateContent(o.path, o.content, { known }));
  if (errors.length) return { ok: false, stage: "validation", errors };

  const done: string[] = [];
  try {
    for (const o of checked) { writeManaged(ROOT, o.path, o.content); done.push(o.path); }
  } catch (e) {
    for (const p of done.reverse()) undoManaged(ROOT, p);
    return { ok: false, stage: "write", errors: [e instanceof AdminFsError ? e.message : `Écriture impossible : ${(e as Error).message}`] };
  }
  const build = await runBuild();
  if (!build.ok) {
    // Les contrôles croisés de build-data ont échoué : on remet l'état précédent pour ne pas casser le site local.
    for (const p of done.reverse()) undoManaged(ROOT, p);
    await runBuild();
    return { ok: false, stage: "build", errors: ["La régénération des données a échoué ; la modification a été annulée automatiquement.", ...build.output.split("\n").filter(Boolean)], build };
  }
  return { ok: true, build, written: done };
}

export async function undoFile(rel: unknown): Promise<{ ok: true; result: string; build: BuildResult } | { ok: false; error: string }> {
  const c = checkAdminPath(rel);
  if (!c.ok) return { ok: false, error: c.reason };
  const r = undoManaged(ROOT, c.rel);
  if (!r) return { ok: false, error: "Aucune version précédente à restaurer pour ce fichier." };
  const build = await runBuild();
  return { ok: true, result: r, build };
}

export function readFileInfo(rel: unknown) {
  const c = checkAdminPath(rel);
  if (!c.ok) return { ok: false as const, error: c.reason };
  const content = readManaged(ROOT, c.rel);
  return { ok: true as const, path: c.rel, exists: content !== null, content, backups: backupCount(ROOT, c.rel) };
}

export function listDir(dir: unknown) {
  if (!isListDir(dir)) return { ok: false as const, error: "Dossier non listable." };
  const full = path.join(ROOT, dir);
  const files = fs.existsSync(full) ? fs.readdirSync(full).filter((n) => checkAdminPath(`${dir}/${n}`).ok).sort() : [];
  return { ok: true as const, files: files.map((n) => ({ path: `${dir}/${n}`, name: n, backups: backupCount(ROOT, `${dir}/${n}`) })) };
}

/** Données regroupées pour les écrans (fichiers sources + sorties générées, relues à chaque appel). */
export function bundle() {
  const manualEvents = readJsonFile<unknown[]>("data/events.json", []);
  const codes = readJsonFile<{ _note?: string; codes: unknown[] }>("data/codes.json", { codes: [] });
  return {
    players: loadPlayers(),
    events: readJsonFile<unknown[]>("src/data/events.generated.json", []),
    manualEvents,
    hidden: readJsonFile<string[]>("data/hidden-events.json", []),
    codes: codes.codes,
    backups: {
      events: backupCount(ROOT, "data/events.json"),
      codes: backupCount(ROOT, "data/codes.json"),
      hidden: backupCount(ROOT, "data/hidden-events.json"),
      forecast: backupCount(ROOT, "data/roadmap-forecast.json"),
    },
  };
}

export async function state() {
  const count = (d: string, ext: string) => { try { return fs.readdirSync(path.join(ROOT, d)).filter((n) => n.endsWith(ext)).length; } catch { return 0; } };
  const gen = bundle();
  return {
    counts: {
      players: gen.players.length,
      manualPlayers: count("data/players", ".json"),
      events: gen.events.length,
      manualEvents: gen.manualEvents.length,
      hiddenEvents: gen.hidden.length,
      codes: gen.codes.length,
      patches: count("data/tierlists", ".json"),
      community: count("data/community-tierlists", ".json"),
      guides: Math.floor(count("content/guides", ".md") / 2),
    },
    git: await gitState(ROOT),
  };
}

export const publishChanges = (message: unknown) => publish(ROOT, message);
