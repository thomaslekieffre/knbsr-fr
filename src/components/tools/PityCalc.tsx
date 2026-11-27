"use client";
import { useState } from "react";
import { useTr } from "@/i18n";
import { PULL_COST_GEMS, WEEKLY_FREE_GEMS } from "@/lib/site";

// gems : la bannière accepte des gemmes (gacha de vœu uniquement : 600 gemmes les 10 tirages). Les autres n'utilisent que des tickets.
const TARGETS = [
  { key: "wish", fr: "Gacha de vœu (garantie à 120, gemmes ou tickets)", en: "Wish gacha (guarantee at 120, gems or tickets)", goal: 120, gems: true },
  { key: "limited", fr: "Joueur limité (garantie à 120, tickets)", en: "Limited player (guarantee at 120, tickets)", goal: 120, gems: false },
  { key: "miracle", fr: "Trésor Miracle (garantie à 120, tickets)", en: "Miracle treasure (guarantee at 120, tickets)", goal: 120, gems: false },
  { key: "skin", fr: "Skin souhaité (garantie à 90, tickets de skin)", en: "Wished skin (guarantee at 90, skin tickets)", goal: 90, gems: false },
];

const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));

/** Combien de tirages et de gemmes jusqu'à la garantie. Règle : 1 point de chance par tirage, garantie à 120 (ou 90). */
export default function PityCalc() {
  const tr = useTr();
  const [target, setTarget] = useState("wish");
  const [points, setPoints] = useState("0");
  const [tickets, setTickets] = useState("0");
  const [gems, setGems] = useState("0");
  const cur = TARGETS.find((x) => x.key === target)!;
  const goal = cur.goal;
  const have = Math.min(num(points), goal);
  const pulls = goal - have;
  const fromTickets = Math.min(num(tickets), pulls);
  const paid = pulls - fromTickets;
  const needGems = cur.gems ? paid * PULL_COST_GEMS : 0;
  const missingTickets = cur.gems ? 0 : paid;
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
        {cur.gems && (
          <label className="field">{tr("Gemmes possédées", "Gems owned")}
            <input className="input" inputMode="numeric" value={gems} onChange={(e) => setGems(e.target.value)} />
          </label>
        )}
      </form>

      <section className="panel" aria-live="polite">
        <div className="panel-head"><h2 className="m-0 text-xl font-black italic">{tr("Résultat", "Result")}</h2></div>
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Stat label={tr("Tirages restants", "Pulls left")} value={nf(pulls)} />
          {cur.gems ? (
            <>
              <Stat label={tr("Gemmes nécessaires", "Gems needed")} value={nf(needGems)} />
              <Stat label={tr("Gemmes qui te manquent", "Gems you are missing")} value={nf(missing)} />
            </>
          ) : (
            <>
              <Stat label={tr("Tickets nécessaires", "Tickets needed")} value={nf(paid)} />
              <Stat label={tr("Tickets qui te manquent", "Tickets you are missing")} value={nf(missingTickets)} />
            </>
          )}
        </div>
        <p className="m-0 border-t-2 border-line p-5 text-[15px] font-bold leading-relaxed text-ink2">
          {pulls === 0
            ? tr("La garantie est déjà atteinte.", "The guarantee is already reached.")
            : !cur.gems
              ? tr(`Il faut ${nf(pulls)} tirages jusqu'à la garantie, soit ${nf(pulls)} tickets (1 ticket par tirage) : tu en as ${nf(fromTickets)}, il t'en manque ${nf(missingTickets)}. Cette bannière n'accepte pas les gemmes.`, `You need ${nf(pulls)} pulls to reach the guarantee, i.e. ${nf(pulls)} tickets (1 ticket per pull): you have ${nf(fromTickets)}, you are missing ${nf(missingTickets)}. This banner does not accept gems.`)
            : missing === 0
              ? tr(`Tu as assez de gemmes : ${nf(pulls)} tirages (dont ${nf(fromTickets)} avec tes tickets) jusqu'à la garantie.`, `You have enough gems: ${nf(pulls)} pulls (including ${nf(fromTickets)} with your tickets) up to the guarantee.`)
              : tr(`Il te manque ${nf(missing)} gemmes, soit environ ${weeks} semaine${weeks > 1 ? "s" : ""} de tâches faites à fond (${nf(WEEKLY_FREE_GEMS)} gemmes par semaine).`, `You are missing ${nf(missing)} gems, about ${weeks} week${weeks > 1 ? "s" : ""} of tasks fully done (${nf(WEEKLY_FREE_GEMS)} gems per week).`)}
        </p>
      </section>

      <p className="m-0 text-sm leading-relaxed text-muted">
        {tr(`Calcul : 1 point de chance par tirage. Dans le gacha de vœu, 10 tirages coûtent 600 gemmes (${PULL_COST_GEMS} par tirage) ; les autres bannières ne se tirent qu'avec des tickets. Les garanties intermédiaires (un joueur tous les 20 tirages, ou tous les 50 dans le vœu) ne sont pas comptées.`, `Calculation: 1 luck point per pull. In the wish gacha, 10 pulls cost 600 gems (${PULL_COST_GEMS} per pull); other banners can only be pulled with tickets. Intermediate guarantees (a player every 20 pulls, or every 50 in the wish gacha) are not counted.`)}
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
