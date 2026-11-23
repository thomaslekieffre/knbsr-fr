import type { Metadata } from "next";
import CountTitle from "@/components/players/CountTitle";
import PlayerCatalog from "@/components/players/PlayerCatalog";
import { players, schools } from "@/lib/data";
import { toCard } from "@/lib/cards";

export const metadata: Metadata = {
  title: "Personnages",
  description: `Catalogue des ${players.length} personnages de Kuroko's Basketball: Street Rivals : filtres par poste, école et rang, recherche.`,
  openGraph: { title: "Personnages · Kuroba Builder", images: ["/portraits/taiga-kagami.jpg"] },
  alternates: { canonical: "/players" },
};

export default function Page() {
  return (
    <>
      <CountTitle n={players.length} />
      <PlayerCatalog players={players.map(toCard)} schools={schools()} />
    </>
  );
}
