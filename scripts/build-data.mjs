#!/usr/bin/env node
// Fusionne les données sources en fichiers consommés par le site :
//   src/data/players.generated.json  et  src/data/roadmap.generated.json
// Ordre de priorité (le dernier gagne, champ par champ) :
//   1. data/seed/*            (copie versionnée du roster + exemples, repli hors-ligne)
//   2. <datamine>/extracted/roster_eu_*.json, *.sample.json, players/*.json (si présents)
//   3. data/players/*.json    (saisies manuelles versionnées dans le dépôt)
// Le dossier datamine est lu en LECTURE SEULE (jamais modifié). Variable : KUROKO_DATAMINE_DIR.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dm = process.env.KUROKO_DATAMINE_DIR || path.join(os.homedir(), "Desktop", "kuroko-datamine");
const dmExtracted = path.join(dm, "extracted");

const readJson = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    console.warn(`[build-data] illisible ignoré : ${f} (${e.message})`);
    return null;
  }
};
const listJson = (dir, filter = () => true) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith(".json") && filter(n)).sort().map((n) => path.join(dir, n)) : [];

export const slugify = (s) =>
  String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const POS = new Set(["PG", "SG", "SF", "PF", "C"]);
const players = new Map(); // slug -> player

const str = (v) => (typeof v === "string" && v.trim() ? v : undefined);
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

function normSkills(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && str(s.name))
    .map((s) => clean({
      slot: typeof s.slot === "number" ? s.slot : undefined,
      name: s.name,
      description: str(s.description),
      talentText: str(s.talent_text),
      isUltimate: typeof s.is_ultimate === "boolean" ? s.is_ultimate : undefined,
      type: str(s.type),
    }));
}

function normBonds(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((b) => b && str(b.name))
    .map((b) => clean({
      name: b.name,
      progress: str(b.progress),
      activated: typeof b.activated === "boolean" ? b.activated : undefined,
      members: Array.isArray(b.members) ? b.members.filter((m) => typeof m === "string") : [],
      description: str(b.description),
    }));
}

// Éveil : accepte l'ancien format (nodes: ["I",..] + nodes_unlocked + nodes_read) et le nouveau (nodes: objets).
function normAwakening(a) {
  if (!a || typeof a !== "object" || !Array.isArray(a.nodes)) return undefined;
  const unlocked = new Set(Array.isArray(a.nodes_unlocked) ? a.nodes_unlocked : []);
  const nodes = a.nodes.map((n) =>
    typeof n === "string"
      ? { index: n, unlocked: unlocked.has(n) }
      : clean({ index: str(n.index), name: str(n.name), effect: str(n.effect), description: str(n.description), unlocked: typeof n.unlocked === "boolean" ? n.unlocked : undefined }),
  );
  return clean({ level: typeof a.level === "number" ? a.level : undefined, stars: typeof a.stars === "number" ? a.stars : undefined, stars_max: typeof a.stars_max === "number" ? a.stars_max : undefined, nodes });
}

