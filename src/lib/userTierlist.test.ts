import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ENCODED, MAX_PLAYERS, dataFromHash, decodeTierlist, encodeTierlist, fitToScope, fromBase64Url,
  moveSlug, parseLocalLists, sanitizeText, sharePath, toBase64Url, validateTierlist, type UserTierlist,
} from "./userTierlist.ts";
import { emptyTiers } from "./tierScope.ts";

const known = new Map<string, string | null>([["a", "PG"], ["b", "PG"], ["c", "SG"], ["d", "C"], ["e", null]]);
const sample = (): UserTierlist => ({ v: 1, scope: "global", title: "Ma liste éàç 日本", author: "Moi", tiers: { S: ["a", "c"], A: ["d"], B: [], C: ["b"], D: ["e"] } });

test("aller-retour (globale, accents, unicode)", () => {
  const enc = encodeTierlist(sample())!;
  assert.match(enc, /^[A-Za-z0-9_-]+$/);
  const r = decodeTierlist(enc, known);
  assert.ok(r.ok);
  assert.deepEqual(r.value, sample());
});

test("aller-retour par poste, sans auteur", () => {
  const l: UserTierlist = { v: 1, scope: "PG", title: "PG", tiers: { ...emptyTiers(), S: ["b", "a"] } };
  const r = decodeTierlist(encodeTierlist(l)!, known);
  assert.ok(r.ok);
  assert.deepEqual(r.value, l);
  assert.equal("author" in r.value, false);
});

test("sharePath et dataFromHash", () => {
  const p = sharePath(sample())!;
  assert.ok(p.startsWith("/tier-list/partage#d="));
  const d = dataFromHash(p.slice(p.indexOf("#")));
  assert.ok(decodeTierlist(d, known).ok);
  assert.equal(dataFromHash("#x=1&d=abc"), "abc");
  assert.equal(dataFromHash(""), "");
});

test("données corrompues : rejet propre, jamais d'exception", () => {
  const enc = encodeTierlist(sample())!;
  const cases: [string, string][] = [
    ["", "empty"], ["!!!", "bad-encoding"], ["abc", "bad-encoding"], [enc.slice(0, -7), "bad-encoding"],
    [toBase64Url("pas du json"), "bad-encoding"], [toBase64Url("{}"), "bad-format"], [toBase64Url("[1,2,3]"), "bad-format"],
    [toBase64Url("[2,\"g\",\"t\",\"\",[[],[],[],[],[]]]"), "bad-version"],
    [toBase64Url("[1,\"x\",\"t\",\"\",[[],[],[],[],[]]]"), "bad-scope"],
    [toBase64Url("[1,\"g\",5,\"\",[[],[],[],[],[]]]"), "bad-text"],
    [toBase64Url("[1,\"g\",\"t\",\"\",[[],[],[],[]]]"), "bad-format"],
    [toBase64Url("[1,\"g\",\"t\",\"\",[[1],[],[],[],[]]]"), "bad-format"],
  ];
  for (const [d, code] of cases) {
    const r = decodeTierlist(d, known);
    assert.ok(!r.ok, `devrait échouer : ${d}`);
    assert.equal(r.error, code, d);
  }
  assert.equal(fromBase64Url("é"), null);
});

test("slug inconnu, mauvais poste, doublon", () => {
  const w = (scope: string, rows: string[][]) => toBase64Url(JSON.stringify([1, scope, "t", "", rows]));
  let r = decodeTierlist(w("g", [["zzz"], [], [], [], []]), known);
  assert.ok(!r.ok && r.error === "unknown-player");
  r = decodeTierlist(w("PG", [["a", "c"], [], [], [], []]), known);
  assert.ok(!r.ok && r.error === "wrong-position");
  r = decodeTierlist(w("g", [["a"], ["a"], [], [], []]), known);
  assert.ok(!r.ok && r.error === "duplicate");
});

test("trop gros : rejet avant décodage et trop de joueurs", () => {
  assert.ok(!decodeTierlist("A".repeat(MAX_ENCODED + 1), known).ok);
  assert.equal((decodeTierlist("A".repeat(MAX_ENCODED + 1), known) as { error: string }).error, "too-large");
  const big = new Map<string, string | null>(Array.from({ length: MAX_PLAYERS + 1 }, (_, i) => [`p${i}`, "PG"] as [string, string]));
  const tiers = { ...emptyTiers(), S: [...big.keys()] };
  const r = validateTierlist({ v: 1, scope: "global", title: "x", tiers }, big);
  assert.ok(!r.ok && r.error === "too-many");
  // trop gros à l'encodage
  const huge = new Map<string, string | null>(Array.from({ length: 700 }, (_, i) => [`joueur-numero-${i}`, "PG"] as [string, string]));
  assert.equal(encodeTierlist({ v: 1, scope: "global", title: "x", tiers: { ...emptyTiers(), S: [...huge.keys()] } }), null);
});

test("assainissement : pas de caractères de contrôle ni de bidi, longueur bornée, HTML laissé en texte", () => {
  assert.equal(sanitizeText("  a\u0000b‮c\n\td  ", 50), "a b c d");
  assert.equal(sanitizeText("x".repeat(100), 10).length, 10);
  assert.equal(sanitizeText("<img src=x onerror=alert(1)>", 100), "<img src=x onerror=alert(1)>"); // rendu en texte par React/canvas
  const r = decodeTierlist(toBase64Url(JSON.stringify([1, "g", "T‮".repeat(80), "", [[], [], [], [], []]])), known);
  assert.ok(r.ok);
  assert.ok(r.value.title.length <= 60 && !/‮/.test(r.value.title));
});

test("titre vide : titre par défaut", () => {
  const r = decodeTierlist(toBase64Url(JSON.stringify([1, "PG", "  ", "", [[], [], [], [], []]])), known);
  assert.ok(r.ok && r.value.title === "Ma tier list PG");
});

test("moveSlug : unicité, retrait, index", () => {
  const t = sample().tiers;
  const m = moveSlug(t, "a", "D");
  assert.deepEqual([m.S, m.D], [["c"], ["e", "a"]]);
  assert.deepEqual(moveSlug(t, "a", null).S, ["c"]);
  assert.deepEqual(moveSlug(t, "a", "S", 5).S, ["c", "a"]);
  assert.deepEqual(moveSlug(t, "c", "S", 0).S, ["c", "a"]);
  assert.deepEqual(t.S, ["a", "c"]); // non muté
});

test("fitToScope retire inconnus et mauvais postes", () => {
  const f = fitToScope({ ...emptyTiers(), S: ["a", "c", "zzz"], A: ["b"] }, "PG", known);
  assert.deepEqual([f.S, f.A], [["a"], ["b"]]);
});

test("parseLocalLists : tolérant aux données locales abîmées", () => {
  assert.deepEqual(parseLocalLists("n'importe quoi", known), []);
  const ok = { id: "abc123", v: 1, scope: "PG", title: "t", tiers: { S: ["a", "c", "zzz", "a"], A: [] }, updated: 5 };
  const r = parseLocalLists([null, 3, { id: "../x" }, { ...ok, scope: "XX" }, ok], known);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].tiers.S, ["a"]);
  assert.equal(r[0].id, "abc123");
});
