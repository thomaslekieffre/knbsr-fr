"use client";
import { useT } from "@/i18n";
import type { HomeStats } from "@/lib/home";
import TitleBar from "./TitleBar";
import Hero, { type HeroPlayer } from "./home/Hero";
import Reveal from "./home/Reveal";
import StatStrip from "./home/StatStrip";
import EventsCard, { type HomeEvent } from "./home/EventsCard";
import TierCard, { type HomeTier } from "./home/TierCard";
import PlayersCard, { type StripPlayer } from "./home/PlayersCard";
import GuidesCard, { type HomeGuide } from "./home/GuidesCard";

/** Tout vient de page.tsx (données générées) : aucune valeur codée en dur ici. */
export type HomeData = {
  heroPool: HeroPlayer[]; // tous les joueurs avec grand visuel (tirage côté client, jamais de joueur par défaut)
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
      <Hero pool={data.heroPool} />
      <StatStrip stats={data.stats} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Reveal><EventsCard events={data.events} /></Reveal>
        <Reveal delay={120}><TierCard tier={data.tier} /></Reveal>
      </div>
      <Reveal><PlayersCard players={data.strip} total={data.playerTotal} /></Reveal>
      <Reveal><GuidesCard guides={data.guides} /></Reveal>
    </>
  );
}
