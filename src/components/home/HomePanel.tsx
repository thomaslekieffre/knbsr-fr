import Link from "next/link";
import type { ReactNode } from "react";

/** Carte de l'accueil : bandeau dégradé (h2 + lien d'action « Texte → » hors du titre) puis contenu. */
export default function HomePanel({ id, title, href, linkLabel, children }: { id: string; title: string; href: string; linkLabel: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-h`} className="panel">
      <div className="panel-head">
        <h2 id={`${id}-h`} className="m-0 text-[length:inherit] font-[inherit]">{title}</h2>
        <Link href={href} className="text-[15px] font-extrabold not-italic underline-offset-4 hover:underline focus-visible:underline">
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      </div>
      {children}
    </section>
  );
}
