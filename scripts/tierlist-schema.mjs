// Schéma d'un patch de tier list (data/tierlists/<id>.json). Partagé par validate-data, build-data et tier-new.
export const TIER_KEYS = ["S", "A", "B", "C", "D", "unranked"];
export const TIER_POSITIONS = ["PG", "SG", "SF", "PF", "C", "?"];
const isStr = (v) => typeof v === "string" && v.trim() !== "";
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const isLoc = (v) => typeof v === "string" || (isObj(v) && ("fr" in v || "en" in v) && Object.values(v).every((x) => typeof x === "string"));

/** Renvoie la liste des erreurs. `slugs` (Map slug -> position|null) active la vérification des joueurs. */
export function validateTierPatch(j, slugs = null, file = "$") {
  const errs = [];
  if (!isObj(j)) return [`${file} : objet attendu`];
  const p = j.patch;
  if (!isObj(p)) errs.push(`${file}.patch : objet attendu`);
  else {
    if (!isStr(p.id) || !/^[a-z0-9][a-z0-9-]*$/.test(p.id)) errs.push(`${file}.patch.id : identifiant [a-z0-9-] attendu`);
    if (!isStr(p.name)) errs.push(`${file}.patch.name : chaîne non vide attendue`);
    if (!isStr(p.date) || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) errs.push(`${file}.patch.date : YYYY-MM-DD attendu`);
    if (!isStr(p.region)) errs.push(`${file}.patch.region : chaîne non vide attendue`);
  }
  if (j.draft !== undefined && typeof j.draft !== "boolean") errs.push(`${file}.draft : booléen attendu`);
  if (j.notes !== undefined && !isLoc(j.notes)) errs.push(`${file}.notes : chaîne ou {fr,en} attendu`);
  if (!isObj(j.positions)) return [...errs, `${file}.positions : objet attendu`];
  const seen = new Map();
  // Validation d'une liste de placements (même règles pour un poste et pour la globale).
  const checkList = (list, tier, at, where, expectPos) => {
    list.forEach((e, i) => {
      const here = `${at}[${i}]`;
      if (!isObj(e) || !isStr(e.slug)) return errs.push(`${here}.slug : chaîne non vide attendue`);
      if (e.reason !== undefined && !isLoc(e.reason)) errs.push(`${here}.reason : chaîne ou {fr,en} attendu`);
      if (e.source !== undefined && typeof e.source !== "string") errs.push(`${here}.source : chaîne attendue`);
      if (tier !== "unranked" && !(isStr(e.reason) || (isObj(e.reason) && isLoc(e.reason)))) errs.push(`${here} : un joueur classé doit avoir une "reason" (justification)`);
      if (tier !== "unranked" && !e.source) errs.push(`${here} : un joueur classé doit avoir une "source"`);
      const key = `${where}:${e.slug}`;
      if (seen.has(key)) errs.push(`${here} : ${e.slug} déjà présent (${seen.get(key)})`);
      seen.set(key, `${at.replace(`${file}.`, "")}`);
      if (slugs) {
        if (!slugs.has(e.slug)) errs.push(`${here} : joueur inconnu « ${e.slug} »`);
        else if (expectPos && (slugs.get(e.slug) ?? "?") !== expectPos) errs.push(`${here} : ${e.slug} est au poste ${slugs.get(e.slug) ?? "?"}, pas ${expectPos}`);
      }
    });
  };
  // Un joueur n'apparaît qu'une fois dans l'ensemble des postes ; la globale est une liste distincte (une fois aussi).
  for (const [pos, tiers] of Object.entries(j.positions)) {
    if (!TIER_POSITIONS.includes(pos)) { errs.push(`${file}.positions.${pos} : poste inconnu (${TIER_POSITIONS.join("/")})`); continue; }
    if (!isObj(tiers)) { errs.push(`${file}.positions.${pos} : objet attendu`); continue; }
    for (const [tier, list] of Object.entries(tiers)) {
      if (!TIER_KEYS.includes(tier)) { errs.push(`${file}.positions.${pos}.${tier} : rang inconnu (${TIER_KEYS.join("/")})`); continue; }
      if (!Array.isArray(list)) { errs.push(`${file}.positions.${pos}.${tier} : tableau attendu`); continue; }
      checkList(list, tier, `${file}.positions.${pos}.${tier}`, "pos", pos);
    }
  }
  // Liste globale optionnelle (tous postes confondus) : { S: [...], A: [...], … } ; aucun poste imposé.
  if (j.global !== undefined) {
    if (!isObj(j.global)) errs.push(`${file}.global : objet attendu ({ S: [], A: [], … })`);
    else {
      for (const [tier, list] of Object.entries(j.global)) {
        if (!TIER_KEYS.includes(tier)) { errs.push(`${file}.global.${tier} : rang inconnu (${TIER_KEYS.join("/")})`); continue; }
        if (!Array.isArray(list)) { errs.push(`${file}.global.${tier} : tableau attendu`); continue; }
        checkList(list, tier, `${file}.global.${tier}`, "global", null);
      }
    }
  }
  return errs;
}
