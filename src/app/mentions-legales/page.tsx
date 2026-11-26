import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import LegalView from "@/components/LegalView";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales de Kuroko's Global Guide : éditeur, hébergement, propriété intellectuelle, données personnelles, cookies.",
  alternates: { canonical: "/mentions-legales" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["MENTIONS LÉGALES", "LEGAL NOTICE"]} title={["Mentions légales", "Legal notice"]} />
      <LegalView />
    </>
  );
}
