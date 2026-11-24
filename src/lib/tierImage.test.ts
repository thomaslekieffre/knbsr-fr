import test from "node:test";
import assert from "node:assert/strict";
import { IMG, computeLayout } from "./tierImage.ts";

test("mise en page : colonnes, hauteur minimale, rangs vides", () => {
  const l = computeLayout([0, 1, 9, 10, 0]);
  assert.equal(l.cols, 9);
  assert.equal(l.rows.length, 5);
  assert.deepEqual(l.rows.map((r) => r.rows), [1, 1, 1, 2, 1]);
  assert.ok(l.rows.every((r) => r.h >= IMG.minRow));
});

test("mise en page : lignes contiguës et hauteur totale cohérente", () => {
  const l = computeLayout([20, 3, 0, 0, 1]);
  for (let i = 1; i < l.rows.length; i++) assert.equal(l.rows[i].y, l.rows[i - 1].y + l.rows[i - 1].h + IMG.gap);
  const last = l.rows[l.rows.length - 1];
  assert.equal(l.height, last.y + last.h + IMG.gap + IMG.foot);
  assert.equal(l.rows[0].rows, 3);
});
