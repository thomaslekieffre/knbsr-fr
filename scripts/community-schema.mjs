// Schéma d'une tier list communautaire (data/community-tierlists/<id>.json), publiée par l'équipe après envoi du lien.
// Même forme que le gabarit utilisateur (v, scope, title, tiers) + id, author, date, contact optionnel.
const TIERS = ["S", "A", "B", "C", "D"];
const SCOPES = ["global", "PG", "SG", "SF", "PF", "C"];
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const isStr = (v) => typeof v === "string" && v.trim() !== "";
// eslint-disable-next-line no-control-regex
const CTRL = /[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/;
export const COMMUNITY_MAX = { title: 60, author: 40, players: 80 };

/** Renvoie la liste des erreurs. `slugs` (Map slug -> position|null) active la vérification des joueurs. */
export function validateCommunityList(j, slugs = null, file = "$") {
  const errs = [];
  if (!isObj(j)) return [`${file} : objet attendu`];
  if (j.v !== 1) errs.push(`${file}.v : 1 attendu`);
  if (!isStr(j.id) || !/^[a-z0-9][a-z0-9-]*$/.test(j.id)) errs.push(`${file}.id : identifiant [a-z0-9-] attendu`);
  if (!SCOPES.includes(j.scope)) errs.push(`${file}.scope : ${SCOPES.join("/")} attendu`);
  for (const [k, max] of [["title", COMMUNITY_MAX.title], ["author", COMMUNITY_MAX.author]]) {
    if (!isStr(j[k])) errs.push(`${file}.${k} : chaîne non vide attendue`);
    else if (Array.from(j[k]).length > max) errs.push(`${file}.${k} : ${max} caractères maximum`);
    else if (CTRL.test(j[k])) errs.push(`${file}.${k} : caractères de contrôle interdits`);
  }
  if (!isStr(j.date) || !/^\d{4}-\d{2}-\d{2}$/.test(j.date)) errs.push(`${file}.date : YYYY-MM-DD attendu`);
  if (j.contact !== undefined && !(isStr(j.contact) && /^https:\/\/[^\s]+$/.test(j.contact))) errs.push(`${file}.contact : URL https:// attendue (lien de contact de l'auteur)`);
  if (!isObj(j.tiers)) return [...errs, `${file}.tiers : objet attendu ({ S: [], A: [], … })`];
  const seen = new Set();
  for (const [tier, list] of Object.entries(j.tiers)) {
    if (!TIERS.includes(tier)) { errs.push(`${file}.tiers.${tier} : rang inconnu (${TIERS.join("/")})`); continue; }
    if (!Array.isArray(list)) { errs.push(`${file}.tiers.${tier} : tableau attendu`); continue; }
    list.forEach((slug, i) => {
      const at = `${file}.tiers.${tier}[${i}]`;
      if (!isStr(slug)) return errs.push(`${at} : slug (chaîne) attendu`);
      if (seen.has(slug)) errs.push(`${at} : ${slug} déjà présent`);
      seen.add(slug);
      if (slugs) {
        if (!slugs.has(slug)) errs.push(`${at} : joueur inconnu « ${slug} »`);
        else if (SCOPES.includes(j.scope) && j.scope !== "global" && (slugs.get(slug) ?? "?") !== j.scope) errs.push(`${at} : ${slug} est au poste ${slugs.get(slug) ?? "?"}, pas ${j.scope}`);
      }
    });
  }
  if (seen.size === 0) errs.push(`${file}.tiers : au moins un joueur classé attendu`);
  if (seen.size > COMMUNITY_MAX.players) errs.push(`${file}.tiers : ${COMMUNITY_MAX.players} joueurs maximum`);
  return errs;
}
