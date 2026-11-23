import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import SourcesView from "@/components/sources/SourcesView";
import { events } from "@/lib/data";

export const metadata: Metadata = {
  title: "Sources & crédits",
  description: "D'où viennent les données de Kuroko's Global Guide, leurs limites, et la mention sur les visuels (captures du jeu, site de fans, retrait sur demande).",
  alternates: { canonical: "/sources" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["SOURCES", "SOURCES"]} title={["Sources & crédits", "Sources & credits"]} />
      <SourcesView events={events} />
    </>
  );
}
