import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TrTitleBar } from "@/components/TitleBar";
import TierDetail from "@/components/tier/TierDetail";
import { tierPlayerMap } from "@/lib/data";
import { patches } from "@/lib/tierlists";
import { ROUTE_SCOPES, hasEntries, scopeFromSlug, scopeSlug } from "@/lib/tierScope";

export const dynamicParams = false;

/** global + 5 postes toujours ; « inconnu » seulement si un patch contient des joueurs au poste inconnu. */
export function generateStaticParams() {
  return ROUTE_SCOPES.filter((s) => s !== "?" || patches.some((p) => hasEntries(p, "?"))).map((s) => ({ poste: scopeSlug(s) }));
}

export async function generateMetadata({ params }: { params: Promise<{ poste: string }> }): Promise<Metadata> {
  const scope = scopeFromSlug((await params).poste);
  if (!scope) return {};
  const name = scope === "global" ? "Tier list globale" : scope === "?" ? "Tier list, poste inconnu" : `Tier list ${scope}`;
  return {
    title: name,
    description: scope === "global"
      ? "Tier list globale de Kuroko's Basketball: Street Rivals (tous postes confondus), versionnée à chaque patch."
      : `Tier list du poste ${scope} de Kuroko's Basketball: Street Rivals, versionnée à chaque patch, avec justification et source.`,
    alternates: { canonical: `/tier-list/${scopeSlug(scope)}` },
    openGraph: { title: `${name} · Kuroko's Global Guide` },
  };
}

export default async function Page({ params }: { params: Promise<{ poste: string }> }) {
  const scope = scopeFromSlug((await params).poste);
  if (!scope) notFound();
  const last = patches[patches.length - 1];
  const g = scope === "global";
  return (
    <>
      <TrTitleBar
        backHref="/tier-list"
        kicker={["TIER LIST", "TIER LIST"]}
        title={[
          `${g ? "Globale" : scope === "?" ? "Poste inconnu" : `Poste ${scope}`}${last ? ` · ${last.patch.name}` : ""}`,
          `${g ? "Global" : scope === "?" ? "Unknown position" : `Position ${scope}`}${last ? ` · ${last.patch.name}` : ""}`,
        ]}
      />
      <Suspense fallback={null}>
        <TierDetail players={tierPlayerMap()} scope={scope} />
      </Suspense>
    </>
  );
}
