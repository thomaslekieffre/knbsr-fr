/**
 * Logique du calendrier d'événements : pure, sans dépendance, tout en UTC
 * (aucun décalage de fuseau). Aucun import : le module est testable par `node --test`.
 */

export type CalEvent = { id: string; start: string | null; end: string | null; indicative?: boolean };

const DAY = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;

/** Index de jour (jours depuis 1970-01-01 UTC) d'une date ISO `YYYY-MM-DD`, ou null si invalide. */
export function dayIndex(iso: string | null | undefined): number | null {
  const m = iso ? ISO.exec(iso) : null;
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return Math.round(t / DAY);
}

export const isoOfIndex = (i: number): string => new Date(i * DAY).toISOString().slice(0, 10);

export const isMonthKey = (k: string | null | undefined): k is string => !!k && MONTH.test(k) && +k.slice(5, 7) >= 1 && +k.slice(5, 7) <= 12;
export const monthKeyOf = (iso: string): string => iso.slice(0, 7);

/** Décale une clé de mois `YYYY-MM` de n mois. */
export function addMonths(key: string, n: number): string {
  const total = +key.slice(0, 4) * 12 + (+key.slice(5, 7) - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}
export const compareMonths = (a: string, b: string): number => a.localeCompare(b);

/** Index du premier jour du mois. */
const monthStartIndex = (key: string): number => Math.round(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, 1) / DAY);
/** Index du dernier jour du mois. */
const monthEndIndex = (key: string): number => monthStartIndex(addMonths(key, 1)) - 1;
/** Lundi = 0 … dimanche = 6. */
const weekdayOf = (idx: number): number => (new Date(idx * DAY).getUTCDay() + 6) % 7;

/**
 * Plage de mois navigable, dérivée des données : du mois du plus ancien événement daté au
 * mois du dernier événement daté (début ou fin) + 1 mois. Null s'il n'y a aucun événement daté.
 */
export function monthRange(events: CalEvent[]): { first: string; last: string } | null {
  const days: number[] = [];
  for (const e of events) for (const d of [e.start, e.end]) { const i = dayIndex(d); if (i !== null) days.push(i); }
  if (!days.length) return null;
  const starts = events.map((e) => dayIndex(e.start)).filter((i): i is number => i !== null);
  const first = isoOfIndex(Math.min(...(starts.length ? starts : days)));
  const last = isoOfIndex(Math.max(...days));
  return { first: monthKeyOf(first), last: addMonths(monthKeyOf(last), 1) };
}

export const clampMonth = (key: string, r: { first: string; last: string }): string => (key < r.first ? r.first : key > r.last ? r.last : key);

/** Mois affiché par défaut : le mois courant s'il est dans la plage, sinon le premier mois. */
export function defaultMonth(r: { first: string; last: string }, todayIso: string | null): string {
  const cur = todayIso && dayIndex(todayIso) !== null ? monthKeyOf(todayIso) : null;
  return cur && cur >= r.first && cur <= r.last ? cur : r.first;
}

export type CalDay = { iso: string; day: number; inMonth: boolean; weekend: boolean; index: number };
export type CalBar<E extends CalEvent> = {
  event: E;
  /** Colonne de départ (0 = lundi) et nombre de colonnes dans cette semaine. */
  col: number;
  span: number;
  lane: number;
  /** La barre continue avant / après cette semaine. */
  before: boolean;
  after: boolean;
};
export type CalWeek<E extends CalEvent> = { days: CalDay[]; bars: CalBar<E>[]; lanes: number };

type Placed<E extends CalEvent> = { event: E; a: number; z: number; open: boolean };

/** Événements datés (début valide), triés : début, puis durée décroissante, puis id. Fin absente = un seul jour (le jour de début), jamais une barre étirée. */
export function placeEvents<E extends CalEvent>(events: E[]): Placed<E>[] {
  const out: Placed<E>[] = [];
  for (const event of events) {
    const a = dayIndex(event.start);
    if (a === null) continue;
    const e = dayIndex(event.end);
    const open = e === null;
    out.push({ event, a, z: open ? a : Math.max(e, a), open });
  }
  return out.sort((p, q) => p.a - q.a || q.z - q.a - (p.z - p.a) || p.event.id.localeCompare(q.event.id));
}

