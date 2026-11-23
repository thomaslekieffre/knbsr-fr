import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import GuidesView from "@/components/guides/GuidesView";
import { guides } from "@/lib/data";

export const metadata: Metadata = {
  title: "Guides",
  description: "Guides de Kuroko's Basketball: Street Rivals : bases, attaque, défense, progression et systèmes, sourcés sur les données relevées en jeu.",
  alternates: { canonical: "/guides" },
  openGraph: { title: "Guides · Kuroko's Global Guide" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["GUIDES", "GUIDES"]} title={[`${guides.length} guides · bases, systèmes, progression`, `${guides.length} guides · basics, systems, progression`]} />
      <GuidesView guides={guides} />
    </>
  );
}
