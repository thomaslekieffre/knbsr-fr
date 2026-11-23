"use client";
import { useT } from "@/i18n";
import type { HomeStats } from "@/lib/home";
import TitleBar from "./TitleBar";
import Hero, { type HeroPlayer } from "./home/Hero";
import StatStrip from "./home/StatStrip";
import EventsCard, { type HomeEvent } from "./home/EventsCard";
import TierCard, { type HomeTier } from "./home/TierCard";
import PlayersCard, { type StripPlayer } from "./home/PlayersCard";
import GuidesCard, { type HomeGuide } from "./home/GuidesCard";

/** Tout vient de page.tsx (données générées) : aucune valeur codée en dur ici. */
export type HomeData = {
  hero: HeroPlayer | null; // rendu serveur par défaut
  heroPool: HeroPlayer[]; // tous les joueurs avec grand visuel (tirage client)
  stats: HomeStats;
  events: HomeEvent[];
  tier: HomeTier | null;
  strip: StripPlayer[];
  playerTotal: number;
  guides: HomeGuide[];
};

export default function HomeContent({ data }: { data: HomeData }) {
  const t = useT();
  return (
    <>
      <TitleBar kicker={t("home.kicker")} title={t("home.titlebar")} />
      <Hero player={data.hero} pool={data.heroPool} />
      <StatStrip stats={data.stats} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <EventsCard events={data.events} />
        <TierCard tier={data.tier} />
      </div>
      <PlayersCard players={data.strip} total={data.playerTotal} />
      <GuidesCard guides={data.guides} />
    </>
  );
}