/** Semaines affichées pour un mois : du lundi précédant le 1er au dimanche suivant le dernier jour. */
export function buildMonth<E extends CalEvent>(key: string, events: E[]): CalWeek<E>[] {
  const mStart = monthStartIndex(key);
  const mEnd = monthEndIndex(key);
  const gridStart = mStart - weekdayOf(mStart);
  const gridEnd = mEnd + (6 - weekdayOf(mEnd));
  const placed = placeEvents(events);
  const weeks: CalWeek<E>[] = [];
  for (let lo = gridStart; lo <= gridEnd; lo += 7) {
    const hi = lo + 6;
    const lanes: number[] = []; // dernière colonne occupée par couloir
    const bars: CalBar<E>[] = [];
    for (const p of placed) {
      if (p.z < lo || p.a > hi) continue;
      const c0 = Math.max(p.a, lo) - lo;
      const c1 = Math.min(p.z, hi) - lo;
      let lane = 0;
      while (lanes[lane] !== undefined && lanes[lane] >= c0) lane++;
      lanes[lane] = c1;
      bars.push({ event: p.event, col: c0, span: c1 - c0 + 1, lane, before: p.a < lo, after: p.z > hi });
    }
    const days: CalDay[] = [];
    for (let i = 0; i < 7; i++) {
      const index = lo + i;
      days.push({ iso: isoOfIndex(index), day: new Date(index * DAY).getUTCDate(), inMonth: index >= mStart && index <= mEnd, weekend: i > 4, index });
    }
    weeks.push({ days, bars, lanes: lanes.length });
  }
  return weeks;
}

export type AgendaItem<E extends CalEvent> = { event: E; continued: boolean };
/**
 * Vue agenda (mobile) : les jours du mois ayant au moins un événement. Un événement est rangé à son jour de début ;
 * s'il a commencé avant le mois et couvre encore le mois, il figure au 1er (continued).
 */
export function buildAgenda<E extends CalEvent>(key: string, events: E[]): { iso: string; items: AgendaItem<E>[] }[] {
  const mStart = monthStartIndex(key);
  const mEnd = monthEndIndex(key);
  const byDay = new Map<number, AgendaItem<E>[]>();
  for (const p of placeEvents(events)) {
    if (p.a > mEnd || p.z < mStart) continue;
    const day = Math.max(p.a, mStart);
    byDay.set(day, [...(byDay.get(day) ?? []), { event: p.event, continued: p.a < mStart }]);
  }
  return [...byDay.entries()].sort((x, y) => x[0] - y[0]).map(([d, items]) => ({ iso: isoOfIndex(d), items }));
}

export type DatedSplit<E extends CalEvent> = { dated: E[]; undated: E[] };
/** Sépare les événements datés (début valide) des autres (sans début : « sans date précise »). */
export function splitDated<E extends CalEvent>(events: E[]): DatedSplit<E> {
  const dated: E[] = [];
  const undated: E[] = [];
  for (const e of events) (dayIndex(e.start) !== null ? dated : undated).push(e);
  return { dated, undated };
}

/** Durée inclusive en jours, ou null si fin absente. */
export function durationDays(e: CalEvent): number | null {
  const a = dayIndex(e.start);
  const z = dayIndex(e.end);
  return a === null || z === null ? null : Math.max(z, a) - a + 1;
}

