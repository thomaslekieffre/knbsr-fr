import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAdminPath, isGeneratedPath, isListDir, isPublishablePath } from "./paths.ts";

const kind = (p: unknown) => { const r = checkAdminPath(p); return r.ok ? r.kind : null; };

test("chemins autorisés de la liste blanche", () => {
  assert.equal(kind("data/events.json"), "events");
  assert.equal(kind("data/codes.json"), "codes");
  assert.equal(kind("data/roadmap-forecast.json"), "forecast");
  assert.equal(kind("data/hidden-events.json"), "hidden");
  assert.equal(kind("data/tierlists/patch-2-0.json"), "tierlist");
  assert.equal(kind("data/community-tierlists/abc123.json"), "community");
  assert.equal(kind("data/players/ryota-kise.json"), "player");
  assert.equal(kind("content/guides/mon-guide.fr.md"), "guide");
  assert.equal(kind("content/guides/mon-guide.en.md"), "guide");
  const r = checkAdminPath("data/players/ryota-kise.json");
  assert.ok(r.ok && r.id === "ryota-kise");
});

test("traversal et chemins absolus refusés", () => {
  const bad = [
    "../data/events.json", "data/../data/events.json", "data/tierlists/../../package.json", "data/tierlists/..%2f..%2fpackage.json",
    "/etc/passwd", "/Users/x/data/events.json", "C:\\Windows\\win.ini", "data\\events.json", "data/players\\x.json",
    "data/players/../../package.json", "data/players/./x.json", "./data/events.json", "data//events.json", "data/players//x.json",
    "data/players/x.json/", "data/players/x.json/..", "~/data/events.json", "file:///etc/passwd",
  ];
  for (const p of bad) assert.equal(checkAdminPath(p).ok, false, p);
});

test("noms bizarres refusés", () => {
  const bad = [
    "", " ", "data/players/.json", "data/players/-x.json", "data/players/X.json", "data/players/é.json", "data/players/a b.json",
    "data/players/a%00.json", "data/players/a\0.json", "data/players/a.json\0.md", "data/players/a.json.bak", "data/players/a.JSON",
    "data/players/a.md", "data/tierlists/a.md", "content/guides/a.md", "content/guides/a.json", "content/guides/a.fr.json",
    "content/guides/a.de.md", "content/guides/a.fr.md.exe", "content/guides/.fr.md", "data/players/x\n.json", "data/players/ x.json",
    "data/players/" + "a".repeat(81) + ".json", "data/players/a/b.json", "data/events.json.bak", "data/Events.json", "package.json",
    "src/data/events.generated.json", "scripts/build-data.mjs", ".env", ".git/config", "next.config.ts", "data/seed/roster_eu.json",
    "data/players/x.json\u202e", "data/players/ｘ.json",
  ];
  for (const p of bad) assert.equal(checkAdminPath(p).ok, false, JSON.stringify(p));
  for (const p of [null, undefined, 0, {}, [], ["data/events.json"], true, "x".repeat(300)]) assert.equal(checkAdminPath(p).ok, false);
  assert.equal(checkAdminPath("data/players/" + "a".repeat(80) + ".json").ok, true);
});

test("publication : liste blanche + fichiers générés, rien d'autre", () => {
  assert.equal(isGeneratedPath("src/data/events.generated.json"), true);
  assert.equal(isGeneratedPath("src/data/../x.generated.json"), false);
  assert.equal(isPublishablePath("data/codes.json"), true);
  assert.equal(isPublishablePath("src/data/players.generated.json"), true);
  for (const p of ["package.json", ".env", "src/app/page.tsx", "data/seed/roster_eu.json", ".admin-backup/data/codes.json/1.bak"]) assert.equal(isPublishablePath(p), false, p);
});

test("dossiers listables", () => {
  assert.equal(isListDir("data/players"), true);
  for (const d of ["data", "../data/players", "data/players/", "/", "src", 3, null]) assert.equal(isListDir(d), false);
});
