import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import EventsView from "@/components/events/EventsView";
import { events, forecast, players } from "@/lib/data";
import meta from "@/data/events.meta.generated.json";

export const metadata: Metadata = {
  title: "Événements",
  description: `Tous les événements de Kuroko's Basketball: Street Rivals (${events.length} relevés) : chronologie de la version EU ; confirmé ou théorie, avec sources.`,
  alternates: { canonical: "/events" },
  openGraph: { title: "Événements · Kuroko's Global Guide" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["ÉVÉNEMENTS", "EVENTS"]} title={[`${events.length} événements · calendrier`, `${events.length} events · calendar`]} />
      <EventsView events={events} collectedAt={meta.collectedAt} limits={meta.limits} portraitSlugs={players.filter((p) => p.hasPortrait).map((p) => p.slug)} forecast={forecast} />
    </>
  );
}
