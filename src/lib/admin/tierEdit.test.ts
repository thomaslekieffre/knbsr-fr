import { test } from "node:test";
import assert from "node:assert/strict";
import { joinLoc, locParts, movePlayer, newPatchFrom, placementOf, setPlacement, slugsByRow } from "./tierEdit.ts";
import { validateContent } from "./validate.ts";
import type { TierPatch } from "../types.ts";

const known = new Map<string, string | null>([["a", "PG"], ["b", "PG"], ["c", "SF"]]);
const base = (): TierPatch => ({
  patch: { id: "p1", name: "P1", date: "2026-11-12", region: "EU" },
  draft: false, notes: "x",
  positions: { PG: { S: [{ slug: "a", reason: "r", source: "s" }], unranked: [{ slug: "b" }] } },
});

test("newPatchFrom : copie, brouillon, notes retirées, nouveaux joueurs non classés", () => {
  const prev = base();
  const n = newPatchFrom(prev, { id: "p2", name: "P2", date: "2026-12-01" }, [{ slug: "a", position: "PG" }, { slug: "c", position: "SF" }, { slug: "z", position: null }]);
  assert.equal(n.patch.id, "p2");
  assert.equal(n.patch.region, "EU");
  assert.equal(n.draft, true);
  assert.equal(n.notes, undefined);
  assert.deepEqual(n.positions.SF?.unranked, [{ slug: "c" }]);
  assert.deepEqual(n.positions["?"]?.unranked, [{ slug: "z" }]);
  assert.equal(prev.positions.SF, undefined, "le patch source n'est pas modifié");
  assert.equal(prev.draft, false);
});

test("movePlayer / setPlacement : conserve les données, nettoie les rangs vides, ne mute pas", () => {
  const p = base();
  const m = movePlayer(p, "PG", "a", "A");
  assert.deepEqual(slugsByRow(m, "PG").A, ["a"]);
  assert.equal(placementOf(m, "PG", "a")?.entry.reason, "r");
  assert.equal(m.positions.PG?.S, undefined);
  assert.deepEqual(slugsByRow(p, "PG").S, ["a"]);
  // retrait complet
  const r = movePlayer(movePlayer(m, "PG", "a", null), "PG", "b", null);
  assert.equal(r.positions.PG, undefined);
  // globale
  const g = movePlayer(p, "global", "c", "S");
  assert.deepEqual(slugsByRow(g, "global").S, ["c"]);
  assert.equal(movePlayer(g, "global", "c", null).global, undefined);
  // justification
  const s = setPlacement(m, "PG", "a", { reason: { fr: "raison", en: "reason" }, source: "src" });
  assert.deepEqual(placementOf(s, "PG", "a")?.entry, { slug: "a", reason: { fr: "raison", en: "reason" }, source: "src" });
  assert.equal(placementOf(setPlacement(s, "PG", "a", { reason: "", source: null }), "PG", "a")?.entry.reason, undefined);
});

test("validation d'un patch édité (rang sans justification refusé)", () => {
  const p = movePlayer(base(), "PG", "b", "B");
  const errs = validateContent("data/tierlists/p1.json", JSON.stringify(p), { known });
  assert.ok(errs.some((e) => e.includes("reason")));
  const ok = setPlacement(p, "PG", "b", { reason: "ok", source: "https://x.test" });
  assert.deepEqual(validateContent("data/tierlists/p1.json", JSON.stringify(ok), { known }), []);
});

test("justification FR/EN", () => {
  assert.deepEqual(locParts("fr"), { fr: "fr", en: "" });
  assert.deepEqual(locParts({ fr: "a", en: "b" }), { fr: "a", en: "b" });
  assert.equal(joinLoc("a", ""), "a");
  assert.deepEqual(joinLoc("a", "b"), { fr: "a", en: "b" });
  assert.equal(joinLoc(" ", ""), null);
});
