import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import EventsView from "@/components/events/EventsView";
import { events } from "@/lib/data";
import meta from "@/data/events.meta.generated.json";

export const metadata: Metadata = {
  title: "Événements",
  description: `Tous les événements de Kuroko's Basketball: Street Rivals (${events.length} relevés) : chronologie de la version globale (GLOBAL, EU, NA/US, SEA) ; confirmé ou théorie, avec sources.`,
  alternates: { canonical: "/events" },
  openGraph: { title: "Événements · Kuroba Builder" },
};

export default function Page() {
  return (
    <>
      <TrTitleBar kicker={["ÉVÉNEMENTS", "EVENTS"]} title={[`${events.length} événements · chronologie`, `${events.length} events · timeline`]} />
      <EventsView events={events} collectedAt={meta.collectedAt} limits={meta.limits} />
    </>
  );
}
