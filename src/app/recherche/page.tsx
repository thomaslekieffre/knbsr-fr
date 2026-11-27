import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import SearchView from "@/components/search/SearchView";
import { buildSearchItems } from "@/lib/searchItems";

export const metadata: Metadata = {
  title: "Recherche",
  description: "Trouver un joueur, un guide ou un événement de Kuroko's Basketball: Street Rivals.",
  alternates: { canonical: "/recherche" },
};

export default function Page() {
  const items = buildSearchItems();
  return (
    <>
      <TrTitleBar kicker={["RECHERCHE", "SEARCH"]} title={["Chercher sur le site", "Search the site"]} />
      <SearchView items={items} />
    </>
  );
}
