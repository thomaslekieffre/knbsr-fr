import type { Metadata } from "next";
import TipsView from "@/components/TipsView";

export const metadata: Metadata = { title: "Conseils" };

export default function Page() {
  return <TipsView />;
}
