"use client";
import { useTr } from "@/i18n";

const LABELS: Record<string, [string, string]> = {
  physical_ability: ["Physique", "Physical"],
  special_ability: ["Capacité spéciale", "Special ability"],
  spirit: ["Mental", "Spirit"],
  stamina: ["Endurance", "Stamina"],
  technique: ["Technique", "Technique"],
};

/** Barres à segments (échelle du jeu : /5). Aucune valeur chiffrée n'est inventée. */
export default function StatBars({ bars, max = 5 }: { bars?: Record<string, number>; max?: number }) {
  const tr = useTr();
  if (!bars) return <p className="text-sm text-muted">{tr("à venir", "coming soon")}</p>;
  return (
    <dl className="grid gap-2">
      {Object.entries(bars).map(([k, v]) => {
        const [fr, en] = LABELS[k] ?? [k, k];
        return (
          <div key={k} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-2 text-sm">
            <dt>{tr(fr, en)}</dt>
            <dd className="flex gap-1" role="img" aria-label={`${v}/${max}`}>
              {Array.from({ length: max }, (_, i) => (
                <span key={i} className={`h-2.5 flex-1 rounded-sm ${i < v ? "bg-accent" : "bg-surface-2"}`} />
              ))}
            </dd>
            <dd className="w-8 text-right tabular-nums text-muted">{v}/{max}</dd>
          </div>
        );
      })}
    </dl>
  );
}
