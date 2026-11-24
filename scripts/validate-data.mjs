#!/usr/bin/env node
// Valide le schéma des fiches joueur (clés + types) et échoue avec un message clair.
// Fichiers vérifiés : <datamine>/extracted/players/*.json, data/players/*.json, data/seed/*.sample.json.
// Tout fichier situé dans un dossier `_vides` est ignoré (coquilles vides).
// Les clés commençant par `_` sont des commentaires libres.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { validateTierPatch } from "./tierlist-schema.mjs";
import { validateCommunityList } from "./community-schema.mjs";
import { loadGuides } from "./guides-schema.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dm = process.env.KUROKO_DATAMINE_DIR || path.join(os.homedir(), "Desktop", "kuroko-datamine");

const POS = ["PG", "SG", "SF", "PF", "C", "?"];
const isStr = (v) => typeof v === "string";
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isBool = (v) => typeof v === "boolean";
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const isStrArr = (v) => Array.isArray(v) && v.every(isStr);

// type attendu par clé ; null est toujours accepté (= inconnu).
const FICHE = {
  name: isStr, slug: isStr, school: isStr, position: (v) => POS.includes(v), cv: isStr, title: isStr, image: isStr,
  tags: isStrArr, tabs: isStrArr, special: isBool, owned: isBool, rank: isStr, level: isNum, level_max: isBool, score: isNum,
  talent_pct: isNum, talent_progress_pct: isNum, skill_slots: isNum, stats_bars_max: isNum,
  stats_bars: (v) => isObj(v) && Object.values(v).every(isNum),
  talent: (v) => isObj(v) && ["name", "description"].every((k) => v[k] == null || isStr(v[k])),
  skills: (v, e, at) => arrayOf(v, e, at, skill),
  bonds: (v, e, at) => arrayOf(v, e, at, bond),
  awakening: (v, e, at) => awakening(v, e, at),
};

function arrayOf(v, errs, at, fn) {
  if (!Array.isArray(v)) return false;
  v.forEach((x, i) => (isObj(x) ? fn(x, errs, `${at}[${i}]`) : errs.push(`${at}[${i}] : objet attendu`)));
  return true;
}
function fields(o, spec, errs, at) {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith("_")) continue;
    if (!(k in spec)) errs.push(`${at}.${k} : clé inconnue`);
    else if (v != null && !spec[k](v)) errs.push(`${at}.${k} : type invalide (${JSON.stringify(v).slice(0, 40)})`);
  }
}
function skill(s, errs, at) {
  if (!isStr(s.name) || !s.name.trim()) errs.push(`${at}.name : chaîne non vide obligatoire`);
  fields(s, { slot: isNum, name: isStr, description: isStr, talent_text: isStr, is_ultimate: isBool, type: isStr }, errs, at);
}
function bond(b, errs, at) {
  if (!isStr(b.name) || !b.name.trim()) errs.push(`${at}.name : chaîne non vide obligatoire`);
  if (b.members != null && !isStrArr(b.members)) errs.push(`${at}.members : tableau de chaînes ou null (membres illisibles)`);
  fields(b, { name: isStr, progress: isStr, activated: isBool, members: isStrArr, description: isStr }, errs, at);
}
function awakening(a, errs, at) {
  if (!isObj(a)) return false;
  if (!Array.isArray(a.nodes)) errs.push(`${at}.nodes : tableau obligatoire`);
  fields(a, {
    level: isNum, stars: isNum, stars_max: isNum, nodes_unlocked: isStrArr,
    nodes: (v) => Array.isArray(v) && v.every((n) => isStr(n) || isObj(n)),
    nodes_read: (v) => Array.isArray(v) && v.every(isObj),
  }, errs, at);
  a.nodes?.forEach?.((n, i) => {
    if (isObj(n)) fields(n, { index: isStr, name: isStr, effect: isStr, description: isStr, unlocked: isBool }, errs, `${at}.nodes[${i}]`);
  });
  return true;
}

