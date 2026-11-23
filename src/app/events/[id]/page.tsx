import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrTitleBar } from "@/components/TitleBar";
import EventDetail from "@/components/events/EventDetail";
import { events, getEvent } from "@/lib/data";
import { regionLabel } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => events.map((e) => ({ id: e.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = getEvent(id);
  if (!e) return { title: "Événement" };
  const when = e.start ? (e.end ? `${e.start} → ${e.end}` : e.start) : "date non communiquée";
  return {
    title: e.name,
    description: `${e.name} · ${regionLabel(e.region)} · ${when} · ${e.status === "confirmed" ? "confirmé" : "théorie"} (Kuroko's Basketball: Street Rivals).`,
    alternates: { canonical: `/events/${e.id}` },
    openGraph: { title: `${e.name} · Kuroba Builder`, type: "article" },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = getEvent(id);
  if (!e) notFound();
  return (
    <>
      <TrTitleBar kicker={["ÉVÉNEMENT", "EVENT"]} title={["Détails", "Details"]} backHref="/events" />
      <EventDetail event={e} />
    </>
  );
}
