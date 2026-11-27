"use client";
import Link from "next/link";
import { useTr } from "@/i18n";

type Item = { slug: string; name: string };
type Guide = { slug: string; fr: string; en: string };

/** Page « Plan du site » (RGAA 12.3) : tous les chemins du site, dans l'ordre du menu. */
export default function SitemapView({ players, guides, scopes }: { players: Item[]; guides: Guide[]; scopes: { slug: string; label: string }[] }) {
  const tr = useTr();
  const link = "font-bold text-blue-deep underline";
  return (
    <div className="panel">
      <div className="panel-head"><h2 className="m-0 text-xl font-black italic">{tr("Toutes les pages", "All pages")}</h2></div>
      <ul className="m-0 flex list-none flex-col gap-4 p-5 sm:p-[22px]">
        <li><Link href="/" className={link}>{tr("Accueil", "Home")}</Link></li>
        <li>
          <Link href="/players" className={link}>{tr("Joueurs", "Players")}</Link>
          <ul className="m-0 mt-2 grid list-none gap-x-6 gap-y-1 p-0 pl-4 sm:grid-cols-2 lg:grid-cols-3">
            {players.map((p) => <li key={p.slug}><Link href={`/players/${p.slug}`} className={link}>{p.name}</Link></li>)}
          </ul>
        </li>
        <li>
          <Link href="/tier-list" className={link}>Tier list</Link>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-6 gap-y-1 p-0 pl-4">
            {scopes.map((s) => <li key={s.slug}><Link href={`/tier-list/${s.slug}`} className={link}>{s.label === "global" ? tr("Globale", "Global") : `${tr("Poste", "Position")} ${s.label}`}</Link></li>)}
            <li><Link href="/tier-list/creer" className={link}>{tr("Créer ma tier list", "Create my tier list")}</Link></li>
          </ul>
        </li>
        <li><Link href="/events" className={link}>{tr("Événements", "Events")}</Link></li>
        <li>
          <Link href="/guides" className={link}>Guides</Link>
          <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 pl-4">
            {guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`} className={link}>{tr(g.fr, g.en)}</Link></li>)}
          </ul>
        </li>
        <li><Link href="/codes" className={link}>{tr("Codes cadeau", "Gift codes")}</Link></li>
        <li>
          <Link href="/outils" className={link}>{tr("Outils", "Tools")}</Link>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-6 gap-y-1 p-0 pl-4">
            <li><Link href="/outils/comparateur" className={link}>{tr("Comparateur de joueurs", "Player comparison")}</Link></li>
            <li><Link href="/outils/pity" className={link}>{tr("Calculateur de pity", "Pity calculator")}</Link></li>
          </ul>
        </li>
        <li><Link href="/recherche" className={link}>{tr("Recherche", "Search")}</Link></li>
        <li><Link href="/sources" className={link}>{tr("Sources & crédits", "Sources & credits")}</Link></li>
        <li><Link href="/accessibilite" className={link}>{tr("Accessibilité", "Accessibility")}</Link></li>
        <li><Link href="/mentions-legales" className={link}>{tr("Mentions légales", "Legal notice")}</Link></li>
      </ul>
    </div>
  );
}
