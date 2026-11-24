/**
 * Regroupement de la vue Liste des événements : Réalisés, En cours, À venir, Théorie, Sans date précise.
 * Logique pure : « aujourd'hui » (ISO `YYYY-MM-DD`, UTC, jour entier) est toujours passé en paramètre.
 */
import { dayIndex } from "./calendar.ts";

export type GroupEvent = { id: string; name: string; start: string | null; end: string | null; status: "confirmed" | "theory" };
export type GroupKey = "done" | "ongoing" | "upcoming" | "theory" | "undated";
export const GROUP_ORDER: GroupKey[] = ["done", "ongoing", "upcoming", "theory", "undated"];

/** Section d'un événement : théorie d'abord (quelle que soit sa date), puis confirmés par rapport à `today`. */
export function groupOf(e: GroupEvent, today: string): GroupKey {
  if (e.status !== "confirmed") return "theory";
  const a = dayIndex(e.start);
  const t = dayIndex(today);
  if (a === null || t === null) return "undated";
  const z = dayIndex(e.end);
  if (z !== null && Math.max(z, a) < t) return "done";
  if (a > t) return "upcoming";
  return "ongoing"; // période incluant aujourd'hui, ou sans fin connue depuis son début
}

const byStartThenName = (p: GroupEvent, q: GroupEvent): number => {
  const a = dayIndex(p.start);
  const b = dayIndex(q.start);
  if (a !== b) return a === null ? 1 : b === null ? -1 : a - b;
  return p.name.localeCompare(q.name, "fr");
};

/** Sections non vides, dans l'ordre Réalisés → En cours → À venir → Théorie → Sans date précise, chacune en ordre chronologique croissant. */
export function groupEvents<E extends GroupEvent>(events: E[], today: string): { key: GroupKey; events: E[] }[] {
  const by = new Map<GroupKey, E[]>();
  for (const e of events) { const k = groupOf(e, today); by.set(k, [...(by.get(k) ?? []), e]); }
  return GROUP_ORDER.filter((k) => by.has(k)).map((key) => ({ key, events: (by.get(key) ?? []).sort(byStartThenName) }));
}
