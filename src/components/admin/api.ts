/** Client de l'API admin locale (même origine : le navigateur envoie Origin/Referer, vérifiés côté serveur). */
export type ApplyOp = { path: string; content: string | null };
export type BuildInfo = { ok: boolean; output: string };
export type ApplyResponse = { ok: true; written: string[]; build: BuildInfo } | { ok: false; stage: string; errors: string[] };

async function parse<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new Error(`Réponse illisible (HTTP ${res.status}). Le serveur de développement tourne-t-il toujours ?`);
  }
}

export async function adminGet<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`/api/admin/${action}${q ? `?${q}` : ""}`, { cache: "no-store" });
  if (res.status === 404) throw new Error("Admin indisponible (serveur non lancé en mode développement).");
  return parse<T>(res);
}

export async function adminPost<T>(action: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/admin/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  if (res.status === 404) throw new Error("Admin indisponible (serveur non lancé en mode développement).");
  return parse<T>(res);
}

export const applyOps = (ops: ApplyOp[]) => adminPost<ApplyResponse>("apply", { ops });
export const jsonText = (v: unknown) => JSON.stringify(v, null, 2);

export type FileInfo = { ok: true; path: string; exists: boolean; content: string | null; backups: number } | { ok: false; error: string };
export const readFile = (path: string) => adminGet<FileInfo>("read", { path });
export type DirList = { ok: true; files: { path: string; name: string; backups: number }[] } | { ok: false; error: string };
export const listDir = (dir: string) => adminGet<DirList>("list", { dir });
export const undoFile = (path: string) => adminPost<{ ok: true; result: string; build: BuildInfo } | { ok: false; error: string }>("undo", { path });

export type PlayerRow = {
  slug: string; name: string; position: string | null; school?: string; tags: string[]; special?: boolean; hasPortrait?: boolean;
  skills: { slot?: number; name: string; description?: string; talentText?: string; isUltimate?: boolean; type?: string }[];
  bonds: { name: string; progress?: string; activated?: boolean; members: string[]; description?: string }[];
  title?: string; cv?: string; sources?: string[];
};
export type EventRow = {
  id: string; name: string; type: string; start: string | null; end: string | null; players: string[]; status: "confirmed" | "theory";
  sources: string[]; note?: string; indicative?: boolean; region?: string;
};
export type CodeRow = { code: string; reward: string | null; region: string; expires: string | null; permanent?: boolean; verified: boolean; added: string; source: string };
export type Bundle = {
  players: PlayerRow[]; events: EventRow[]; manualEvents: (EventRow & { region?: string })[]; hidden: string[]; codes: CodeRow[];
  backups: { events: number; codes: number; hidden: number; forecast: number };
};
export const getBundle = () => adminGet<Bundle>("bundle");
