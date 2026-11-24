import test from "node:test";
import assert from "node:assert/strict";
import { diffScope, entriesOf, hasGlobal, isRanked, scopeFromSlug, tierIn } from "./tierScope.ts";
import type { TierPatch } from "./types.ts";
import { validateTierPatch as validateRaw } from "../../scripts/tierlist-schema.mjs";

const validateTierPatch = validateRaw as (j: unknown, slugs: Map<string, string> | null, file: string) => string[];

const e = (slug: string) => ({ slug, reason: "r", source: "s" });
const base = (): TierPatch => ({
  patch: { id: "p1", name: "P1", date: "2026-11-12", region: "EU" },
  positions: { PG: { S: [e("a")], unranked: [{ slug: "b" }] }, SG: { A: [e("c")] } },
});
const SLUGS = new Map([["a", "PG"], ["b", "PG"], ["c", "SG"], ["d", "C"]]);

test("globale absente : pas établie, périmètre vide, positions intactes", () => {
  const p = base();
  assert.equal(hasGlobal(p), false);
  assert.equal(isRanked(p, "global"), false);
  assert.deepEqual(entriesOf(p, "global", "S"), []);
  assert.equal(isRanked(p, "PG"), true);
  assert.equal(tierIn(p, "PG", "a"), "S");
  assert.equal(tierIn(p, "SG", "a"), null);
});

test("globale présente : lue indépendamment des postes", () => {
  const p = { ...base(), global: { S: [e("c")], B: [e("a")] } };
  assert.equal(hasGlobal(p), true);
  assert.equal(tierIn(p, "global", "c"), "S");
  assert.equal(tierIn(p, "SG", "c"), "A");
});

test("diff de la globale", () => {
  const prev = { ...base(), global: { S: [e("a")], B: [e("c")] } };
  const cur = { ...base(), global: { S: [e("c")], A: [e("d")] } };
  const d = diffScope(prev, cur, "global");
  assert.deepEqual(d.map((x) => [x.slug, x.kind]), [["d", "new"], ["c", "up"], ["a", "removed"]]);
  assert.deepEqual(diffScope(undefined, cur, "global"), []);
});

test("segments d'URL des périmètres", () => {
  assert.equal(scopeFromSlug("global"), "global");
  assert.equal(scopeFromSlug("pg"), "PG");
  assert.equal(scopeFromSlug("inconnu"), "?");
  assert.equal(scopeFromSlug("x"), null);
  assert.equal(scopeFromSlug("PG"), null);
});

test("schéma : patch existant sans `global` reste valide", () => {
  assert.deepEqual(validateTierPatch(base(), SLUGS, "f"), []);
});

test("schéma : `global` valide, tous postes confondus", () => {
  const p = { ...base(), global: { S: [e("a"), e("c")], unranked: [{ slug: "d" }] } };
  assert.deepEqual(validateTierPatch(p, SLUGS, "f"), []);
});

test("schéma : `global` invalide (type, rang, doublon, slug inconnu, justification manquante)", () => {
  assert.match(validateTierPatch({ ...base(), global: [] }, SLUGS, "f")[0], /global : objet attendu/);
  assert.match(validateTierPatch({ ...base(), global: { Z: [] } }, SLUGS, "f")[0], /rang inconnu/);
  assert.match(validateTierPatch({ ...base(), global: { S: "a" } }, SLUGS, "f")[0], /tableau attendu/);
  const dup = validateTierPatch({ ...base(), global: { S: [e("a")], A: [e("a")] } }, SLUGS, "f");
  assert.ok(dup.some((m: string) => /déjà présent/.test(m)));
  const unk = validateTierPatch({ ...base(), global: { S: [e("zzz")] } }, SLUGS, "f");
  assert.ok(unk.some((m: string) => /joueur inconnu/.test(m)));
  const noReason = validateTierPatch({ ...base(), global: { S: [{ slug: "a" }] } }, SLUGS, "f");
  assert.ok(noReason.some((m: string) => /reason/.test(m)));
});

test("schéma : un joueur peut être à la fois dans un poste et dans la globale", () => {
  const p = { ...base(), global: { S: [e("a")] } };
  assert.deepEqual(validateTierPatch(p, SLUGS, "f"), []);
});

test("schéma : le poste reste vérifié pour les listes par poste", () => {
  const p = { ...base(), positions: { PG: { S: [e("c")] } } };
  assert.ok(validateTierPatch(p, SLUGS, "f").some((m: string) => /poste SG/.test(m)));
});
