import test from "node:test";
import assert from "node:assert/strict";
import { codeStatus, sortCodes, type GiftCode } from "./codes.ts";

const c = (code: string, expires: string | null, verified = true): GiftCode => ({ code, reward: null, region: "eu", expires, verified, added: "2026-11-01", source: "x" });

test("code daté : valable jusqu'à la fin de son dernier jour", () => {
  assert.deepEqual(codeStatus(c("A", "2026-11-30"), "2026-11-30"), { state: "limited", daysLeft: 0 });
  assert.deepEqual(codeStatus(c("A", "2026-11-30"), "2026-11-27"), { state: "limited", daysLeft: 3 });
  assert.deepEqual(codeStatus(c("A", "2026-11-30"), "2026-12-01"), { state: "expired" });
});
test("sans date : actif si vérifié, sinon non vérifié", () => {
  assert.equal(codeStatus(c("A", null, true), "2026-11-24").state, "open");
  assert.equal(codeStatus(c("A", null, false), "2026-11-24").state, "unverified");
});
test("permanent",()=>{ assert.equal(codeStatus({ expires: null, verified: false, permanent: true }, "2026-11-24").state, "permanent"); });
test("tri : limité (proche d'abord), actif, non vérifié, périmé", () => {
  const l = [c("E", "2026-11-01"), c("U", null, false), c("O", null), c("L2", "2026-12-10"), c("L1", "2026-11-26")];
  assert.deepEqual(sortCodes(l, "2026-11-24").map((x) => x.code), ["L1", "L2", "O", "U", "E"]);
});
