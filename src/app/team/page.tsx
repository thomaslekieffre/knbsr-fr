import type { Metadata } from "next";
import { Suspense } from "react";
import TeamBuilder from "@/components/TeamBuilder";

export const metadata: Metadata = { title: "Team builder" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TeamBuilder />
    </Suspense>
  );
}
