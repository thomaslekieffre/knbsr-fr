"use client";
import { useSearchParams } from "next/navigation";
import type { TierScope } from "@/lib/tierScope";
import TierListView, { type TierPlayer } from "./TierListView";

/** Lit `?patch=<id>` (liens de l'historique) et ouvre la vue sur ce patch ; la clé remet l'état à zéro si le paramètre change. */
export default function TierDetail({ players, scope }: { players: Record<string, TierPlayer>; scope: TierScope }) {
  const patch = useSearchParams().get("patch") ?? undefined;
  return <TierListView key={`${scope}:${patch ?? ""}`} players={players} scope={scope} initialPatchId={patch} />;
}
