import test from "node:test";
import assert from "node:assert/strict";
import {
  addMonths, buildAgenda, buildMonth, contrast, dayIndex, defaultMonth, findRoadmap, launchPlayers,
  monthRange, portraitSlug, rangeLabel, splitDated, TYPE_COLORS, type CalEvent,
} from "./calendar.ts";

const ev = (id: string, start: string | null, end: string | null): CalEvent => ({ id, start, end });
const bars = (events: CalEvent[], weekIdx: number, key = "2026-11") => buildMonth(key, events)[weekIdx].bars;

test("grille de novembre 2026 : du lundi 26 oct. au dimanche 6 déc.", () => {
  const w = buildMonth("2026-11", []);
  assert.equal(w.length, 6);
  assert.equal(w[0].days[0].iso, "2026-10-26");
  assert.equal(w[0].days[0].inMonth, false);
  assert.equal(w[0].days[6].iso, "2026-11-01");
  assert.equal(w[5].days[6].iso, "2026-12-06");
  assert.equal(buildMonth("2026-02", []).length, 5);
});

test("événement d'un jour : une barre, une colonne, pas de flèche", () => {
  const b = bars([ev("a", "2026-11-12", "2026-11-12")], 2); // semaine du 9 nov.
  assert.equal(b.length, 1);
  assert.deepEqual([b[0].col, b[0].span, b[0].lane, b[0].before, b[0].after], [3, 1, 0, false, false]);
});

test("fin absente = barre ouverte jusqu'à la fin de la grille", () => {
  const w = buildMonth("2026-11", [ev("a", "2026-11-12", null)]);
  assert.equal(w[1].bars.length, 0);
  assert.deepEqual([w[2].bars[0].col, w[2].bars[0].span, w[2].bars[0].after, w[2].bars[0].before], [3, 4, true, false]);
  for (const i of [3, 4, 5]) assert.deepEqual([w[i].bars[0].col, w[i].bars[0].span, w[i].bars[0].before, w[i].bars[0].after], [0, 7, true, true]);
});

test("découpe par semaine d'un événement du 12 au 25 nov.", () => {
  const w = buildMonth("2026-11", [ev("a", "2026-11-12", "2026-11-25")]);
  assert.deepEqual(w.map((x) => x.bars.length), [0, 0, 1, 1, 1, 0]);
  assert.deepEqual([w[2].bars[0].span, w[2].bars[0].before, w[2].bars[0].after], [4, false, true]);
  assert.deepEqual([w[3].bars[0].span, w[3].bars[0].before, w[3].bars[0].after], [7, true, true]);
  assert.deepEqual([w[4].bars[0].span, w[4].bars[0].before, w[4].bars[0].after], [3, true, false]);
});

test("un événement commencé avant le mois est coupé à la première semaine", () => {
  const w = buildMonth("2026-12", [ev("a", "2026-11-20", "2026-12-02")]);
  assert.deepEqual([w[0].bars[0].col, w[0].bars[0].span, w[0].bars[0].before, w[0].bars[0].after], [0, 3, true, false]);
});

test("couloirs : réutilisation d'un couloir libéré, pas de chevauchement", () => {
  const b = bars([ev("a", "2026-11-09", "2026-11-10"), ev("b", "2026-11-09", "2026-11-12"), ev("c", "2026-11-11", "2026-11-11"), ev("d", "2026-11-13", "2026-11-13")], 2);
  const lane = Object.fromEntries(b.map((x) => [x.event.id, x.lane]));
  assert.deepEqual(lane, { b: 0, a: 1, c: 1, d: 0 }); // b (plus long) d'abord ; c réutilise le couloir 1 ; d celui de b
});

test("chevauchement de 5 événements : 5 couloirs distincts, jamais de collision", () => {
  const events = ["a", "b", "c", "d", "e"].map((id, i) => ev(id, "2026-11-12", `2026-11-${13 + i}`));
  const w = buildMonth("2026-11", events);
  assert.equal(w[2].lanes, 5);
  assert.deepEqual(w[2].bars.map((x) => x.lane).sort(), [0, 1, 2, 3, 4]);
  for (const week of w) for (const p of week.bars) for (const q of week.bars) {
    if (p === q || p.lane !== q.lane) continue;
    assert.ok(p.col + p.span <= q.col || q.col + q.span <= p.col, "barres du même couloir qui se chevauchent");
  }
});

test("événements sans date de début ignorés par la grille ; split daté / sans date", () => {
  const list = [ev("a", null, null), ev("b", null, "2026-11-20"), ev("c", "2026-11-12", null), ev("d", "pas-une-date", null)];
  assert.equal(buildMonth("2026-11", list).flatMap((w) => w.bars).length, 4); // c : 4 semaines
  const s = splitDated(list);
  assert.deepEqual(s.dated.map((e) => e.id), ["c"]);
  assert.deepEqual(s.undated.map((e) => e.id), ["a", "b", "d"]);
});

