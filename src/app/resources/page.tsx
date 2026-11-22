import type { Metadata } from "next";
import ResourceSimulator from "@/components/ResourceSimulator";

export const metadata: Metadata = { title: "Simulateur de ressources" };

export default function Page() {
  return <ResourceSimulator />;
}