const FMT_CACHE = new Map<string, Intl.DateTimeFormat>();
function fmt(locale: string, o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = locale + JSON.stringify(o);
  let f = FMT_CACHE.get(k);
  if (!f) FMT_CACHE.set(k, (f = new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" })));
  return f;
}
const at = (iso: string) => new Date(dayIndex(iso)! * DAY);

export const monthLabel = (key: string, locale: string): string => fmt(locale, { month: "long", year: "numeric" }).format(at(`${key}-01`));
export const weekdayLabels = (locale: string, style: "short" | "long" = "short"): string[] =>
  Array.from({ length: 7 }, (_, i) => fmt(locale, { weekday: style }).format(new Date((4 + i) * DAY))); // 1970-01-05 = lundi
export const shortDate = (iso: string, locale: string): string => fmt(locale, { day: "numeric", month: "short", year: "numeric" }).format(at(iso));

/** Libellé complet pour lecteur d'écran : « du 12 au 25 novembre 2026 », « le 12 novembre 2026 », « à partir du … ». */
export function rangeLabel(e: CalEvent, lang: "fr" | "en"): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  if (dayIndex(e.start) === null) return lang === "fr" ? "date non communiquée" : "date not announced";
  const full = (iso: string) => fmt(locale, { day: "numeric", month: "long", year: "numeric" }).format(at(iso));
  const s = e.start!;
  const z = dayIndex(e.end) === null ? null : e.end!;
  if (e.indicative) return lang === "fr" ? `date indicative : vers le ${full(s)}, théorie` : `indicative date: around ${full(s)}, theory`;
  if (z === null) return lang === "fr" ? `à partir du ${full(s)}` : `from ${full(s)}`;
  if (dayIndex(z)! <= dayIndex(s)!) return lang === "fr" ? `le ${full(s)}` : `on ${full(s)}`;
  const sameYear = s.slice(0, 4) === z.slice(0, 4);
  const sameMonth = sameYear && s.slice(5, 7) === z.slice(5, 7);
  const dm = (iso: string) => fmt(locale, { day: "numeric", month: "long" }).format(at(iso));
  const d = (iso: string) => fmt(locale, { day: "numeric" }).format(at(iso));
  if (sameMonth) return lang === "fr" ? `du ${d(s)} au ${full(z)}` : `${d(s)} to ${full(z)}`;
  if (sameYear) return lang === "fr" ? `du ${dm(s)} au ${full(z)}` : `${dm(s)} to ${full(z)}`;
  return lang === "fr" ? `du ${full(s)} au ${full(z)}` : `${full(s)} to ${full(z)}`;
}

/* ---------- Roadmap et portraits ---------- */

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** L'annonce « Ordre de sortie supposé » des données (type annonce, nom contenant « ordre de sortie »), sinon undefined. */
export function findRoadmap<E extends { type: string; name: string; players: string[] }>(events: E[]): E | undefined {
  return events.find((e) => e.type === "annonce" && norm(e.name).includes("ordre de sortie") && e.players.length > 0);
}

/** Joueurs des portails de lancement confirmés : joueurs des événements gacha au statut confirmé. */
export function launchPlayers<E extends { type: string; status: string; players: string[] }>(events: E[]): Set<string> {
  const s = new Set<string>();
  for (const e of events) if (e.type === "gacha" && e.status === "confirmed") for (const p of e.players) s.add(p);
  return s;
}

/** Slug de portrait : le slug connu si présent, sinon « Nom (Variante) » → « variante-nom » s'il existe parmi les portraits. */
export function portraitSlug(name: string, slug: string | null, available: ReadonlySet<string>): string | null {
  if (slug && available.has(slug)) return slug;
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(name);
  const slugify = (s: string) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const cand = m ? `${slugify(m[2])}-${slugify(m[1])}` : slugify(name);
  return available.has(cand) ? cand : null;
}

/* ---------- Couleurs (blanc sur barre pleine ≥ 4.5:1) ---------- */

export const TYPE_COLORS: Record<string, { solid: string; tint: string; ink: string }> = {
  gacha: { solid: "#B35000", tint: "#FFF1E3", ink: "#8A3F00" },
  event: { solid: "#1E62D0", tint: "#E6F0FF", ink: "#1B4FA8" },
  annonce: { solid: "#7A35C8", tint: "#F2E8FD", ink: "#5B2A99" },
  other: { solid: "#0F766E", tint: "#E3F6F3", ink: "#0B5650" },
};
export const colorsOf = (type: string) => TYPE_COLORS[type] ?? TYPE_COLORS.other;

/** Contraste WCAG entre deux couleurs #RRGGBB. */
export function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
