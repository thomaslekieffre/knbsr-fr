/** Aides git de l'admin : analyse pure + appels `git` via execFile (arguments fixes, jamais de shell). */
import { execFile } from "node:child_process";
import { isPublishablePath } from "./paths.ts";

export type ChangedFile = { path: string; code: string; publishable: boolean };

/** Analyse `git status --porcelain=v1 -z`. Les renommages (R/C) portent un second chemin (ancien nom) ignoré. */
export function parsePorcelainZ(out: string): ChangedFile[] {
  const parts = out.split("\0").filter((p) => p.length > 0);
  const res: ChangedFile[] = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    const code = entry.slice(0, 2);
    const p = entry.slice(3);
    if (code[0] === "R" || code[0] === "C") i++;
    res.push({ path: p, code: code.trim() || "?", publishable: isPublishablePath(p) });
  }
  return res;
}

export const COMMIT_MAX = 200;
export type MessageCheck = { ok: true; message: string } | { ok: false; reason: string };
export function checkCommitMessage(raw: unknown): MessageCheck {
  if (typeof raw !== "string") return { ok: false, reason: "Message de commit obligatoire." };
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(raw)) return { ok: false, reason: "Caractères de contrôle interdits dans le message." };
  const message = raw.trim();
  if (!message) return { ok: false, reason: "Message de commit obligatoire." };
  if (Array.from(message).length > COMMIT_MAX) return { ok: false, reason: `Message trop long (${COMMIT_MAX} caractères maximum).` };
  return { ok: true, message };
}

/** Arguments de `git add` (chemins explicites de la liste blanche uniquement). */
export const addArgs = (files: string[]): string[] => ["add", "-A", "--", ...files];
/** `--only` : ne valide que ces fichiers, même si l'utilisateur a d'autres fichiers déjà indexés. */
export const commitArgs = (message: string, files: string[]): string[] => ["commit", "--only", "-m", message, "--", ...files];

export function pushCommand(remote: string | null, branch: string | null, hasUpstream: boolean): string | null {
  if (!remote || !branch) return null;
  return hasUpstream ? "git push" : `git push -u ${remote} ${branch}`;
}

export type GitRun = { code: number; stdout: string; stderr: string };
export function runGit(cwd: string, args: string[]): Promise<GitRun> {
  return new Promise((resolve) => {
    execFile("git", args, { cwd, timeout: 30_000, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }, (err, stdout, stderr) => {
      const code = err ? (typeof (err as { code?: unknown }).code === "number" ? ((err as { code: number }).code) : 1) : 0;
      resolve({ code, stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

export type GitState = {
  available: boolean;
  branch: string | null;
  remote: string | null;
  hasUpstream: boolean;
  ahead: number | null;
  files: ChangedFile[];
  pushCommand: string | null;
};

export async function gitState(cwd: string): Promise<GitState> {
  const inside = await runGit(cwd, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.code !== 0) return { available: false, branch: null, remote: null, hasUpstream: false, ahead: null, files: [], pushCommand: null };
  const [br, rem, st, ahead] = await Promise.all([
    runGit(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]),
    runGit(cwd, ["remote"]),
    runGit(cwd, ["status", "--porcelain=v1", "-z", "-uall"]),
    runGit(cwd, ["rev-list", "--count", "@{u}..HEAD"]),
  ]);
  const branch = br.code === 0 ? br.stdout.trim() || null : null;
  const remote = rem.stdout.split("\n").map((s) => s.trim()).filter(Boolean)[0] ?? null;
  const hasUpstream = ahead.code === 0;
  return {
    available: true, branch, remote, hasUpstream,
    ahead: hasUpstream ? Number(ahead.stdout.trim()) : null,
    files: st.code === 0 ? parsePorcelainZ(st.stdout) : [],
    pushCommand: pushCommand(remote, branch, hasUpstream),
  };
}

/** `git add` + `git commit` des fichiers publiables. Aucun push. */
export async function publish(cwd: string, rawMessage: unknown): Promise<{ ok: true; commit: string; files: string[] } | { ok: false; error: string }> {
  const m = checkCommitMessage(rawMessage);
  if (!m.ok) return { ok: false, error: m.reason };
  const state = await gitState(cwd);
  if (!state.available) return { ok: false, error: "Ce dossier n'est pas un dépôt git." };
  const files = state.files.filter((f) => f.publishable).map((f) => f.path);
  if (files.length === 0) return { ok: false, error: "Aucune modification à publier." };
  const add = await runGit(cwd, addArgs(files));
  if (add.code !== 0) return { ok: false, error: `git add a échoué : ${add.stderr.trim() || add.stdout.trim()}` };
  const commit = await runGit(cwd, commitArgs(m.message, files));
  if (commit.code !== 0) return { ok: false, error: `git commit a échoué : ${(commit.stderr || commit.stdout).trim()}` };
  const head = await runGit(cwd, ["rev-parse", "--short", "HEAD"]);
  return { ok: true, commit: head.stdout.trim(), files };
}
