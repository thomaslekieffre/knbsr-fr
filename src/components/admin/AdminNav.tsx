"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Tableau de bord"],
  ["/admin/evenements", "Événements"],
  ["/admin/codes", "Codes"],
  ["/admin/tier-lists", "Tier lists"],
  ["/admin/joueurs", "Joueurs"],
  ["/admin/guides", "Guides"],
  ["/admin/fichiers", "Fichiers JSON"],
] as const;

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Navigation de l'admin" className="flex flex-wrap items-center gap-2">
      {LINKS.map(([href, label]) => {
        const current = href === "/admin" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} className="pill !min-h-[44px] !px-4" aria-current={current ? "true" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