function validateFiche(j, errs, at = "$") {
  if (!isObj(j)) return errs.push(`${at} : objet attendu`);
  if (!isStr(j.name) || !j.name.trim()) errs.push(`${at}.name : chaîne non vide obligatoire`);
  const spec = {};
  for (const [k, fn] of Object.entries(FICHE)) spec[k] = (v) => fn(v, errs, `${at}.${k}`);
  for (const [k, v] of Object.entries(j)) {
    if (k.startsWith("_")) continue;
    if (!(k in spec)) errs.push(`${at}.${k} : clé inconnue`);
    else if (v != null && !spec[k](v)) errs.push(`${at}.${k} : type invalide (${JSON.stringify(v).slice(0, 40)})`);
  }
}

const list = (dir, ok = () => true) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith(".json") && ok(n)).sort().map((n) => path.join(dir, n)) : [];
const files = [
  ...list(path.join(dm, "extracted/players")),
  ...list(path.join(root, "data/players")),
  ...list(path.join(root, "data/seed"), (n) => n.endsWith(".sample.json")),
].filter((f) => !f.split(path.sep).includes("_vides"));

let bad = 0;
for (const f of files) {
  const errs = [];
  try {
    validateFiche(JSON.parse(fs.readFileSync(f, "utf8")), errs);
  } catch (e) {
    errs.push(`JSON illisible : ${e.message}`);
  }
  if (errs.length) {
    bad++;
    console.error(`\n[validate:data] ERREUR ${f}`);
    errs.forEach((m) => console.error(`  - ${m}`));
  }
}
// Tier lists versionnées : data/tierlists/*.json (structure ; les slugs sont vérifiés par build-data).
const tierFiles = list(path.join(root, "data/tierlists"));
const tierIds = new Set();
for (const f of tierFiles) {
  let errs;
  try {
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    errs = validateTierPatch(j, null, path.basename(f));
    if (j?.patch?.id) {
      if (j.patch.id !== path.basename(f, ".json")) errs.push(`patch.id (« ${j.patch.id} ») doit être égal au nom du fichier`);
      if (tierIds.has(j.patch.id)) errs.push("patch.id en double");
      tierIds.add(j.patch.id);
    }
  } catch (e) {
    errs = [`JSON illisible : ${e.message}`];
  }
  if (errs.length) {
    bad++;
    console.error(`\n[validate:data] ERREUR ${f}`);
    errs.forEach((m) => console.error(`  - ${m}`));
  }
}
// Tier lists communautaires : data/community-tierlists/*.json (structure ; les slugs sont vérifiés par build-data).
const communityFiles = list(path.join(root, "data/community-tierlists"));
for (const f of communityFiles) {
  let errs;
  try {
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    errs = validateCommunityList(j, null, path.basename(f));
    if (j?.id && j.id !== path.basename(f, ".json")) errs.push(`id (« ${j.id} ») doit être égal au nom du fichier`);
  } catch (e) {
    errs = [`JSON illisible : ${e.message}`];
  }
  if (errs.length) {
    bad++;
    console.error(`\n[validate:data] ERREUR ${f}`);
    errs.forEach((m) => console.error(`  - ${m}`));
  }
}
// Guides : content/guides/<slug>.fr.md + .en.md (front matter obligatoire).
const guideRes = loadGuides(path.join(root, "content/guides"));
if (guideRes.errors.length) {
  bad++;
  console.error("\n[validate:data] ERREUR guides");
  guideRes.errors.forEach((m) => console.error(`  - ${m}`));
}
if (bad) {
  console.error(`\n[validate:data] ${bad} fichier(s) invalide(s) sur ${files.length}. Corrige-les (voir docs/DATA.md) ou range les coquilles vides dans extracted/_vides.`);
  process.exit(1);
}
console.log(`[validate:data] ${files.length} fichier(s) de fiche et ${tierFiles.length} patch(s) de tier list, ${communityFiles.length} tier list(s) communautaire(s), ${guideRes.guides.length} guide(s) valides (extracted/_vides ignoré)`);
