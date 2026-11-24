/**
 * Écriture sûre pour l'admin : liste blanche, écriture atomique (fichier temporaire + rename),
 * sauvegarde de la version précédente hors dépôt (.admin-backup/) et annulation par fichier.
 * `root` est injectable pour les tests.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { checkAdminPath } from "./paths.ts";

export const BACKUP_DIR = ".admin-backup";
const KEEP = 30;

export class AdminFsError extends Error {}

function abs(root: string, rel: string): string {
  const c = checkAdminPath(rel);
  if (!c.ok) throw new AdminFsError(c.reason);
  const full = path.resolve(root, c.rel);
  if (!full.startsWith(path.resolve(root) + path.sep)) throw new AdminFsError("Chemin hors du dépôt.");
  // Refuse d'écrire à travers un lien symbolique (fichier ou dossier parent).
  for (let p = full; p !== path.resolve(root); p = path.dirname(p)) {
    try {
      if (fs.lstatSync(p).isSymbolicLink()) throw new AdminFsError("Lien symbolique refusé.");
    } catch (e) {
      if (e instanceof AdminFsError) throw e;
    }
  }
  return full;
}

/** Écrit `content` dans `target` de façon atomique (temporaire dans le même dossier, puis rename). */
export function atomicWriteFile(target: string, content: string): void {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = `${target}.tmp-${process.pid}-${crypto.randomBytes(4).toString("hex")}`;
  try {
    fs.writeFileSync(tmp, content, { encoding: "utf8", flag: "wx" });
    fs.renameSync(tmp, target);
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }); } catch { /* rien à nettoyer */ }
    throw e;
  }
}

const backupDirOf = (root: string, rel: string) => path.join(root, BACKUP_DIR, rel);
let seq = 0;

function pushBackup(root: string, rel: string, full: string): void {
  const dir = backupDirOf(root, rel);
  fs.mkdirSync(dir, { recursive: true });
  const stamp = `${String(Date.now()).padStart(15, "0")}-${String(seq++ % 1000).padStart(3, "0")}`;
  if (fs.existsSync(full)) fs.copyFileSync(full, path.join(dir, `${stamp}.bak`));
  else fs.writeFileSync(path.join(dir, `${stamp}.absent`), "");
  const all = fs.readdirSync(dir).sort();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP))) fs.rmSync(path.join(dir, old), { force: true });
}

export function backupCount(root: string, rel: string): number {
  try { return fs.readdirSync(backupDirOf(root, rel)).length; } catch { return 0; }
}

export function readManaged(root: string, rel: string): string | null {
  const full = abs(root, rel);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
}

/** Écrit (ou supprime si `content` est null) un fichier de la liste blanche, après sauvegarde de l'existant. */
export function writeManaged(root: string, rel: string, content: string | null): void {
  const full = abs(root, rel);
  pushBackup(root, rel, full);
  if (content === null) fs.rmSync(full, { force: true });
  else atomicWriteFile(full, content);
}

/** Annule la dernière modification d'un fichier. Renvoie "restored" | "removed" ou null s'il n'y a rien à annuler. */
export function undoManaged(root: string, rel: string): "restored" | "removed" | null {
  const full = abs(root, rel);
  const dir = backupDirOf(root, rel);
  let all: string[];
  try { all = fs.readdirSync(dir).sort(); } catch { return null; }
  const last = all[all.length - 1];
  if (!last) return null;
  const file = path.join(dir, last);
  let result: "restored" | "removed";
  if (last.endsWith(".absent")) {
    fs.rmSync(full, { force: true });
    result = "removed";
  } else {
    atomicWriteFile(full, fs.readFileSync(file, "utf8"));
    result = "restored";
  }
  fs.rmSync(file, { force: true });
  return result;
}
