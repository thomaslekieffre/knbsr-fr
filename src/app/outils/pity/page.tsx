import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import PityCalc from "@/components/tools/PityCalc";

export const metadata: Metadata = {
  title: "Calculateur de pity",
  description: "Combien de tirages et de gemmes pour atteindre la garantie d'une bannière dans Kuroko's Basketball: Street Rivals.",
  alternates: { canonical: "/outils/pity" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["OUTILS", "TOOLS"]} title={["Calculateur de pity", "Pity calculator"]} backHref="/outils" />
      <PityCalc />
    </>
  );
}
