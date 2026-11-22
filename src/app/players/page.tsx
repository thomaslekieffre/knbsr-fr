import type { Metadata } from "next";
import PlayerCatalog from "@/components/PlayerCatalog";

export const metadata: Metadata = { title: "Personnages" };

export default function Page() {
  return <PlayerCatalog />;
}
