"use client";
import Link from "next/link";
import { useTr } from "@/i18n";
import type { GameEvent } from "@/lib/types";
import { StatusBadge, useEventLabels } from "./eventUi";

/** Événements sans date de début : jamais une date inventée. */
export default function NoDatePanel({ events }: { events: GameEvent[] }) {
  const tr = useTr();
  const L = useEventLabels();
  if (!events.length) return null;
  return (
    <section className="panel" aria-label={tr("Sans date précise", "No exact date")}>
      <h2 className="panel-head m-0 !py-2 !text-lg">{tr("Sans date précise", "No exact date")}</h2>
      <ul className="m-0 flex list-none flex-col gap-2.5 px-5 pb-5 pt-3.5">
        {events.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 rounded-xl border-2 border-dashed border-[#c9d8f2] bg-[#f7faff] px-3.5 py-2.5">
            <Link href={`/events/${e.id}`} className="text-sm font-black leading-tight hover:underline">{e.name}</Link>
            <span className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-muted">{L.type(e.type)} <StatusBadge status={e.status} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
