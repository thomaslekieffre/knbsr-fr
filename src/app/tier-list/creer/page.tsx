import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import Creator from "@/components/tier/Creator";
import { tierPlayerMap } from "@/lib/data";

export const metadata: Metadata = {
  title: "Créer ma tier list",
  description: "Compose ta propre tier list de Kuroko's Basketball: Street Rivals (globale ou par poste) par glisser-déposer, au clavier ou au toucher, enregistrée dans ton navigateur.",
  alternates: { canonical: "/tier-list/creer" },
  openGraph: { title: "Créer ma tier list · Kuroko's Global Guide" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar backHref="/tier-list" kicker={["TIER LISTS", "TIER LISTS"]} title={["Créer ma tier list", "Create my tier list"]} />
      <Creator players={tierPlayerMap()} />
    </>
  );
}
