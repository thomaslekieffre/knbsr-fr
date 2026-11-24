import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import SharedView from "@/components/tier/SharedView";
import { tierPlayerMap } from "@/lib/data";

// Page de lecture d'une liste encodée dans le fragment d'URL : non indexée (le contenu dépend du lien).
export const metadata: Metadata = {
  title: "Tier list partagée",
  description: "Tier list de Kuroko's Basketball: Street Rivals partagée par lien.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/tier-list/partage" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar backHref="/tier-list" kicker={["TIER LISTS", "TIER LISTS"]} title={["Tier list partagée", "Shared tier list"]} />
      <SharedView players={tierPlayerMap()} />
    </>
  );
}
