"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { Badge } from "@/components/ui";
import Portrait from "@/components/players/Portrait";
import type { Player } from "@/lib/types";
import HomePanel from "./HomePanel";

export type HomePortrait = Pick<Player, "slug" | "name" | "school" | "hasPortrait">;
export type HomeTier = { patchName: string; draft: boolean; ranked: boolean; players: HomePortrait[] };

export default function TierCard({ tier }: { tier: HomeTier | null }) {
  const t = useT();
  return (
    <HomePanel id="home-tier" title={t("nav.tier")} href="/tier-list" linkLabel={t("home.tier.open")}>
      {!tier ? (
        <p className="m-0 px-[22px] py-5 font-bold text-muted">{t("home.tier.none")}</p>
      ) : (
        <div className="flex flex-col gap-3.5 px-[22px] py-[18px]">
          <p className="m-0 flex flex-wrap items-center gap-2 text-[15px] font-black">
            <span>{t("home.tier.patch")} {tier.patchName}</span>
            {tier.draft && <Badge tone="warn">{t("common.draft")}</Badge>}
          </p>
          <ul className="m-0 grid list-none grid-cols-6 gap-2 p-0">
            {tier.players.map((p) => (
              <li key={p.slug}>
                <Link href={`/players/${p.slug}`} className="card block aspect-[288/340] overflow-hidden rounded-lg border-2 border-white bg-slate">
                  <Portrait player={p} sizes="(min-width: 1024px) 70px, 15vw" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="m-0 text-sm leading-normal text-muted">{tier.ranked ? t("home.tier.ranked") : t("home.tier.unranked")}</p>
        </div>
      )}
    </HomePanel>
  );
}
