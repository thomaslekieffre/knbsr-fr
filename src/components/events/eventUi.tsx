"use client";
import { useLang, useT, useTr } from "@/i18n";
import { Badge } from "@/components/ui";
import type { GameEvent } from "@/lib/types";

const TYPE_LABEL: Record<string, [string, string]> = {
  gacha: ["Gacha", "Gacha"],
  collab: ["Collab", "Collab"],
  anniversaire: ["Anniversaire", "Anniversary"],
  event: ["Événement", "Event"],
  patch: ["Mise à jour", "Update"],
  player: ["Nouveau joueur", "New player"],
  annonce: ["Annonce", "Announcement"],
};
export function useEventLabels() {
  const tr = useTr();
  const t = useT();
  const { lang } = useLang();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  return {
    locale,
    type: (k: string) => (TYPE_LABEL[k] ? tr(...TYPE_LABEL[k]) : k.charAt(0).toUpperCase() + k.slice(1)),
    date: (d: string | null) => (d ? new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : t("common.soon")),
    month: (k: string) => new Date(k + "-01T00:00:00").toLocaleDateString(locale, { month: "long" }),
    range: (e: GameEvent) => {
      const f = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
      const base = e.start ? (e.end ? `${f(e.start)} → ${f(e.end)}` : f(e.start)) : t("common.soon");
      return e.start && e.indicative ? `${base} (${tr("date indicative", "indicative date")})` : base;
    },
  };
}
export const typeKeys = (events: GameEvent[]) => [...new Set(events.map((e) => e.type))].sort();

export function StatusBadge({ status }: { status: GameEvent["status"] }) {
  const t = useT();
  return status === "confirmed" ? <Badge tone="ok">✓ {t("common.confirmed")}</Badge> : <Badge tone="warn">? {t("common.theory")}</Badge>;
}
