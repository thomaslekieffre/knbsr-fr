import test from "node:test";
import assert from "node:assert/strict";
import { groupEvents, groupOf, type GroupEvent } from "./eventGroups.ts";

const T = "2026-11-24";
const ev = (name: string, start: string | null, end: string | null, status: GroupEvent["status"] = "confirmed"): GroupEvent => ({ id: name, name, start, end, status });

test("passé d'un jour, passé avec fin : Réalisés", () => {
  assert.equal(groupOf(ev("a", "2026-11-12", "2026-11-12"), T), "done");
  assert.equal(groupOf(ev("b", "2026-11-01", "2026-11-23"), T), "done");
});
test("en cours : période incluant aujourd'hui (bornes comprises)", () => {
  assert.equal(groupOf(ev("a", "2026-11-12", "2026-11-25"), T), "ongoing");
  assert.equal(groupOf(ev("b", "2026-11-24", "2026-11-24"), T), "ongoing");
  assert.equal(groupOf(ev("c", "2026-11-10", "2026-11-24"), T), "ongoing");
});
test("sans fin : en cours dès son jour de début, à venir avant", () => {
  assert.equal(groupOf(ev("a", "2026-11-12", null), T), "ongoing");
  assert.equal(groupOf(ev("b", "2026-11-24", null), T), "ongoing");
  assert.equal(groupOf(ev("c", "2026-11-25", null), T), "upcoming");
});
test("futur : À venir", () => assert.equal(groupOf(ev("a", "2026-12-01", "2026-12-10"), T), "upcoming"));
test("théorie passée ou future : toujours Théorie", () => {
  assert.equal(groupOf(ev("a", "2026-01-01", "2026-01-02", "theory"), T), "theory");
  assert.equal(groupOf(ev("b", "2027-01-01", null, "theory"), T), "theory");
  assert.equal(groupOf(ev("c", null, null, "theory"), T), "theory");
});
test("confirmé sans date de début : Sans date précise", () => assert.equal(groupOf(ev("a", null, null), T), "undated"));
test("fin antérieure au début : traitée comme un jour", () => assert.equal(groupOf(ev("a", "2026-11-30", "2026-11-01"), T), "upcoming"));

test("sections dans l'ordre, vides omises, tri croissant par début puis nom", () => {
  const list = [
    ev("Z sans date", null, null),
    ev("Théorie 2", "2027-01-20", null, "theory"),
    ev("Théorie 1", "2026-12-09", null, "theory"),
    ev("Futur B", "2026-12-05", null),
    ev("Futur A", "2026-12-05", null),
    ev("En cours", "2026-11-12", "2026-11-25"),
    ev("Passé 2", "2026-11-10", "2026-11-11"),
    ev("Passé 1", "2026-10-01", "2026-10-02"),
  ];
  const g = groupEvents(list, T);
  assert.deepEqual(g.map((s) => s.key), ["done", "ongoing", "upcoming", "theory", "undated"]);
  assert.deepEqual(g.map((s) => s.events.map((e) => e.name)), [["Passé 1", "Passé 2"], ["En cours"], ["Futur A", "Futur B"], ["Théorie 1", "Théorie 2"], ["Z sans date"]]);
  assert.deepEqual(groupEvents(list.filter((e) => e.status === "theory"), T).map((s) => s.key), ["theory"]);
  assert.deepEqual(groupEvents([], T), []);
});
