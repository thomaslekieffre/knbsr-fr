import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAdminRequest, isAdminEnabled, normalizeLocalHost } from "./guard.ts";
import type { GuardInput } from "./guard.ts";

const ok = (o: Partial<GuardInput> = {}): GuardInput => ({
  nodeEnv: "development", method: "POST", host: "localhost:3000", origin: "http://localhost:3000", referer: null, contentType: "application/json", ...o,
});
const status = (o: Partial<GuardInput>) => { const r = checkAdminRequest(ok(o)); return r.ok ? 200 : r.status; };

test("l'admin n'est actif qu'en développement", () => {
  assert.equal(isAdminEnabled("development"), true);
  for (const e of ["production", "test", "", undefined, "Development", "dev"]) assert.equal(isAdminEnabled(e), false);
  assert.equal(status({ nodeEnv: "production" }), 404);
  assert.equal(status({ nodeEnv: undefined }), 404);
  // la production l'emporte même avec un Host et une origine parfaits
  assert.equal(status({ nodeEnv: "production", host: "localhost:3000" }), 404);
});

test("Host : localhost, 127.0.0.1 et [::1] uniquement", () => {
  for (const h of ["localhost", "localhost:3000", "127.0.0.1:3101", "[::1]:3000", "LOCALHOST:3000"]) assert.notEqual(normalizeLocalHost(h), null, h);
  for (const h of ["evil.com", "localhost.evil.com", "evil.com:3000", "localhost:99999", "127.0.0.1.evil.com", "0.0.0.0:3000", "192.168.1.5:3000", "localhost@evil.com", "", "localhost:3000/x", " localhost", "[::2]:3000"]) assert.equal(normalizeLocalHost(h), null, h);
  assert.equal(normalizeLocalHost(null), null);
  assert.equal(status({ host: "evil.com", origin: "http://evil.com" }), 403);
  assert.equal(status({ host: null }), 403);
  // DNS rebinding : l'Origin pointe sur le nom piégé, Host aussi
  assert.equal(status({ host: "rebind.attacker.net:3000", origin: "http://rebind.attacker.net:3000" }), 403);
});

test("Origin : même origine exacte exigée", () => {
  assert.equal(status({}), 200);
  assert.equal(status({ host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" }), 200);
  assert.equal(status({ host: "[::1]:3000", origin: "http://[::1]:3000" }), 200);
  for (const origin of ["http://evil.com", "http://localhost:3001", "https://localhost:3000", "null", "http://localhost.evil.com:3000", "http://127.0.0.1:3000", "garbage", ""]) {
    assert.equal(status({ origin }), 403, origin);
  }
});

test("Referer : accepté sans Origin s'il est de la même origine", () => {
  assert.equal(status({ method: "GET", origin: null, referer: "http://localhost:3000/admin/codes", contentType: null }), 200);
  assert.equal(status({ method: "GET", origin: null, referer: "http://evil.com/admin", contentType: null }), 403);
  assert.equal(status({ method: "GET", origin: null, referer: "http://localhost:3000.evil.com/x", contentType: null }), 403);
  assert.equal(status({ method: "GET", origin: null, referer: "not a url", contentType: null }), 403);
  // ni Origin ni Referer : refus
  assert.equal(status({ method: "GET", origin: null, referer: null, contentType: null }), 403);
  // un Origin étranger l'emporte sur un Referer correct
  assert.equal(status({ origin: "http://evil.com", referer: "http://localhost:3000/" }), 403);
});

test("écritures : Content-Type JSON obligatoire (anti formulaires croisés)", () => {
  assert.equal(status({ contentType: "application/json; charset=utf-8" }), 200);
  for (const ct of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x", null, "application/jsonp"]) {
    assert.equal(status({ contentType: ct }), 415, String(ct));
  }
  for (const method of ["PUT", "DELETE", "PATCH", "post"]) assert.equal(status({ method, contentType: "text/plain" }), 415, method);
  assert.equal(status({ method: "GET", contentType: null }), 200);
});
