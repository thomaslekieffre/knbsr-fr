"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import Portrait from "@/components/players/Portrait";
import HomePanel from "./HomePanel";
import type { HomePortrait } from "./TierCard";

export type StripPlayer = HomePortrait & { short: string };

/** Bande de portraits : défilement horizontal sur mobile, 4x2 puis 8x1 ensuite. */
export default function PlayersCard({ players, total }: { players: StripPlayer[]; total: number }) {
  const t = useT();
  return (
    <HomePanel id="home-players" title={t("nav.players")} href="/players" linkLabel={t("home.players.all").replace("{n}", String(total))}>
      <ul className="m-0 flex list-none gap-3 overflow-x-auto px-[22px] py-[18px] sm:grid sm:grid-cols-4 sm:overflow-visible lg:grid-cols-8">
        {players.map((p) => (
          <li key={p.slug} className="w-[104px] shrink-0 sm:w-auto">
            <Link href={`/players/${p.slug}`} className="card relative block aspect-[288/340] overflow-hidden rounded-[10px] border-[3px] border-white bg-slate shadow-[0_3px_8px_rgba(20,50,110,.25)]">
              <Portrait player={p} sizes="(min-width: 1024px) 110px, (min-width: 640px) 22vw, 104px" />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[rgba(10,16,36,.95)] px-[3px] pb-1 pt-3 text-center text-[11px] font-extrabold leading-[1.1] text-white">{p.short}</span>
            </Link>
          </li>
        ))}
      </ul>
    </HomePanel>
  );
}
