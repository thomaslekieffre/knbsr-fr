import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { addDays, bannerLabel, computeForecast, forecastEvents, validateForecast } from "../../scripts/forecast-schema.mjs";
import { buildAgenda, buildMonth, monthRange, rangeLabel } from "./calendar.ts";

const forecast = JSON.parse(fs.readFileSync(new URL("../../data/roadmap-forecast.json", import.meta.url), "utf8"));
const clone = () => structuredClone(forecast);

test("le fichier de prévision est valide, ancre comprise", () => {
  const events = JSON.parse(fs.readFileSync(new URL("../../data/events.json", import.meta.url), "utf8"));
  assert.deepEqual(validateForecast(forecast, new Set(events.map((e) => e.id))), []);
});

test("validation : ordre, intervalles, variantes, clés inconnues, ancre", () => {
  const a = clone(); a.items[3].weeksAfterPrevious = 0;
  assert.match(validateForecast(a).join("|"), /items\[3\]\.weeksAfterPrevious/);
  const b = clone(); b.items[2].weeksAfterPrevious = 2.5;
  assert.match(validateForecast(b).join("|"), /items\[2\]\.weeksAfterPrevious/);
  const c = clone(); c.items[4].order = 9;
  assert.match(validateForecast(c).join("|"), /items\[4\]\.order/);
  const d = clone(); d.items[1].variant = "JP";
  assert.match(validateForecast(d).join("|"), /variant/);
  const e = clone(); e.items[1].truc = 1;
  assert.match(validateForecast(e).join("|"), /clé inconnue/);
  assert.match(validateForecast(forecast, new Set(["autre"])).join("|"), /anchor\.eventId/);
  const f = clone(); f.anchor.start = "2026-02-30";
  assert.match(validateForecast(f).join("|"), /anchor\.start/);
  const h = clone(); delete h.anchor.end;
  assert.match(validateForecast(h).join("|"), /anchor\.end/);
  const k = clone(); k.anchor.end = "2026-11-12";
  assert.match(validateForecast(k).join("|"), /postérieure/);
  const g = clone(); g.items[5].wave = "vague-9";
  assert.match(validateForecast(g).join("|"), /vague inconnue/);
});

test("dates indicatives : n°1 = fin de l'ancre (25 nov. 2026), puis début précédent + intervalle × 7 jours", () => {
  const items = computeForecast(forecast);
  assert.deepEqual(items.map((i) => i.start), [
    "2026-11-12", "2026-11-25", "2026-12-09", "2026-12-30", "2027-01-20", "2027-02-10", "2027-03-03",
    "2027-03-24", "2027-04-14", "2027-05-05", "2027-05-26", "2027-06-16", "2027-07-07",
  ]);
  // même jour de la semaine (mercredi) pour tous les changements de bannière
  assert.ok(items.slice(1).every((i) => new Date(`${i.start}T00:00:00Z`).getUTCDay() === 3));
  assert.equal(addDays("2026-12-31", 21), "2027-01-21");
});

test("événements générés : gacha, théorie, EU, sans fin, indicatifs, ids stables et uniques", () => {
  const evs = forecastEvents(forecast);
  assert.equal(evs.length, 12);
  assert.equal(new Set(evs.map((e) => e.id)).size, 12);
  for (const e of evs) {
    assert.equal(e.type, "gacha"); assert.equal(e.status, "theory"); assert.equal(e.region, "EU");
    assert.equal(e.end, null); assert.equal(e.indicative, true);
    assert.equal(typeof e.source, "string"); assert.ok(!/^https?:/.test(e.source));
  }
  assert.equal(evs[2].name, "Bannière n°3 : Midorima SP « Diviner » (prévision)");
  assert.match(evs[6].note, /place pas sûre/);
  assert.match(evs[0].note, /Date indicative : changement de bannière à la fin du portail précédent, puis intervalles de la prévision/);
  assert.doesNotMatch(evs[0].note, /place pas sûre/);
  assert.deepEqual(evs[6].playerSlugs, [null]);
  assert.equal(bannerLabel(forecast.items[5]), "Kise SP « Perfect Copy »");
});

test("calendrier : la plage s'étend jusqu'à août 2027 ; juillet 2027 montre n°12 (7 juil.) un seul jour", () => {
  const evs = forecastEvents(forecast).map(({ id, start, end, indicative }) => ({ id, start, end, indicative }));
  assert.deepEqual(monthRange(evs), { first: "2026-11", last: "2027-08" });
  const jul = buildMonth("2027-07", evs).flatMap((w) => w.bars);
  assert.equal(jul.length, 1);
  assert.equal(jul[0].span, 1);
  assert.equal(buildAgenda("2027-07", evs)[0].iso, "2027-07-07");
  assert.equal(rangeLabel(evs[0], "fr"), "date indicative : vers le 25 novembre 2026");
});
