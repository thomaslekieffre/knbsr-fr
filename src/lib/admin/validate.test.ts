import { test } from "node:test";
import assert from "node:assert/strict";
import { extractShareData, validateCodes, validateContent, validateEvents, validateHidden } from "./validate.ts";
import { encodeTierlist, decodeTierlist } from "../userTierlist.ts";

const known = new Map<string, string | null>([["ryota-kise", "SF"], ["daiki-aomine", "PF"]]);
const ctx = { known };
const ev = { id: "2026-12-01-eu-test", name: "Test", start: "2026-12-01", end: "2026-12-10", region: "EU", status: "theory", sources: ["https://example.com/x"] };

test("événements : valide / invalide, un message par champ", () => {
  assert.deepEqual(validateEvents([ev]), []);
  const errs = validateEvents([{ id: "Mauvais ID", name: "", start: "2026-02-30", end: "x", status: "bof", sources: ["ftp://x"] }]);
  assert.ok(errs.some((e) => e.includes(".id")));
  assert.ok(errs.some((e) => e.includes(".name")));
  assert.ok(errs.some((e) => e.includes(".start")));
  assert.ok(errs.some((e) => e.includes(".end")));
  assert.ok(errs.some((e) => e.includes(".status")));
  assert.ok(errs.some((e) => e.includes(".sources[0]")));
  assert.ok(validateEvents([ev, ev]).some((e) => e.includes("en double")));
  assert.ok(validateEvents([{ ...ev, end: "2026-11-01" }]).some((e) => e.includes("postérieure")));
  assert.ok(validateEvents({}).length);
});

test("codes et masquage", () => {
  const code = { code: "ABC123", reward: null, region: "eu", expires: null, permanent: true, verified: false, added: "2026-11-24", source: "x" };
  assert.deepEqual(validateCodes({ codes: [code] }), []);
  assert.ok(validateCodes({ codes: [{ ...code, code: "a b" }] }).length);
  assert.ok(validateCodes({ codes: [code, { ...code, code: "abc123" }] }).some((e) => e.includes("en double")));
  assert.ok(validateCodes({ codes: [{ ...code, expires: "2026-12-01" }] }).some((e) => e.includes("permanent")));
  assert.ok(validateCodes([]).length);
  assert.deepEqual(validateHidden(["a-b"]), []);
  assert.ok(validateHidden(["A B"]).length && validateHidden("x").length);
});

test("validateContent : refuse chemin non autorisé, JSON illisible, id différent du nom de fichier", () => {
  assert.ok(validateContent("../x.json", "{}", ctx)[0].includes("hors liste") || validateContent("../x.json", "{}", ctx).length > 0);
  assert.ok(validateContent("data/events.json", "{pas du json", ctx)[0].includes("JSON illisible"));
  const patch = { patch: { id: "autre", name: "N", date: "2026-12-01", region: "EU" }, positions: { SF: { S: [{ slug: "ryota-kise", reason: "r", source: "s" }] } } };
  assert.ok(validateContent("data/tierlists/mon-patch.json", JSON.stringify(patch), ctx).some((e) => e.includes("égal au nom du fichier")));
  patch.patch.id = "mon-patch";
  assert.deepEqual(validateContent("data/tierlists/mon-patch.json", JSON.stringify(patch), ctx), []);
  // un joueur inconnu ou au mauvais poste est refusé
  patch.positions.SF.S.push({ slug: "daiki-aomine", reason: "r", source: "s" });
  assert.ok(validateContent("data/tierlists/mon-patch.json", JSON.stringify(patch), ctx).some((e) => e.includes("poste")));
});

test("validateContent : joueurs et guides", () => {
  assert.ok(validateContent("data/players/ryota-kise.json", JSON.stringify({ name: "Ryota Kise" }), ctx).some((e) => e.includes("slug")));
  assert.deepEqual(validateContent("data/players/ryota-kise.json", JSON.stringify({ slug: "ryota-kise", name: "Ryota Kise", tags: ["a"] }), ctx), []);
  assert.ok(validateContent("data/players/ryota-kise.json", JSON.stringify({ slug: "ryota-kise", name: "R", inconnu: 1 }), ctx).some((e) => e.includes("clé inconnue")));
  const md = "---\ntitle: T\nsummary: S\ncategory: bases\nstatus: draft\nsource: moi\nupdated: 2026-11-24\nplayers: ryota-kise\n---\nUn corps de guide suffisamment long pour passer la validation du schéma.\n";
  assert.deepEqual(validateContent("content/guides/mon-guide.fr.md", md, ctx), []);
  assert.ok(validateContent("content/guides/mon-guide.fr.md", md.replace("bases", "zzz"), ctx).some((e) => e.includes("category")));
  assert.ok(validateContent("content/guides/mon-guide.fr.md", md.replace("ryota-kise", "inconnu"), ctx).some((e) => e.includes("joueur inconnu")));
  assert.ok(validateContent("content/guides/mon-guide.fr.md", "pas de front matter", ctx).length);
});

test("import d'un lien de partage : décodage via userTierlist", () => {
  const list = { v: 1 as const, scope: "global" as const, title: "Ma liste", author: "Zoé", tiers: { S: ["ryota-kise"], A: ["daiki-aomine"], B: [], C: [], D: [] } };
  const d = encodeTierlist(list) as string;
  for (const input of [`https://site.example/tier-list/partage#d=${d}`, `/tier-list/partage#d=${d}`, `#d=${d}`, `d=${d}`, `  /tier-list/partage#x=1&d=${d}  `]) {
    assert.equal(extractShareData(input), d, input);
  }
  const r = decodeTierlist(extractShareData(`/tier-list/partage#d=${d}`), known);
  assert.ok(r.ok && r.value.title === "Ma liste" && r.value.tiers.S[0] === "ryota-kise");
  assert.equal(extractShareData("pas de lien"), "");
  assert.equal(decodeTierlist("%%%", known).ok, false);
});
