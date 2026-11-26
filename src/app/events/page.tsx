import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import EventsView from "@/components/events/EventsView";
import { events, players } from "@/lib/data";

export const metadata: Metadata = {
  title: "Événements",
  description: `Tous les événements de Kuroko's Basketball: Street Rivals (${events.length} relevés) : chronologie de la version EU ; confirmé ou théorie, avec sources.`,
  alternates: { canonical: "/events" },
  openGraph: { title: "Événements · Kuroko's Global Guide" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["ÉVÉNEMENTS", "EVENTS"]} title={[`${events.length} événements · frise chronologique`, `${events.length} events · timeline`]} />
      <EventsView events={events} portraitSlugs={players.filter((p) => p.hasPortrait).map((p) => p.slug)} />
    </>
  );
}
