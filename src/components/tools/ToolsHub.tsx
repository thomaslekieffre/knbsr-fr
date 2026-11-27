"use client";
import Link from "next/link";
import { useTr } from "@/i18n";

export default function ToolsHub() {
  const tr = useTr();
  const items = [
    { href: "/outils/comparateur", t: tr("Comparateur de joueurs", "Player comparison"), d: tr("Deux joueurs côte à côte : stats, compétences, liens.", "Two players side by side: stats, skills, bonds.") },
    { href: "/outils/pity", t: tr("Calculateur de pity", "Pity calculator"), d: tr("Combien de tirages et de gemmes pour la garantie ?", "How many pulls and gems for the guarantee?") },
    { href: "/recherche", t: tr("Recherche", "Search"), d: tr("Un joueur, un guide ou un événement.", "A player, a guide or an event.") },
  ];
  return (
    <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="card panel flex h-full flex-col gap-2 p-5">
            <span className="text-xl font-black">{i.t}</span>
            <span className="text-sm leading-relaxed text-muted">{i.d}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
