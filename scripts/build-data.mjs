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

function upsert(raw, kind) {
  if (!raw || !raw.name) return;
  const slug = raw.slug || slugify(raw.name);
  const p = players.get(slug) || { slug, name: raw.name, position: null, tags: [], skills: [], bonds: [], testAccount: {} };
  if (raw.position !== undefined) p.position = POS.has(raw.position) ? raw.position : p.position; // "?" => null
  for (const k of ["school", "cv", "title", "image", "special", "talent", "awakening", "stats_bars", "stats_bars_max", "skill_slots"]) {
    if (raw[k] !== undefined && raw[k] !== null) p[k === "stats_bars" ? "statsBars" : k === "stats_bars_max" ? "statsBarsMax" : k === "skill_slots" ? "skillSlots" : k] = raw[k];
  }
  if (Array.isArray(raw.tags) && raw.tags.length) p.tags = raw.tags;
  if (Array.isArray(raw.skills) && raw.skills.length) p.skills = raw.skills;
  if (Array.isArray(raw.bonds) && raw.bonds.length) p.bonds = raw.bonds;
  // Relevé du compte de test (rang/niveau/talent propres au compte, pas des stats intrinsèques).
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
  region: e.region === "EU" ? "EU" : "JP",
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