test("fin avant le début : traité comme un jour", () => {
  const b = bars([ev("a", "2026-11-12", "2026-11-10")], 2);
  assert.equal(b[0].span, 1);
});

test("plage de mois dérivée des données", () => {
  const list = [ev("a", "2026-11-12", "2026-12-12"), ev("b", "2026-11-05", null), ev("c", null, null)];
  assert.deepEqual(monthRange(list), { first: "2026-11", last: "2027-01" });
  assert.equal(monthRange([ev("c", null, null)]), null);
  assert.equal(monthRange([]), null);
  assert.deepEqual(monthRange([ev("a", "2026-11-12", null)]), { first: "2026-11", last: "2026-12" });
});

test("mois par défaut : mois courant dans la plage, sinon premier mois", () => {
  const r = { first: "2026-11", last: "2027-01" };
  assert.equal(defaultMonth(r, "2026-12-30"), "2026-12");
  assert.equal(defaultMonth(r, "2026-05-01"), "2026-11");
  assert.equal(defaultMonth(r, "2027-03-01"), "2026-11");
  assert.equal(defaultMonth(r, null), "2026-11");
});

test("addMonths franchit les années", () => {
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
  assert.equal(addMonths("2026-11", -11), "2025-12");
});

test("dates invalides refusées, UTC stable", () => {
  assert.equal(dayIndex("2026-02-30"), null);
  assert.equal(dayIndex(null), null);
  assert.equal(dayIndex("2026-11-12")! - dayIndex("2026-11-11")!, 1);
});

test("vue agenda : jours avec événements, continués et ouverts", () => {
  const list = [ev("a", "2026-11-12", "2026-11-25"), ev("b", "2026-11-12", null), ev("c", "2026-11-05", "2026-11-05")];
  const a = buildAgenda("2026-11", list);
  assert.deepEqual(a.map((d) => d.iso), ["2026-11-05", "2026-11-12"]);
  assert.deepEqual(a[1].items.map((i) => i.event.id), ["b", "a"]); // l'ouvert (le plus long) d'abord
  const dec = buildAgenda("2026-12", list);
  assert.deepEqual(dec.map((d) => d.iso), ["2026-12-01"]); // seul l'ouvert continue
  assert.deepEqual(dec[0].items.map((i) => [i.event.id, i.continued]), [["b", true]]);
});

test("libellés de période accessibles", () => {
  assert.equal(rangeLabel(ev("a", "2026-11-12", "2026-11-25"), "fr"), "du 12 au 25 novembre 2026");
  assert.equal(rangeLabel(ev("a", "2026-11-12", "2026-11-12"), "fr"), "le 12 novembre 2026");
  assert.equal(rangeLabel(ev("a", "2026-11-12", null), "fr"), "à partir du 12 novembre 2026");
  assert.equal(rangeLabel(ev("a", "2026-11-28", "2026-12-12"), "fr"), "du 28 novembre au 12 décembre 2026");
  assert.equal(rangeLabel(ev("a", "2026-12-28", "2027-01-03"), "fr"), "du 28 décembre 2026 au 3 janvier 2027");
  assert.equal(rangeLabel(ev("a", null, null), "fr"), "date non communiquée");
});

test("roadmap, joueurs de lancement et portraits", () => {
  const list = [
    { type: "gacha", status: "confirmed", name: "Trial", players: ["Taiga Kagami (ZONE)"] },
    { type: "gacha", status: "theory", name: "GoM", players: ["Ryota Kise"] },
    { type: "annonce", status: "theory", name: "Ordre de sortie suppose des portails", players: ["Taiga Kagami (ZONE)", "Daiki Aomine (ZONE)"] },
  ];
  assert.equal(findRoadmap(list)?.name, "Ordre de sortie suppose des portails");
  assert.equal(findRoadmap(list.slice(0, 2)), undefined);
  assert.deepEqual([...launchPlayers(list)], ["Taiga Kagami (ZONE)"]);
  const av = new Set(["zone-taiga-kagami", "ryota-kise"]);
  assert.equal(portraitSlug("Taiga Kagami (ZONE)", null, av), "zone-taiga-kagami");
  assert.equal(portraitSlug("Daiki Aomine (ZONE)", null, av), null);
  assert.equal(portraitSlug("Ryota Kise", "ryota-kise", av), "ryota-kise");
});

test("contraste AA du texte blanc sur les barres pleines", () => {
  for (const [k, c] of Object.entries(TYPE_COLORS)) {
    assert.ok(contrast("#FFFFFF", c.solid) >= 4.5, `${k} blanc/solid`);
    assert.ok(contrast(c.ink, c.tint) >= 4.5, `${k} ink/tint`);
  }
});
