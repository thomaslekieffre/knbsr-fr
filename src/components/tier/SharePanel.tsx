"use client";
import type { LocalTierlist } from "@/lib/userTierlist";
import type { TierPlayer } from "./parts";

export function SharePanel({ list, players }: { list: LocalTierlist; players: Record<string, TierPlayer> }) {
  void list; void players;
  return null;
}
