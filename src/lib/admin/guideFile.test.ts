import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGuideText, serializeGuide } from "./guideFile.ts";
import { validateContent } from "./validate.ts";

const known = new Map<string, string | null>([["ryota-kise", "SF"]]);

test("aller-retour front matter + markdown, accepté par le schéma des guides", () => {
  const meta = { title: "Kise : le « Copy »", summary: "Résumé sur\nune ligne", category: "attaque", status: "draft", source: "relevé en jeu", updated: "2026-11-24", players: ["ryota-kise"] };
  const body = "Intro assez longue pour passer la validation du corps du guide.\n\n## Titre\n\n- point : avec deux-points";
  const text = serializeGuide(meta, body);
  const p = parseGuideText(text);
  assert.ok(p);
  assert.equal(p.meta.title, "Kise : le « Copy »");
  assert.equal(p.meta.summary, "Résumé sur une ligne");
  assert.equal(p.meta.players, "ryota-kise");
  assert.equal(p.body, body);
  assert.deepEqual(validateContent("content/guides/kise-copy.fr.md", text, { known }), []);
  assert.deepEqual(validateContent("content/guides/kise-copy.en.md", serializeGuide({ ...meta, players: [] }, body), { known }), []);
});

test("texte sans front matter : null", () => assert.equal(parseGuideText("# Titre"), null));
