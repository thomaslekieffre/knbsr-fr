"use client";
import { useState } from "react";
import { useTr } from "@/i18n";
import { PULL_COST_GEMS, WEEKLY_FREE_GEMS } from "@/lib/site";

const TARGETS = [
  { key: "limited", fr: "Joueur limité (garantie à 120)", en: "Limited player (guarantee at 120)", goal: 120 },
  { key: "wish", fr: "Gacha de vœu (garantie à 120)", en: "Wish gacha (guarantee at 120)", goal: 120 },
  { key: "skin", fr: "Skin souhaité (garantie à 90)", en: "Wished skin (guarantee at 90)", goal: 90 },
];

const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));

/** Combien de tirages et de gemmes jusqu'à la garantie. Règle : 1 point de chance par tirage, garantie à 120 (ou 90). */
export default function PityCalc() {
  const tr = useTr();
  const [target, setTarget] = useState("limited");
  const [points, setPoints] = useState("0");
  const [tickets, setTickets] = useState("0");
  const [gems, setGems] = useState("0");
  const goal = TARGETS.find((x) => x.key === target)!.goal;
  const have = Math.min(num(points), goal);
  const pulls = goal - have;
  const fromTickets = Math.min(num(tickets), pulls);
  const paid = pulls - fromTickets;
  const needGems = paid * PULL_COST_GEMS;
  const missing = Math.max(0, needGems - num(gems));
  const weeks = missing > 0 ? Math.ceil(missing / WEEKLY_FREE_GEMS) : 0;
  const nf = (n: number) => n.toLocaleString("fr-FR");

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={(e) => e.preventDefault()} className="panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4" aria-label={tr("Paramètres", "Settings")}>
        <label className="field">{tr("Bannière visée", "Target banner")}
          <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
            {TARGETS.map((x) => <option key={x.key} value={x.key}>{tr(x.fr, x.en)}</option>)}
          </select>
        </label>
        <label className="field">{tr("Points de chance actuels", "Current luck points")}
          <input className="input" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value)} />
        </label>
        <label className="field">{tr("Tickets de tirage possédés", "Pull tickets owned")}
          <input className="input" inputMode="numeric" value={tickets} onChange={(e) => setTickets(e.target.value)} />
        </label>
        <label className="field">{tr("Gemmes possédées", "Gems owned")}
          <input className="input" inputMode="numeric" value={gems} onChange={(e) => setGems(e.target.value)} />
        </label>
      </form>

      <section className="panel" aria-live="polite">
        <div className="panel-head"><h2 className="m-0 text-xl font-black italic">{tr("Résultat", "Result")}</h2></div>
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Stat label={tr("Tirages restants", "Pulls left")} value={nf(pulls)} />
          <Stat label={tr("Gemmes nécessaires", "Gems needed")} value={nf(needGems)} />
          <Stat label={tr("Gemmes qui te manquent", "Gems you are missing")} value={nf(missing)} />
        </div>
        <p className="m-0 border-t-2 border-line p-5 text-[15px] font-bold leading-relaxed text-ink2">
          {pulls === 0
            ? tr("La garantie est déjà atteinte.", "The guarantee is already reached.")
            : missing === 0
              ? tr(`Tu as assez de gemmes : ${nf(pulls)} tirages (dont ${nf(fromTickets)} avec tes tickets) jusqu'à la garantie.`, `You have enough gems: ${nf(pulls)} pulls (including ${nf(fromTickets)} with your tickets) up to the guarantee.`)
              : tr(`Il te manque ${nf(missing)} gemmes, soit environ ${weeks} semaine${weeks > 1 ? "s" : ""} de tâches faites à fond (${nf(WEEKLY_FREE_GEMS)} gemmes par semaine).`, `You are missing ${nf(missing)} gems, about ${weeks} week${weeks > 1 ? "s" : ""} of tasks fully done (${nf(WEEKLY_FREE_GEMS)} gems per week).`)}
        </p>
      </section>

      <p className="m-0 text-sm leading-relaxed text-muted">
        {tr(`Calcul : 1 point de chance par tirage, un tirage coûte ${PULL_COST_GEMS} gemmes. Les tickets remplacent des tirages. La garantie tous les 20 tirages (une carte de joueur dans une liste) n'est pas comptée.`, `Calculation: 1 luck point per pull, a pull costs ${PULL_COST_GEMS} gems. Tickets replace pulls. The guarantee every 20 pulls (a player card from a list) is not counted.`)}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-soft p-4 text-center">
      <div className="text-4xl font-black italic text-blue">{value}</div>
      <div className="mt-1 text-sm font-extrabold text-muted">{label}</div>
    </div>
  );
}
