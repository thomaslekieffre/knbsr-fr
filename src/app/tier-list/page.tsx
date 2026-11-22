import type { Metadata } from "next";
import TierListView from "@/components/TierListView";

export const metadata: Metadata = { title: "Tier list" };

export default function Page() {
  return <TierListView />;
}
