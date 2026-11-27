import type { MetadataRoute } from "next";
import { events, guides, players } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { SCOPES, scopeSlug } from "@/lib/tierScope";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fixed = ["", "/players", "/tier-list", ...SCOPES.map((s) => `/tier-list/${scopeSlug(s)}`), "/tier-list/creer", "/events", "/guides", "/codes", "/outils", "/outils/comparateur", "/outils/pity", "/recherche", "/sources", "/plan-du-site", "/accessibilite", "/mentions-legales"].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now }));
  return [
    ...fixed,
    ...players.map((p) => ({ url: `${SITE_URL}/players/${p.slug}`, lastModified: now })),
    ...events.map((e) => ({ url: `${SITE_URL}/events/${e.id}`, lastModified: now })),
    ...guides.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: new Date(g.updated) })),
  ];
}
