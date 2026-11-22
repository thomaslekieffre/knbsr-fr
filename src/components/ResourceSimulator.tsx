"use client";
import { useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import raw from "@/data/resources.json";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { Badge, Card, Notice, PageHeader } from "./ui";

type Kind = "per_day" | "per_week" | "per_month" | "per_event";
type Source = { id: string; label_fr: string; label_en: string; kind: Kind; amount: number | null; note?: string };
const cfg = raw as unknown as { sources: Source[]; example_amounts: Record<string, number> };

type State = { enabled: Record<string, boolean>; amounts: Record<string, string>; events: string; current: string; target: string; example: boolean };
const INIT: State = { enabled: {}, amounts: {}, events: "0", current: "0", target: "", example: false };
const inputCls = "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm";
const num = (s: string | undefined) => { const n = parseFloat(s ?? ""); return Number.isFinite(n) && n >= 0 ? n : null; };

export default function ResourceSimulator() {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const [st, setSt] = useLocalStorage<State>("kuroba.resources", INIT);
  const [now] = useState(() => Date.now());
  const patch = (p: Partial<State>) => setSt({ ...st, ...p });

  const amountOf = (s: Source) => num(st.amounts[s.id]) ?? (st.example ? cfg.example_amounts[s.id] ?? null : s.amount);
  const days = st.target ? Math.max(0, Math.ceil((new Date(st.target + "T23:59:59").getTime() - now) / 86400000)) : null;

  function income(s: Source): number | null {
    const a = amountOf(s);
    if (a == null || days == null) return null;
    switch (s.kind) {
      case "per_day": return a * days;
      case "per_week": return a * Math.floor(days / 7);
      case "per_month": return a * Math.floor(days / 30);
      case "per_event": return a * (num(st.events) ?? 0);
    }
  }
  const rows = cfg.sources.map((s) => ({ s, on: !!st.enabled[s.id], v: income(s) }));
  const unknown = rows.filter((r) => r.on && r.v == null && days != null);
  const total = rows.filter((r) => r.on && r.v != null).reduce((a, r) => a + (r.v ?? 0), 0);
  const kindLabel: Record<Kind, [string, string]> = { per_day: ["/ jour", "/ day"], per_week: ["/ semaine (7 j)", "/ week (7 d)"], per_month: ["/ mois (30 j)", "/ month (30 d)"], per_event: ["/ événement", "/ event"] };

  return (
    <>
      <PageHeader title={t("nav.resources")} lead={tr("Choisis une date cible et tes sources de revenu : le simulateur projette le total. Aucun chiffre du jeu n'est fourni par défaut.", "Pick a target date and your income sources: the simulator projects the total. No in-game figure is provided by default.")} />
      <Notice tone="warn" title={tr("Valeurs à confirmer", "Values to be confirmed")}>
        {tr("Les montants viennent de src/data/resources.json (vides tant qu'ils ne sont pas confirmés). Tu peux saisir les tiens ci-dessous ; ils restent dans ton navigateur.", "Amounts come from src/data/resources.json (empty until confirmed). You can type your own below; they stay in your browser.")}
      </Notice>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">{tr("Date cible", "Target date")}
              <input type="date" value={st.target} onChange={(e) => patch({ target: e.target.value })} className={inputCls} />
            </label>
            <label className="grid gap-1 text-sm font-medium">{tr("Stock actuel", "Current stock")}
              <input type="number" min={0} inputMode="numeric" value={st.current} onChange={(e) => patch({ current: e.target.value })} className={inputCls} />
            </label>
          </div>
          {cfg.sources.map((s) => (
            <Card key={s.id}>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!st.enabled[s.id]} onChange={(e) => patch({ enabled: { ...st.enabled, [s.id]: e.target.checked } })} />
                {lang === "fr" ? s.label_fr : s.label_en}
                <span className="text-sm font-normal text-muted">{tr(...kindLabel[s.kind])}</span>
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">{tr("Montant", "Amount")} {st.example && s.amount == null && !st.amounts[s.id] && <Badge tone="warn">{tr("exemple", "example")}</Badge>}
                  <input type="number" min={0} inputMode="decimal" placeholder={t("common.soon")} value={st.amounts[s.id] ?? (s.amount != null ? String(s.amount) : "")} onChange={(e) => patch({ amounts: { ...st.amounts, [s.id]: e.target.value } })} className={inputCls} />
                </label>
                {s.kind === "per_event" && (
                  <label className="grid gap-1 text-sm">{tr("Nombre d'événements", "Number of events")}
                    <input type="number" min={0} inputMode="numeric" value={st.events} onChange={(e) => patch({ events: e.target.value })} className={inputCls} />
                  </label>
                )}
              </div>
              {s.note && <p className="mt-1 text-xs text-muted">{s.note}</p>}
            </Card>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => patch({ example: !st.example })} aria-pressed={st.example} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2">
              {st.example ? tr("Retirer l'exemple", "Remove example") : tr("Charger l'exemple (valeurs fictives)", "Load example (fictional values)")}
            </button>
            <button type="button" onClick={() => setSt(INIT)} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2">{t("common.reset")}</button>
          </div>
        </div>

        <Card className="h-fit" >
          <h2 className="font-semibold">{tr("Projection", "Projection")}</h2>
          {st.example && <p className="mt-1"><Badge tone="warn">{tr("EXEMPLE : valeurs fictives, pas des chiffres du jeu", "EXAMPLE: fictional values, not game figures")}</Badge></p>}
          <div aria-live="polite" className="mt-2 text-sm">
            {days == null ? <p className="text-muted">{tr("Choisis une date cible.", "Pick a target date.")}</p> : (
              <>
                <p>{days} {tr("jour(s) restant(s)", "day(s) left")}</p>
                <ul className="mt-2 grid gap-1">
                  {rows.filter((r) => r.on).map((r) => (
                    <li key={r.s.id} className="flex justify-between"><span>{lang === "fr" ? r.s.label_fr : r.s.label_en}</span><span className="tabular-nums">{r.v == null ? t("common.soon") : `+${r.v}`}</span></li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-border pt-2 font-semibold"><span>{tr("Total gagné", "Total earned")}</span><span className="tabular-nums">{total}</span></p>
                <p className="flex justify-between font-semibold"><span>{tr("Stock projeté", "Projected stock")}</span><span className="tabular-nums">{(num(st.current) ?? 0) + total}</span></p>
                {unknown.length > 0 && <p className="mt-2 text-xs text-warn">{tr("Montant inconnu pour", "Unknown amount for")} : {unknown.map((r) => (lang === "fr" ? r.s.label_fr : r.s.label_en)).join(", ")} — {tr("non compté", "not counted")}.</p>}
              </>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
