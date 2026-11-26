"use client";
import Image from "next/image";
import Link from "next/link";
import { useT, useTr } from "@/i18n";
import { Panel, Soon } from "@/components/ui";
import { getPlayer } from "@/lib/data";
import type { GameEvent } from "@/lib/types";
import { StatusBadge, useEventLabels } from "./eventUi";
import { Badge } from "@/components/ui";

export default function EventDetail({ event: e }: { event: GameEvent }) {
  const t = useT();
  const tr = useTr();
  const L = useEventLabels();
  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{L.type(e.type)}</Badge><StatusBadge status={e.status} />
        </div>
        <h2 className="m-0 text-3xl font-black leading-tight sm:text-4xl">{e.name}</h2>
        <p className="m-0 text-lg font-extrabold text-[#33466f]"><time>{L.range(e)}</time></p>
        {e.status === "theory" && <p className="m-0 text-sm font-bold text-[#8f4300]">{e.indicative ? tr("Théorie : date indicative déduite d'une prévision communautaire, non officielle.", "Theory: indicative date deduced from a community forecast, not official.") : tr("Théorie : cette entrée n'est pas confirmée officiellement.", "Theory: this entry is not officially confirmed.")}</p>}
      </header>
      {e.players.length > 0 && (
        <Panel title={tr("Joueurs concernés", "Players involved")}>
          <ul className="m-0 flex list-none flex-wrap gap-3 p-5">
            {e.players.map((n, j) => {
              const slug = e.playerSlugs[j];
              const p = slug ? getPlayer(slug) : undefined;
              return (
                <li key={n}>
                  {p ? (
                    <Link href={`/players/${p.slug}`} className="card flex items-center gap-3 rounded-xl border-2 border-line bg-soft p-2 pr-4">
                      {p.hasPortrait && <Image src={`/portraits/${p.slug}.png`} alt="" width={48} height={62} className="h-[62px] w-12 rounded-lg bg-[#b9d3f3] object-contain object-bottom" />}
                      <span className="font-black">{p.name}</span>
                    </Link>
                  ) : <span className="rounded-xl border-2 border-line bg-soft px-4 py-3 font-black">{n}</span>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {e.note && <Panel title="Note"><p className="m-0 p-5 leading-relaxed">{e.note}</p></Panel>}
      <Panel title={t("common.sources")}>
        {e.sources.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-5">
            {e.sources.map((s) => <li key={s} className="break-words">{/^https?:\/\//.test(s) ? <a className="font-bold text-blue-deep underline" href={s} target="_blank" rel="noopener noreferrer">{s.replace(/^https?:\/\//, "")}<span className="sr-only"> ({tr("nouvel onglet", "new tab")})</span></a> : s}</li>)}
          </ul>
        ) : <p className="m-0 p-5"><Soon label={t("common.soon")} /></p>}
      </Panel>
      <p><Link href="/events" className="btn2">← {t("nav.events")}</Link></p>
    </article>
  );
}
