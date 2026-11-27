import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import Compare from "@/components/tools/Compare";
import { players } from "@/lib/data";

export const metadata: Metadata = {
  title: "Comparateur de joueurs",
  description: "Compare deux joueurs de Kuroko's Basketball: Street Rivals : barres de stats, compétences, liens et skins côte à côte.",
  alternates: { canonical: "/outils/comparateur" },
};

export default function Page() {
  const list = players.map((p) => ({ slug: p.slug, name: p.name, position: p.position, school: p.school ?? null, title: p.title ?? null, bars: p.statsBars ?? {}, skills: p.skills.map((s) => s.name), bonds: p.bonds.map((b) => b.name), skins: (p.skins ?? []).length, hasPortrait: !!p.hasPortrait }));
  return (
    <>
      <TrTitleBar kicker={["OUTILS", "TOOLS"]} title={["Comparateur de joueurs", "Player comparison"]} backHref="/outils" />
      <Compare players={list} />
    </>
  );
}
