import { events, guides, players } from "@/lib/data";

export type SearchItem = { kind: "player" | "guide" | "event"; href: string; fr: string; en: string; sub: string; hay: string };

/** Index de recherche (joueurs, guides, événements) : construit côté serveur, filtré côté navigateur. */
export function buildSearchItems(): SearchItem[] {
  return [
    ...players.map((p) => ({ kind: "player" as const, href: `/players/${p.slug}`, fr: p.name, en: p.name, sub: [p.position, p.school].filter(Boolean).join(" · "), hay: [p.name, p.school, p.title, p.position, ...p.tags, ...p.skills.map((s) => s.name)].filter(Boolean).join(" ") })),
    ...guides.map((g) => ({ kind: "guide" as const, href: `/guides/${g.slug}`, fr: g.fr.title, en: g.en.title, sub: g.fr.summary, hay: `${g.fr.title} ${g.en.title} ${g.fr.summary} ${g.en.summary}` })),
    ...events.map((e) => ({ kind: "event" as const, href: `/events/${e.id}`, fr: e.name, en: e.name, sub: e.start ? e.start + (e.end ? ` → ${e.end}` : "") : "", hay: e.name })),
  ];
}
