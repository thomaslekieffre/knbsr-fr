import test from "node:test";
import assert from "node:assert/strict";
import { homeStats, playerStrip, recentEvents, shortName, tierPicks, recentGuides, heroPool, defaultHero, pickHero } from "./home.ts";
import type { GameEvent, Guide, Player, TierPatch } from "./types.ts";

const pl = (slug: string, o: Partial<Player> = {}) => ({ slug, name: slug, skills: [], testAccount: {}, ...o }) as unknown as Player;
const full = (slug: string, skills = 5, nodes = 6, extra: Partial<Player> = {}) =>
  pl(slug, { skills: Array.from({ length: skills }, (_, i) => ({ name: `s${i}` })), awakening: { nodes: Array.from({ length: nodes }, () => ({})) }, ...extra });

test("shortName", () => {
  assert.equal(shortName("Taiga Kagami"), "Kagami");
  assert.equal(shortName("ZONE Taiga Kagami"), "ZONE Kagami");
  assert.equal(shortName("Kuroko"), "Kuroko");
});

test("homeStats dérive compétences et nœuds des fiches complètes", () => {
  assert.deepEqual(homeStats([pl("a"), full("b"), full("c", 4, 3)], [{ id: "x" }]), { players: 3, events: 1, skills: 5, nodes: 6 });
  assert.deepEqual(homeStats([pl("a")], []), { players: 1, events: 0, skills: null, nodes: null });
});

test("playerStrip : complètes, possédées, reste ; ordre stable", () => {
  const ps = [pl("r1"), pl("o1", { testAccount: { owned: true } }), full("f1"), pl("r2"), full("f2")];
  assert.deepEqual(playerStrip(ps, 4).map((p) => p.slug), ["f1", "f2", "o1", "r1"]);
});

test("recentEvents : datés seulement, récents d'abord, confirmés d'abord à égalité", () => {
  const ev = (id: string, start: string | null, status: "confirmed" | "theory") => ({ id, start, status }) as GameEvent;
  const r = recentEvents([ev("a", "2026-11-12", "theory"), ev("n", null, "confirmed"), ev("b", "2026-11-12", "confirmed"), ev("c", "2026-11-18", "theory")], 3);
  assert.deepEqual(r.map((e) => e.id), ["c", "b", "a"]);
});

test("recentEvents ignore les dates indicatives de la prévision", () => {
  const ev = (id: string, start: string, indicative?: boolean) => ({ id, start, status: "theory", indicative }) as GameEvent;
  assert.deepEqual(recentEvents([ev("a", "2026-11-12"), ev("p", "2026-11-25", true)]).map((e) => e.id), ["a"]);
});

test("tierPicks : classés S→D sinon non classés", () => {
  const unranked = { patch: { id: "p", name: "P", date: "2026-01-01", region: "EU" }, positions: { PG: { unranked: [{ slug: "a" }, { slug: "b" }] }, SG: { unranked: [{ slug: "c" }] } } } as TierPatch;
  assert.deepEqual(tierPicks(unranked, 2), { ranked: false, slugs: ["a", "b"] });
  const ranked = { ...unranked, positions: { PG: { A: [{ slug: "x" }], unranked: [{ slug: "a" }] }, SG: { S: [{ slug: "y" }] } } } as TierPatch;
  assert.deepEqual(tierPicks(ranked), { ranked: true, slugs: ["y", "x"] });
  assert.deepEqual(tierPicks(undefined), { ranked: false, slugs: [] });
});

test("recentGuides : date décroissante puis slug", () => {
  const g = (slug: string, updated: string) => ({ slug, updated }) as Guide;
  assert.deepEqual(recentGuides([g("b", "2026-01-01"), g("a", "2026-01-01"), g("c", "2026-02-01")], 2).map((x) => x.slug), ["c", "a"]);
});

test("heroPool : seulement les joueurs avec grand visuel, ordre conservé", () => {
  const ps = [pl("a", { hasHero: true }), pl("b"), pl("c", { hasHero: true })];
  assert.deepEqual(heroPool(ps).map((h) => h.slug), ["a", "c"]);
  assert.deepEqual(heroPool([pl("b")]), []);
});

test("defaultHero : joueur préféré s'il a un visuel, sinon le premier, sinon null", () => {
  const pool = [{ slug: "a", name: "A" }, { slug: "k", name: "K" }];
  assert.equal(defaultHero(pool, "k")?.slug, "k");
  assert.equal(defaultHero(pool, "zzz")?.slug, "a");
  assert.equal(defaultHero([], "k"), null);
});

test("pickHero : évite le dernier, couvre tout le reste, pas de tirage si un seul", () => {
  const pool = ["a", "b", "c"].map((slug) => ({ slug, name: slug }));
  assert.deepEqual([0, 0.5, 0.99].map((r) => pickHero(pool, "b", () => r)?.slug), ["a", "c", "c"]);
  assert.deepEqual([0, 0.4, 0.7, 0.99].map((r) => pickHero(pool, null, () => r)?.slug), ["a", "b", "c", "c"]);
  assert.equal(pickHero([pool[0]], "a", () => 0.5)?.slug, "a");
  assert.equal(pickHero([], null, () => 0.5), null);
  assert.equal(pickHero(pool, "x", () => 1)?.slug, "c");
});
