// Prévision communautaire des prochaines bannières : validation du schéma et calcul des dates indicatives.
// Fichier de données : data/roadmap-forecast.json (voir docs/DATA.md). Aucune dépendance.
const isStr = (v) => typeof v === "string" && v.trim().length > 0;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
export const VARIANTS = ["MIRACLE", "ZONE", "SP", "LAST GAME", "CLASSIQUE"];
const DAY = 86_400_000;

export function validIso(s) {
  const m = typeof s === "string" ? ISO.exec(s) : null;
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
/** Ajoute n jours à une date ISO (UTC). */
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

function keys(o, allowed, errs, at) {
  for (const k of Object.keys(o)) if (!k.startsWith("_") && !allowed.includes(k)) errs.push(`${at}.${k} : clé inconnue`);
}

/** Retourne la liste des erreurs (vide = valide). `eventIds` (optionnel) : ids d'événements connus pour vérifier l'ancre. */
export function validateForecast(j, eventIds = null) {
  const errs = [];
  if (!isObj(j)) return ["$ : objet attendu"];
  keys(j, ["source", "anchor", "waves", "items"], errs, "$");
  if (!isObj(j.source)) errs.push("source : objet attendu");
  else {
    keys(j.source, ["name", "author", "visual", "note"], errs, "source");
    for (const k of ["name", "author", "visual", "note"]) if (!isStr(j.source[k])) errs.push(`source.${k} : chaîne non vide obligatoire`);
  }
  if (!isObj(j.anchor)) errs.push("anchor : objet attendu");
  else {
    keys(j.anchor, ["eventId", "start", "end"], errs, "anchor");
    if (!isStr(j.anchor.eventId)) errs.push("anchor.eventId : chaîne non vide obligatoire");
    else if (eventIds && !eventIds.has(j.anchor.eventId)) errs.push(`anchor.eventId : « ${j.anchor.eventId} » introuvable dans data/events.json`);
    if (!validIso(j.anchor.start)) errs.push("anchor.start : date YYYY-MM-DD valide obligatoire");
    if (!validIso(j.anchor.end)) errs.push("anchor.end : date YYYY-MM-DD valide obligatoire (fin du portail d'ancre = début de la bannière n°1)");
    else if (validIso(j.anchor.start) && j.anchor.end <= j.anchor.start) errs.push("anchor.end : doit être postérieure à anchor.start");
  }
  const waveIds = new Set();
  if (!Array.isArray(j.waves)) errs.push("waves : tableau attendu");
  else j.waves.forEach((w, i) => {
    const at = `waves[${i}]`;
    if (!isObj(w)) return errs.push(`${at} : objet attendu`);
    keys(w, ["id", "name", "note"], errs, at);
    if (!isStr(w.id)) errs.push(`${at}.id : chaîne non vide obligatoire`);
    else if (waveIds.has(w.id)) errs.push(`${at}.id : « ${w.id} » en double`);
    else waveIds.add(w.id);
    if (!isStr(w.name)) errs.push(`${at}.name : chaîne non vide obligatoire`);
    if (w.note != null && !isStr(w.note)) errs.push(`${at}.note : chaîne ou null`);
  });
  if (!Array.isArray(j.items)) { errs.push("items : tableau attendu"); return errs; }
  j.items.forEach((it, i) => {
    const at = `items[${i}]`;
    if (!isObj(it)) return errs.push(`${at} : objet attendu`);
    keys(it, ["order", "wave", "name", "slug", "variant", "nickname", "uncertain", "weeksAfterPrevious", "companion"], errs, at);
    if (it.order !== i) errs.push(`${at}.order : doit valoir ${i} (ordre 0..${j.items.length - 1} continu, ancre = 0)`);
    if (i === 0) { if (it.wave != null) errs.push(`${at}.wave : null pour l'ancre (n°0)`); }
    else if (!waveIds.has(it.wave)) errs.push(`${at}.wave : vague inconnue (${JSON.stringify(it.wave)})`);
    if (!isStr(it.name)) errs.push(`${at}.name : chaîne non vide obligatoire`);
    if (it.slug !== null && !isStr(it.slug)) errs.push(`${at}.slug : chaîne ou null`);
    if (!VARIANTS.includes(it.variant)) errs.push(`${at}.variant : une valeur parmi ${VARIANTS.join(", ")}`);
    if (it.nickname !== null && !isStr(it.nickname)) errs.push(`${at}.nickname : chaîne ou null`);
    if (typeof it.uncertain !== "boolean") errs.push(`${at}.uncertain : booléen obligatoire`);
    if (i === 0) { if (it.weeksAfterPrevious != null) errs.push(`${at}.weeksAfterPrevious : null pour l'ancre`); }
    else if (!Number.isInteger(it.weeksAfterPrevious) || it.weeksAfterPrevious <= 0) errs.push(`${at}.weeksAfterPrevious : entier > 0 obligatoire`);
    if (it.companion != null) {
      if (!isObj(it.companion)) errs.push(`${at}.companion : objet ou absent`);
      else {
        keys(it.companion, ["name", "slug", "variant"], errs, `${at}.companion`);
        if (!isStr(it.companion.name)) errs.push(`${at}.companion.name : chaîne non vide obligatoire`);
        if (it.companion.slug !== null && !isStr(it.companion.slug)) errs.push(`${at}.companion.slug : chaîne ou null`);
        if (!VARIANTS.includes(it.companion.variant)) errs.push(`${at}.companion.variant : variante inconnue`);
      }
    }
  });
  if (j.items.length < 2) errs.push("items : au moins l'ancre (n°0) et une bannière");
  return errs;
}

/** Nom court : nom de famille pour un joueur du roster (slug connu), nom complet sinon. */
const shortOf = (it) => (it.slug ? it.name.split(/\s+/).slice(-1)[0] : it.name);

/** Libellé court d'une bannière : « Midorima SP « Diviner » ». */
export const bannerLabel = (it) => `${shortOf(it)} ${it.variant}${it.nickname ? ` « ${it.nickname} »` : ""}`;

/**
 * Dates indicatives : n°1 = date de FIN de l'ancre (changement de bannière à la fin du portail actuel) ;
 * ensuite n°k = début de n°(k-1) + weeksAfterPrevious × 7 jours (même jour de la semaine).
 * Retourne les items avec `start` (ISO) ; n°0 = date de début de l'ancre.
 */
export function computeForecast(j) {
  let cur = j.anchor.start;
  return j.items.map((it) => {
    if (it.order === 1) cur = j.anchor.end;
    else if (it.order > 1) cur = addDays(cur, it.weeksAfterPrevious * 7);
    return { ...it, start: cur };
  });
}

/** Événements (format brut de build-data) des bannières n°1..12 : gacha, théorie, EU, sans date de fin. */
export function forecastEvents(j) {
  const NOTE = "Date indicative : changement de bannière à la fin du portail précédent, puis intervalles de la prévision (non officielle, version NA à confirmer en Europe)";
  return computeForecast(j).filter((it) => it.order > 0).map((it) => ({
    id: `prevision-banniere-${String(it.order).padStart(2, "0")}-${it.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${it.variant.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: `Bannière n°${it.order} : ${bannerLabel(it)} (prévision)`,
    type: "gacha",
    start: it.start,
    end: null,
    players: [`${it.name} (${it.variant})`],
    playerSlugs: [it.slug],
    region: "EU",
    status: "theory",
    source: j.source.name,
    note: `${NOTE}${it.uncertain ? " ; place pas sûre" : ""}.`,
    indicative: true,
  }));
}
