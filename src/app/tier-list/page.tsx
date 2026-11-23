import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import TierListView, { type TierPlayer } from "@/components/tier/TierListView";
import { players } from "@/lib/data";
import { latestPatch } from "@/lib/tierlists";

export const metadata: Metadata = {
  title: "Tier list",
  description: "Tier list par poste de Kuroko's Basketball: Street Rivals, versionnée à chaque patch, avec justification et source pour chaque placement.",
  alternates: { canonical: "/tier-list" },
  openGraph: { title: "Tier list · Kuroko's Global Guide" },
};

export default function Page() {
  const map: Record<string, TierPlayer> = Object.fromEntries(
    players.map((p) => [p.slug, { slug: p.slug, name: p.name, school: p.school, position: p.position, hasPortrait: p.hasPortrait }]),
  );
  const last = latestPatch();
  return (
    <>
      <TrTitleBar kicker={["TIER LIST", "TIER LIST"]} title={[last ? `Classement par poste · ${last.patch.name}` : "Classement par poste", last ? `Ranking by position · ${last.patch.name}` : "Ranking by position"]} />
      <TierListView players={map} />
    </>
  );
}
