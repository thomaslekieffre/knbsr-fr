/** Lecture / écriture du format de guide (front matter « clé: valeur » + markdown), identique à scripts/guides-schema.mjs. Pur : testable. */
export type GuideMeta = { title: string; summary: string; category: string; status: string; source: string; updated: string; players: string[] };

export function parseGuideText(text: string): { meta: Record<string, string>; body: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return null;
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m[2].trim() };
}

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

export function serializeGuide(meta: GuideMeta, body: string): string {
  const lines = [
    `title: ${oneLine(meta.title)}`, `summary: ${oneLine(meta.summary)}`, `category: ${meta.category}`, `status: ${meta.status}`,
    `source: ${oneLine(meta.source)}`, `updated: ${meta.updated}`,
  ];
  if (meta.players.length) lines.push(`players: ${meta.players.join(", ")}`);
  return `---\n${lines.join("\n")}\n---\n${body.trim()}\n`;
}
