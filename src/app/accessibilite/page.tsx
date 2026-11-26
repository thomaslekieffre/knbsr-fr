import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import AccessibilityView from "@/components/AccessibilityView";

export const metadata: Metadata = {
  title: "Accessibilité",
  description: "Déclaration d'accessibilité de Kuroko's Global Guide : état de conformité au RGAA, contenus non accessibles, moyen de signaler un défaut.",
  alternates: { canonical: "/accessibilite" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["ACCESSIBILITÉ", "ACCESSIBILITY"]} title={["Accessibilité : partiellement conforme", "Accessibility: partially compliant"]} />
      <AccessibilityView />
    </>
  );
}
