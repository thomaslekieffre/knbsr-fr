"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { StatusBadge, useEventLabels } from "@/components/events/eventUi";
import type { GameEvent } from "@/lib/types";
import HomePanel from "./HomePanel";

export type HomeEvent = Pick<GameEvent, "id" | "name" | "start" | "status">;

export default function EventsCard({ events }: { events: HomeEvent[] }) {
  const t = useT();
  const { date } = useEventLabels();
  return (
    <HomePanel id="home-events" title={t("nav.events")} href="/events" linkLabel={t("home.events.all")}>
      {events.length === 0 ? (
        <p className="m-0 px-[22px] py-5 font-bold text-muted">{t("home.events.none")}</p>
      ) : (
        <ul className="m-0 list-none px-[22px] pb-3 pt-1">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-b-2 border-[#eaf0fa] py-3 last:border-b-0">
              <span className="basis-24 text-sm font-black text-blue-deep">{date(e.start)}</span>
              <Link href={`/events/${e.id}`} className="min-w-[160px] flex-1 text-[15px] font-extrabold leading-snug hover:underline">{e.name}</Link>
              <StatusBadge status={e.status} />
            </li>
          ))}
        </ul>
      )}
    </HomePanel>
  );
}
