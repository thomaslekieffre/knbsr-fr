import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import ToolsHub from "@/components/tools/ToolsHub";

export const metadata: Metadata = {
  title: "Outils",
  description: "Comparateur de joueurs et calculateur de pity pour Kuroko's Basketball: Street Rivals.",
  alternates: { canonical: "/outils" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["OUTILS", "TOOLS"]} title={["Outils pour mieux jouer", "Tools to play better"]} />
      <ToolsHub />
    </>
  );
}
