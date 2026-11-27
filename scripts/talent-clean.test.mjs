import test from "node:test";
import assert from "node:assert/strict";
import { cleanTalentText } from "./talent-clean.mjs";

test("crochet fermant lu l/j/i/J", () => {
  assert.equal(cleanTalentText("[Portée étenduel Junpei Hyûga améliore"), "[Portée étendue] Junpei Hyûga améliore");
  assert.equal(cleanTalentText("[Posture agilej Avec sa posture"), "[Posture agile] Avec sa posture");
  assert.equal(cleanTalentText("[Endurance brûlanteJ Avec son"), "[Endurance brûlante] Avec son");
});
test("crochet ouvrant lu T / I / \"", () => {
  assert.equal(cleanTalentText("TAllonge maximale En contestant"), "[Allonge maximale En contestant");
  assert.equal(cleanTalentText('"Portée accruej La bonne'), "[Portée accrue] La bonne");
});
test("crochet ouvrant ajouté quand la fermeture est là", () => {
  assert.equal(cleanTalentText("Ajustement aérien] L'excellent contrôle"), "[Ajustement aérien] L'excellent contrôle");
});
test("texte correct inchangé, mots légitimes préservés", () => {
  assert.equal(cleanTalentText("[Tireur le plus stable] Après d'innombrables"), "[Tireur le plus stable] Après d'innombrables");
  assert.equal(cleanTalentText("[Titre] Un coup latéral Shun frappe"), "[Titre] Un coup latéral Shun frappe");
  assert.equal(cleanTalentText(undefined), undefined);
});
