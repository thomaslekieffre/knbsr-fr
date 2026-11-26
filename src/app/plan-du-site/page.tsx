import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import SitemapView from "@/components/SitemapView";
import { guides, players } from "@/lib/data";
import { SCOPES, scopeSlug } from "@/lib/tierScope";

export const metadata: Metadata = {
  title: "Plan du site",
  description: "Toutes les pages de Kuroko's Global Guide : joueurs, tier lists, événements, guides, codes cadeau, sources, accessibilité.",
  alternates: { canonical: "/plan-du-site" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["PLAN DU SITE", "SITE MAP"]} title={["Plan du site", "Site map"]} />
      <SitemapView
        players={players.map((p) => ({ slug: p.slug, name: p.name }))}
        guides={guides.map((g) => ({ slug: g.slug, fr: g.fr.title, en: g.en.title }))}
        scopes={SCOPES.map((s) => ({ slug: scopeSlug(s), label: String(s) }))}
      />
    </>
  );
}
