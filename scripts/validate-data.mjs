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
import { validateFiche } from "./player-schema.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dm = process.env.KUROKO_CAPTURES_DIR || path.join(os.homedir(), "Desktop", "kuroko-game-captures");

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
