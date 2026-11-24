import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import CodesView from "@/components/codes/CodesView";
import { codes } from "@/lib/data";

export const metadata: Metadata = {
  title: "Codes cadeau",
  description: "Codes cadeau de Kuroko's Basketball: Street Rivals : lesquels sont encore actifs, périmés, et la date de fin des codes à durée limitée.",
  alternates: { canonical: "/codes" },
  openGraph: { title: "Codes cadeau · Kuroko's Global Guide" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["CODES", "CODES"]} title={["Codes cadeau · actifs et périmés", "Gift codes · active and expired"]} />
      <CodesView codes={codes} />
    </>
  );
}
