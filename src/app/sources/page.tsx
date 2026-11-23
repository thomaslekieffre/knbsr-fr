import type { Metadata } from "next";
import SourcesView from "@/components/SourcesView";

export const metadata: Metadata = { title: "Sources & crédits" };

export default function Page() {
  return <SourcesView />;
}
