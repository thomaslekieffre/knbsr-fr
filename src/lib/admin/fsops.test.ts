import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AdminFsError, atomicWriteFile, backupCount, readManaged, undoManaged, writeManaged, BACKUP_DIR } from "./fsops.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "kb-admin-"));
const rel = "data/players/test-joueur.json";

test("écriture atomique : pas de fichier temporaire résiduel, contenu complet", () => {
  const root = tmp();
  const f = path.join(root, "a", "b.json");
  atomicWriteFile(f, '{"a":1}\n');
  assert.equal(fs.readFileSync(f, "utf8"), '{"a":1}\n');
  atomicWriteFile(f, '{"a":2}\n');
  assert.equal(fs.readFileSync(f, "utf8"), '{"a":2}\n');
  assert.deepEqual(fs.readdirSync(path.dirname(f)), ["b.json"]);
});

test("écriture atomique : en cas d'échec, l'ancien fichier reste intact et le temporaire est nettoyé", () => {
  const root = tmp();
  const dir = path.join(root, "d");
  fs.mkdirSync(dir);
  const f = path.join(dir, "x.json");
  fs.writeFileSync(f, "ancien");
  // rename vers un dossier existant échoue => l'écriture échoue
  fs.mkdirSync(path.join(dir, "cible"));
  assert.throws(() => atomicWriteFile(path.join(dir, "cible"), "nouveau"));
  assert.equal(fs.readFileSync(f, "utf8"), "ancien");
  assert.deepEqual(fs.readdirSync(dir).sort(), ["cible", "x.json"]);
});

test("writeManaged : sauvegarde la version précédente hors des dossiers de données ; undo la restaure", () => {
  const root = tmp();
  writeManaged(root, rel, "v1\n");
  assert.equal(readManaged(root, rel), "v1\n");
  writeManaged(root, rel, "v2\n");
  writeManaged(root, rel, "v3\n");
  assert.equal(backupCount(root, rel), 3);
  assert.ok(fs.existsSync(path.join(root, BACKUP_DIR)));
  assert.equal(undoManaged(root, rel), "restored");
  assert.equal(readManaged(root, rel), "v2\n");
  assert.equal(undoManaged(root, rel), "restored");
  assert.equal(readManaged(root, rel), "v1\n");
  // la première écriture était une création : l'annuler supprime le fichier
  assert.equal(undoManaged(root, rel), "removed");
  assert.equal(readManaged(root, rel), null);
  assert.equal(undoManaged(root, rel), null);
});

test("suppression sauvegardée puis annulable", () => {
  const root = tmp();
  writeManaged(root, rel, "contenu\n");
  writeManaged(root, rel, null);
  assert.equal(readManaged(root, rel), null);
  assert.equal(undoManaged(root, rel), "restored");
  assert.equal(readManaged(root, rel), "contenu\n");
});

test("refus hors liste blanche : rien n'est écrit", () => {
  const root = tmp();
  for (const p of ["../evil.json", "/tmp/evil.json", "package.json", "data/players/../../x.json", "data/players/X.json"]) {
    assert.throws(() => writeManaged(root, p, "x"), AdminFsError, p);
    assert.throws(() => readManaged(root, p), AdminFsError, p);
    assert.throws(() => undoManaged(root, p), AdminFsError, p);
  }
  assert.deepEqual(fs.readdirSync(root), []);
});

test("refus d'écrire à travers un lien symbolique", () => {
  const root = tmp();
  const outside = tmp();
  fs.mkdirSync(path.join(root, "data"));
  fs.symlinkSync(outside, path.join(root, "data", "players"));
  assert.throws(() => writeManaged(root, rel, "x"), AdminFsError);
  assert.deepEqual(fs.readdirSync(outside), []);
  const root2 = tmp();
  fs.mkdirSync(path.join(root2, "data"), { recursive: true });
  fs.writeFileSync(path.join(outside, "secret"), "s");
  fs.symlinkSync(path.join(outside, "secret"), path.join(root2, "data", "codes.json"));
  assert.throws(() => writeManaged(root2, "data/codes.json", "x"), AdminFsError);
  assert.equal(fs.readFileSync(path.join(outside, "secret"), "utf8"), "s");
});

test("l'historique est borné", () => {
  const root = tmp();
  for (let i = 0; i < 45; i++) writeManaged(root, rel, `v${i}\n`);
  assert.equal(backupCount(root, rel), 30);
});
