import test from "node:test";
import assert from "node:assert/strict";
import { validateCommunityList as raw } from "../../scripts/community-schema.mjs";

const validate = raw as (j: unknown, slugs: Map<string, string | null> | null, file: string) => string[];
const slugs = new Map<string, string | null>([["a", "PG"], ["b", "SG"], ["c", null]]);
const ok = () => ({ v: 1, id: "ma-liste", scope: "global", title: "Ma liste", author: "Alex", date: "2026-11-20", contact: "https://discord.com/users/1", tiers: { S: ["a"], B: ["b", "c"] } });

test("liste communautaire valide", () => assert.deepEqual(validate(ok(), slugs, "f"), []));
test("contact optionnel, mais https obligatoire", () => {
  const noContact: Record<string, unknown> = ok();
  delete noContact.contact;
  assert.deepEqual(validate(noContact, slugs, "f"), []);
  assert.ok(validate({ ...ok(), contact: "javascript:alert(1)" }, slugs, "f").some((m) => /contact/.test(m)));
});
test("auteur, date, rang, slug, poste, doublon", () => {
  assert.ok(validate({ ...ok(), author: "" }, slugs, "f").some((m) => /author/.test(m)));
  assert.ok(validate({ ...ok(), date: "20/11/2026" }, slugs, "f").some((m) => /date/.test(m)));
  assert.ok(validate({ ...ok(), tiers: { Z: [] } }, slugs, "f").some((m) => /rang inconnu/.test(m)));
  assert.ok(validate({ ...ok(), tiers: { S: ["zz"] } }, slugs, "f").some((m) => /inconnu/.test(m)));
  assert.ok(validate({ ...ok(), scope: "PG", tiers: { S: ["b"] } }, slugs, "f").some((m) => /poste SG/.test(m)));
  assert.ok(validate({ ...ok(), tiers: { S: ["a"], A: ["a"] } }, slugs, "f").some((m) => /déjà présent/.test(m)));
  assert.ok(validate({ ...ok(), tiers: {} }, slugs, "f").some((m) => /au moins un joueur/.test(m)));
});
