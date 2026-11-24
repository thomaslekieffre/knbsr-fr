// Lecture et validation des guides : content/guides/<slug>.fr.md et <slug>.en.md (les deux langues sont obligatoires).
import fs from "node:fs";
import path from "node:path";

export const CATEGORIES = ["bases", "attaque", "defense", "progression", "systemes"];
export const STATUSES = ["draft", "validated"];

/** Front matter minimal « clé: valeur » entre deux lignes `---`. */
export function parseGuide(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m[2].trim() };
}

/**
 * Contrôle un fichier de guide (nom + contenu). Renvoie { errors, slug, lang, meta, body } ;
 * partagé par loadGuides et l'admin local (validation avant écriture).
 */
export function checkGuideFile(f, text, slugs = null) {
  const errors = [];
  const m = /^([a-z0-9-]+)\.(fr|en)\.md$/.exec(f);
  if (!m) return { errors: [`${f} : nom attendu <slug>.fr.md ou <slug>.en.md`] };
  const [, slug, lang] = m;
  const g = parseGuide(text);
  if (!g) return { errors: [`${f} : front matter (--- … ---) manquant`], slug, lang };
  for (const k of ["title", "summary", "category", "status", "source", "updated"]) if (!g.meta[k]) errors.push(`${f} : champ « ${k} » manquant`);
  if (g.meta.category && !CATEGORIES.includes(g.meta.category)) errors.push(`${f} : category « ${g.meta.category} » inconnue (${CATEGORIES.join("/")})`);
  if (g.meta.status && !STATUSES.includes(g.meta.status)) errors.push(`${f} : status « ${g.meta.status} » inconnu (${STATUSES.join("/")})`);
  if (g.meta.updated && !/^\d{4}-\d{2}-\d{2}$/.test(g.meta.updated)) errors.push(`${f} : updated doit être YYYY-MM-DD`);
  if (g.body.length < 40) errors.push(`${f} : corps vide`);
  const pl = (g.meta.players ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (slugs) for (const s of pl) if (!slugs.has(s)) errors.push(`${f} : joueur inconnu « ${s} »`);
  return { errors, slug, lang, meta: g.meta, body: g.body, players: pl };
}

/** Renvoie { guides, errors } ; slugs = Set des joueurs connus (facultatif). */
export function loadGuides(dir, slugs = null) {
  const errors = [];
  const bySlug = new Map();
  if (!fs.existsSync(dir)) return { guides: [], errors };
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    const r = checkGuideFile(f, fs.readFileSync(path.join(dir, f), "utf8"), slugs);
    errors.push(...r.errors);
    if (!r.meta) continue;
    const { slug, lang, meta, body, players: pl } = r;
    const e = bySlug.get(slug) ?? { slug };
    e[lang] = { title: meta.title, summary: meta.summary, source: meta.source, body };
    if (lang === "fr") Object.assign(e, { category: meta.category, status: meta.status, updated: meta.updated, players: pl });
    bySlug.set(slug, e);
  }
  for (const [slug, e] of bySlug) {
    if (!e.fr) errors.push(`${slug} : version .fr.md manquante`);
    if (!e.en) errors.push(`${slug} : version .en.md manquante (FR + EN obligatoires)`);
  }
  const guides = [...bySlug.values()].filter((e) => e.fr && e.en).sort((a, b) => a.slug.localeCompare(b.slug));
  return { guides, errors };
}
