import { test } from "node:test";
import assert from "node:assert/strict";
import { addArgs, checkCommitMessage, commitArgs, COMMIT_MAX, parsePorcelainZ, pushCommand } from "./git.ts";

test("analyse de git status --porcelain -z", () => {
  const out = " M data/codes.json\0?? data/players/nouveau.json\0 D content/guides/x.fr.md\0 M package.json\0R  new.txt\0old.txt\0?? src/data/events.generated.json\0";
  const r = parsePorcelainZ(out);
  assert.deepEqual(r.map((f) => [f.path, f.publishable]), [
    ["data/codes.json", true], ["data/players/nouveau.json", true], ["content/guides/x.fr.md", true], ["package.json", false], ["new.txt", false], ["src/data/events.generated.json", true],
  ]);
  assert.deepEqual(parsePorcelainZ(""), []);
});

test("message de commit : borné, sans contrôle, sans rien d'interprété", () => {
  assert.deepEqual(checkCommitMessage("  Événements : ajout  "), { ok: true, message: "Événements : ajout" });
  assert.equal(checkCommitMessage("").ok, false);
  assert.equal(checkCommitMessage("   ").ok, false);
  assert.equal(checkCommitMessage(undefined).ok, false);
  assert.equal(checkCommitMessage(42).ok, false);
  assert.equal(checkCommitMessage("a\0b").ok, false);
  assert.equal(checkCommitMessage("x".repeat(COMMIT_MAX)).ok, true);
  assert.equal(checkCommitMessage("x".repeat(COMMIT_MAX + 1)).ok, false);
  // les métacaractères shell restent de simples caractères (aucun shell n'est utilisé)
  const evil = '"; rm -rf / #`$(touch pwn)` && echo $HOME';
  assert.deepEqual(checkCommitMessage(evil), { ok: true, message: evil });
});

test("le message n'est jamais fusionné avec d'autres arguments", () => {
  const evil = "--amend --no-verify; touch pwn";
  const args = commitArgs(evil, ["data/codes.json"]);
  assert.deepEqual(args, ["commit", "--only", "-m", evil, "--", "data/codes.json"]);
  assert.equal(args.filter((a) => a === evil).length, 1);
  assert.deepEqual(addArgs(["a", "b"]), ["add", "-A", "--", "a", "b"]);
  assert.ok(!args.includes("push") && !addArgs([]).includes("push"));
});

test("commande push affichée (jamais exécutée)", () => {
  assert.equal(pushCommand(null, "main", false), null);
  assert.equal(pushCommand("origin", "main", true), "git push");
  assert.equal(pushCommand("origin", "main", false), "git push -u origin main");
});
