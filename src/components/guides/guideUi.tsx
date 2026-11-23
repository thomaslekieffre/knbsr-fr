"use client";
import { useTr } from "@/i18n";
import type { GuideCategory } from "@/lib/types";

const CAT: Record<GuideCategory, [string, string]> = {
  bases: ["Bases", "Basics"], attaque: ["Attaque", "Offense"], defense: ["Défense", "Defense"], progression: ["Progression", "Progression"], systemes: ["Systèmes", "Systems"],
};
export function useCat() {
  const tr = useTr();
  return (c: GuideCategory) => tr(...CAT[c]);
}
