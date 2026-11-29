#!/usr/bin/env node
// Crée le patch de tier list suivant en copiant le dernier : npm run tier:new -- <id> "<nom>" <YYYY-MM-DD> [région]
// Les joueurs apparus depuis (src/data/players.generated.json) sont ajoutés en « unranked ». Le nouveau patch est marqué draft.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TIER_POSITIONS, validateTierPatch } from "./tierlist-schema.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "data/tierlists");
const [id, name, date, regionArg] = process.argv.slice(2);
const fail = (m) => { console.error(`[tier:new] ${m}`); process.exit(1); };
if (!id || !name || !date) fail('usage : npm run tier:new -- <id> "<nom>" <YYYY-MM-DD> [région]');
if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail("id : [a-z0-9-] uniquement (ex. patch-2-0)");
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail("date : format YYYY-MM-DD");
const target = path.join(dir, `${id}.json`);
if (fs.existsSync(target)) fail(`${id}.json existe déjà`);

const prevs = fs.readdirSync(dir).filter((n) => n.endsWith(".json")).map((n) => JSON.parse(fs.readFileSync(path.join(dir, n), "utf8")))
  .sort((a, b) => a.patch.date.localeCompare(b.patch.date) || a.patch.id.localeCompare(b.patch.id));
const prev = prevs[prevs.length - 1];
if (prev && date < prev.patch.date) console.warn(`[tier:new] attention : ${date} est antérieure au patch précédent (${prev.patch.date})`);

// Premier patch : squelette vide (tous les joueurs arrivent en « non classés » ci-dessous).
const next = prev ? JSON.parse(JSON.stringify(prev)) : { patch: {}, positions: {} };
next.patch = { id, name, date, region: regionArg || prev?.patch.region || "EU" };
next.draft = true;
delete next.notes;

// Ajoute les joueurs qui ne figurent dans aucun rang du patch copié.
const known = new Set(Object.values(next.positions).flatMap((t) => Object.values(t).flat().map((e) => e.slug)));
const playersFile = path.join(root, "src/data/players.generated.json");
let added = 0;
if (fs.existsSync(playersFile)) {
  for (const p of JSON.parse(fs.readFileSync(playersFile, "utf8"))) {
    if (known.has(p.slug)) continue;
    const pos = TIER_POSITIONS.includes(p.position) ? p.position : "?";
    ((next.positions[pos] ??= {}).unranked ??= []).push({ slug: p.slug });
    added++;
  }
}
const errs = validateTierPatch(next);
if (errs.length) fail(`le patch copié est invalide :\n  - ${errs.join("\n  - ")}`);
fs.writeFileSync(target, JSON.stringify(next, null, 2) + "\n");
console.log(`[tier:new] ${path.relative(root, target)} créé ${prev ? `depuis « ${prev.patch.name} »` : "(premier patch)"} (${added} joueur(s) ajouté(s) en non classés, draft: true).`);
console.log("Étapes suivantes : éditer les rangs (reason + source obligatoires), puis `npm run validate:data && npm run data`.");