function upsert(raw, kind) {
  if (!raw || !raw.name) return;
  const slug = raw.slug || slugify(raw.name);
  const p = players.get(slug) || { slug, name: raw.name, position: null, tags: [], skills: [], bonds: [], testAccount: {} };
  if (raw.position !== undefined) p.position = POS.has(raw.position) ? raw.position : p.position; // "?" => null
  for (const k of ["school", "cv", "title", "image", "special", "talent", "stats_bars", "stats_bars_max", "skill_slots"]) {
    if (raw[k] !== undefined && raw[k] !== null) p[k === "stats_bars" ? "statsBars" : k === "stats_bars_max" ? "statsBarsMax" : k === "skill_slots" ? "skillSlots" : k] = raw[k];
  }
  // Garde anti-écrasement : une fiche partielle (moins d'éléments) ne remplace jamais une fiche plus complète.
  const skills = normSkills(raw.skills);
  if (skills.length && skills.length >= p.skills.length) p.skills = skills;
  const bonds = normBonds(raw.bonds);
  if (bonds.length && bonds.length >= p.bonds.length) p.bonds = bonds;
  if (Array.isArray(raw.tags) && raw.tags.length) p.tags = raw.tags;
  if (Array.isArray(raw._unreadable) && raw._unreadable.length) p.unreadable = raw._unreadable.filter((x) => typeof x === "string");
  // Relevé du compte de test (rang/niveau/talent propres au compte, pas des stats intrinsèques).
  const aw = normAwakening(raw.awakening);
  if (aw && aw.nodes.length >= (p.awakening?.nodes.length ?? 0)) p.awakening = aw;
  const ta = p.testAccount;
  if (raw.owned !== undefined) ta.owned = raw.owned;
  if (raw.rank !== undefined) ta.rank = raw.rank;
  if (raw.level !== undefined) ta.level = raw.level;
  if (raw.score !== undefined) ta.score = raw.score;
  if (raw.talent_pct !== undefined) ta.talentPct = raw.talent_pct;
  if (raw.talent_progress_pct !== undefined) ta.talentPct = raw.talent_progress_pct;
  p.sources = [...new Set([...(p.sources || []), kind])];
  players.set(slug, p);
}

function ingest(file, kind) {
  const j = readJson(file);
  if (!j) return;
  if (Array.isArray(j.players)) j.players.forEach((r) => upsert(r, kind));
  else upsert(j, kind);
}

// 1. seed
listJson(path.join(root, "data/seed")).forEach((f) => ingest(f, "seed"));
// 2. datamine
// Les fiches vides (coquilles) rangées dans extracted/_vides ne sont jamais lues.
listJson(dmExtracted, (n) => n.startsWith("roster_eu") || n.endsWith(".sample.json")).forEach((f) => ingest(f, "datamine"));
listJson(path.join(dmExtracted, "players")).forEach((f) => ingest(f, "datamine"));
// 3. manuel
listJson(path.join(root, "data/players")).forEach((f) => ingest(f, "manual"));

// Résolution des membres de bonds en slugs quand le perso existe.
const byName = new Map([...players.values()].map((p) => [p.name, p.slug]));
for (const p of players.values()) {
  p.bonds = p.bonds.map((b) => ({ ...b, memberSlugs: (b.members || []).map((m) => byName.get(m) || slugify(m)) }));
}

const out = [...players.values()].sort((a, b) => a.name.localeCompare(b.name));
const dataDir = path.join(root, "src/data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "players.generated.json"), JSON.stringify(out, null, 2) + "\n");

// --- Roadmap ---
const normEntry = (e) => ({
  name: String(e.name ?? ""),
  type: ["gacha", "collab", "anniversaire", "event"].includes(e.type) ? e.type : "event",
  start: e.start ?? null,
  end: e.end ?? null,
  players: Array.isArray(e.players) ? e.players : [],
  region: ["EU", "GLOBAL", "SEA"].includes(e.region) ? e.region : "JP",
  status: e.status === "confirmed" ? "confirmed" : "estimated",
  source: e.source ?? "",
});
const roadmap = new Map();
const jpFile = path.join(dmExtracted, "roadmap_jp.json");
const jp = fs.existsSync(jpFile) ? readJson(jpFile) : null;
const jpList = Array.isArray(jp) ? jp : Array.isArray(jp?.events) ? jp.events : [];
for (const e of jpList) roadmap.set(`${e.region}|${e.name}|${e.start}`, normEntry(e));
const manual = readJson(path.join(root, "data/roadmap.json")) || [];
for (const e of manual) roadmap.set(`${e.region}|${e.name}|${e.start}`, normEntry(e)); // manuel prioritaire
const rm = [...roadmap.values()].sort((a, b) => String(a.start).localeCompare(String(b.start)));
fs.writeFileSync(path.join(dataDir, "roadmap.generated.json"), JSON.stringify(rm, null, 2) + "\n");

console.log(`[build-data] ${out.length} persos, ${rm.length} entrées roadmap (datamine ${fs.existsSync(dm) ? "trouvé" : "absent -> seed"})`);
