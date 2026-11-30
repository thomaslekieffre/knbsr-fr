#!/usr/bin/env node
// Fusionne les données sources en fichiers consommés par le site :
//   src/data/players.generated.json  et  src/data/roadmap.generated.json
// Ordre de priorité (le dernier gagne, champ par champ) :
//   1. data/seed/*            (copie versionnée du roster + exemples, repli hors-ligne)
//   2. <datamine>/extracted/roster_eu_*.json, *.sample.json, players/*.json (si présents)
//   3. data/players/*.json    (saisies manuelles versionnées dans le dépôt)
// Le dossier datamine est lu en LECTURE SEULE (jamais modifié). Variable : KUROKO_CAPTURES_DIR.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateTierPatch } from "./tierlist-schema.mjs";
import { validateCommunityList } from "./community-schema.mjs";
import { loadGuides } from "./guides-schema.mjs";
import { validateForecast, computeForecast, forecastEvents, bannerLabel } from "./forecast-schema.mjs";
import { cleanTalentText } from "./talent-clean.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dm = process.env.KUROKO_CAPTURES_DIR || path.join(root, "datamine");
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
      talentText: cleanTalentText(str(s.talent_text)),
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
  for (const k of ["school", "cv", "title", "image", "special", "talent", "stats_bars", "stats_bars_max", "skill_slots", "skins"]) {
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
  if (typeof raw.level_max === "boolean") ta.levelMax = raw.level_max;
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

// Sans le dossier des captures (ex. build Vercel) : les fiches et les événements générés et commités font foi.
// On ne les reconstruit pas depuis le seed (qui ne contient que quelques fiches) : ils sont relus tels quels.
const committedPlayers = path.join(root, "src/data/players.generated.json");
// On teste la présence de fiches, pas seulement du dossier : sur Vercel, .vercelignore retire les
// fichiers de datamine/ mais peut laisser les dossiers vides.
const dmPlayersDir = path.join(dmExtracted, "players");
const hasCaptures = fs.existsSync(dmPlayersDir) && fs.readdirSync(dmPlayersDir).some((n) => n.endsWith(".json"));
const FROZEN = !hasCaptures && fs.existsSync(committedPlayers);
if (FROZEN) {
  players.clear();
  for (const p of JSON.parse(fs.readFileSync(committedPlayers, "utf8"))) players.set(p.slug, p);
  console.log("[build-data] captures absentes : fiches et événements commités conservés (src/data/*.generated.json)");
}

// Résolution des membres de bonds en slugs quand le joueur existe.
const byName = new Map([...players.values()].map((p) => [p.name, p.slug]));
for (const p of players.values()) {
  p.bonds = p.bonds.map((b) => ({ ...b, memberSlugs: (b.members || []).map((m) => byName.get(m) || slugify(m)) }));
}

// Visuels présents dans public/ (portraits/<slug>.png, heroes/<slug>.png) : indicateurs pour l'affichage.
for (const p of players.values()) {
  p.hasPortrait = fs.existsSync(path.join(root, "public/portraits", `${p.slug}.png`));
  p.hasHero = fs.existsSync(path.join(root, "public/heroes", `${p.slug}.png`));
  p.hasSkillIcons = fs.existsSync(path.join(root, "public/skills", p.slug, "1.jpg"));
  p.hasSkillVideos = fs.existsSync(path.join(root, "public/videos", p.slug, "1.mp4"));
  p.hasAwakeningIcons = fs.existsSync(path.join(root, "public/awakening", p.slug, "1.jpg"));
}
for (const p of players.values()) delete p.testAccount; // valeurs propres à un compte (rang, niveau, score, talent %, possédé) : jamais publiées
const out = [...players.values()].sort((a, b) => a.name.localeCompare(b.name));
const dataDir = path.join(root, "src/data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "players.generated.json"), JSON.stringify(out, null, 2) + "\n");

// --- Événements ---
// Source : extracted/events.json s'il existe, (liste ou champ events). Puis data/events.json (manuel, prioritaire).
// Tolérant sur les noms de champs (name|title, start|date|start_date, source|url|sources[], status|confirmed) ; aucune date n'est jamais estimée ici.
// Régions affichées : liste d'INCLUSION. Le site ne parle que de la version EU : seuls les événements dont la région
// figure ici sont affichés. Tout le reste (JP, SEA, US, NA, GLOBAL, région absente ou inconnue) est ignoré à la fusion,
// sans jamais modifier ni supprimer les fichiers source. Pour étendre plus tard : ajouter une région à cette liste.
const INCLUDED_REGIONS = ["EU"];
// Entrées masquées à l'affichage (sans toucher aux sources) : liste d'identifiants dans data/hidden-events.json
// (ex. l'ancien « Ordre de sortie supposé » d'un site de fans, remplacé par la prévision communautaire data/roadmap-forecast.json).
// Fichier modifiable depuis l'admin local (/admin/evenements) ; absent = rien de masqué.
const hiddenFile = path.join(root, "data/hidden-events.json");
const hiddenJson = fs.existsSync(hiddenFile) ? readJson(hiddenFile) : null;
const HIDDEN_EVENT_IDS = new Set(Array.isArray(hiddenJson) ? hiddenJson.filter((x) => typeof x === "string") : []);
const iso = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const normEvent = (e) => {
  const srcs = [e.source, e.url, ...(Array.isArray(e.sources) ? e.sources : [])].filter((x) => typeof x === "string" && x.trim());
  const reg = String(e.region ?? "").toUpperCase();
  const confirmed = e.status === "confirmed" || e.confirmed === true;
  return {
    id: typeof e.id === "string" && slugify(e.id) ? slugify(e.id).slice(0, 90) : undefined,
    name: String(e.name ?? e.title ?? "").trim(),
    type: String(e.type ?? "event").toLowerCase().trim() || "event",
    start: iso(e.start ?? e.date ?? e.start_date),
    end: iso(e.end ?? e.end_date),
    players: Array.isArray(e.players) ? e.players.filter((x) => typeof x === "string") : [],
    region: reg || null,
    status: confirmed ? "confirmed" : "theory",
    sources: [...new Set(srcs)],
    note: str(e.note),
    // Prévision communautaire : date indicative calculée (jamais une date officielle) ; slugs de joueurs fournis par la prévision.
    indicative: e.indicative === true ? true : undefined,
    playerSlugs: Array.isArray(e.playerSlugs) ? e.playerSlugs : undefined,
  };
};
const events = new Map();
const eventsFile = path.join(dmExtracted, "events.json");
const evSrc = eventsFile;
const evJson = fs.existsSync(evSrc) ? readJson(evSrc) : null;
const evList = Array.isArray(evJson) ? evJson : Array.isArray(evJson?.events) ? evJson.events : [];
const evKey = (e) => (e.id ? `id:${e.id}` : `${e.region}|${e.name}|${e.start}`); // l'id stable l'emporte : une entrée corrigée remplace l'ancienne
let skippedEvents = 0;
const addEvent = (e) => {
  const n = normEvent(e);
  if (!n.name) return;
  if (n.id && HIDDEN_EVENT_IDS.has(n.id)) return;
  if (!n.region || !INCLUDED_REGIONS.includes(n.region)) { skippedEvents++; return; }
  events.set(evKey(n), clean(n));
};
for (const e of evList) addEvent(e);
// Événements complémentaires (toutes régions possibles, filtrées par INCLUDED_REGIONS) : fichier complémentaire, prioritaire sur events.json à id égal.
const evGlobalFile = path.join(dmExtracted, "events_global.json");
const evGlobalJson = fs.existsSync(evGlobalFile) ? readJson(evGlobalFile) : null;
const evGlobalList = Array.isArray(evGlobalJson) ? evGlobalJson : Array.isArray(evGlobalJson?.events) ? evGlobalJson.events : [];
for (const e of evGlobalList) addEvent(e);
const manual = readJson(path.join(root, "data/events.json")) || [];
for (const e of manual) addEvent(e);
// Prévision communautaire des bannières (data/roadmap-forecast.json) : un événement « théorie » par bannière n°1..12, date de début indicative, sans fin.
const forecastFile = path.join(root, "data/roadmap-forecast.json");
const forecast = fs.existsSync(forecastFile) ? readJson(forecastFile) : null;
if (forecast) {
  const errs = validateForecast(forecast);
  if (errs.length) { console.error("[build-data] prévision invalide (data/roadmap-forecast.json) :"); errs.forEach((m) => console.error(`  - ${m}`)); process.exit(1); }
  // Une entrée manuelle (data/events.json) de même id remplace l'événement de prévision : c'est ainsi qu'une bannière sortie passe de « théorie » à « confirmé ».
  const manualIds = new Set(manual.map((m) => m.id).filter(Boolean));
  for (const e of forecastEvents(forecast)) if (!manualIds.has(e.id)) addEvent(e);
}
const evOut = [...events.values()].sort((a, b) => String(a.start ?? "9999").localeCompare(String(b.start ?? "9999")) || a.name.localeCompare(b.name));
const usedIds = new Set();
for (const e of evOut) {
  let id = e.id || slugify(`${e.region}-${e.start ?? "tbd"}-${e.name}`).slice(0, 80) || "event";
  let n = 2;
  const base = id;
  while (usedIds.has(id)) id = `${base}-${n++}`;
  usedIds.add(id);
  e.id = id;
  e.sources = e.sources ?? [];
  e.players = e.players ?? [];
  e.playerSlugs = e.playerSlugs ?? e.players.map((n) => byName.get(n) ?? null);
}
// La région n'est plus exposée : tout événement affiché est EU (voir INCLUDED_REGIONS).
for (const e of evOut) delete e.region;
// Affichage : événements confirmés datés (début et fin) + prévisions de bannières ; ni autres théories, ni entrées permanentes.
const evShown = evOut.filter((e) => e.indicative || (e.status === "confirmed" && e.start && e.end));
if (!FROZEN) fs.writeFileSync(path.join(dataDir, "events.generated.json"), JSON.stringify(evShown, null, 2) + "\n");
// Prévision pour l'interface : items avec date de début indicative et id d'événement (n°0 = événement d'ancre confirmé).
if (forecast && !FROZEN) {
  const fEvents = forecastEvents(forecast);
  const anchorEvent = evOut.find((e) => e.id === forecast.anchor.eventId);
  if (!anchorEvent) { console.error(`[build-data] événement d'ancre introuvable : ${forecast.anchor.eventId}`); process.exit(1); }
  if (anchorEvent.end !== forecast.anchor.end || anchorEvent.start !== forecast.anchor.start) { console.error(`[build-data] l'ancre de la prévision (${forecast.anchor.start} → ${forecast.anchor.end}) ne correspond pas à l'événement ${anchorEvent.id} (${anchorEvent.start} → ${anchorEvent.end})`); process.exit(1); }
  const items = computeForecast(forecast).map((it) => ({
    ...it,
    label: bannerLabel(it),
    eventId: it.order === 0 ? forecast.anchor.eventId : fEvents[it.order - 1].id,
    end: it.order === 0 ? anchorEvent.end ?? null : null,
  }));
  fs.writeFileSync(path.join(dataDir, "roadmap-forecast.generated.json"), JSON.stringify({ source: forecast.source, anchor: forecast.anchor, waves: forecast.waves, items }, null, 2) + "\n");
}
const rm = evOut;
// --- Tier lists versionnées (data/tierlists/*.json) -> src/data/tierlists.generated.json (triées par date) ---
const slugPos = new Map([...players.values()].map((p) => [p.slug, p.position ?? "?"]));
const patches = [];
let tierBad = 0;
for (const f of listJson(path.join(root, "data/tierlists"))) {
  const j = readJson(f);
  const errs = validateTierPatch(j, slugPos, path.basename(f));
  if (errs.length) { tierBad++; console.error(`[build-data] tier list invalide ${f}`); errs.forEach((m) => console.error(`  - ${m}`)); continue; }
  patches.push(j);
}
if (tierBad) process.exit(1);
patches.sort((a, b) => a.patch.date.localeCompare(b.patch.date) || a.patch.id.localeCompare(b.patch.id));
fs.writeFileSync(path.join(dataDir, "tierlists.generated.json"), JSON.stringify(patches, null, 2) + "\n");

// --- Tier lists communautaires (data/community-tierlists/*.json) -> src/data/community-tierlists.generated.json (récentes d'abord) ---
const community = [];
let communityBad = 0;
const communityIds = new Set();
for (const f of listJson(path.join(root, "data/community-tierlists"))) {
  const j = readJson(f);
  const errs = validateCommunityList(j, slugPos, path.basename(f));
  if (j?.id && j.id !== path.basename(f, ".json")) errs.push(`id (« ${j.id} ») doit être égal au nom du fichier`);
  if (j?.id && communityIds.has(j.id)) errs.push("id en double");
  if (j?.id) communityIds.add(j.id);
  if (errs.length) { communityBad++; console.error(`[build-data] tier list communautaire invalide ${f}`); errs.forEach((m) => console.error(`  - ${m}`)); continue; }
  community.push(j);
}
if (communityBad) process.exit(1);
community.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
fs.writeFileSync(path.join(dataDir, "community-tierlists.generated.json"), JSON.stringify(community, null, 2) + "\n");

// --- Guides (content/guides/*.md) -> src/data/guides.generated.json ---
const gl = loadGuides(path.join(root, "content/guides"), new Set(slugPos.keys()));
if (gl.errors.length) { console.error("[build-data] guides invalides :"); gl.errors.forEach((m) => console.error(`  - ${m}`)); process.exit(1); }
fs.writeFileSync(path.join(dataDir, "guides.generated.json"), JSON.stringify(gl.guides, null, 2) + "\n");

console.log(`[build-data] ${patches.length} patch(s) de tier list, ${community.length} tier list(s) communautaire(s), ${gl.guides.length} guide(s) ;`);
console.log(`[build-data] ${out.length} joueurs, ${rm.length} événements affichés, ${skippedEvents} ignorés (hors INCLUDED_REGIONS) (${fs.existsSync(evSrc) ? path.basename(evSrc) : "aucune source"}) ; datamine ${FROZEN ? "absent -> données commitées conservées" : fs.existsSync(dm) ? "trouvé" : "absent -> seed"}`);
