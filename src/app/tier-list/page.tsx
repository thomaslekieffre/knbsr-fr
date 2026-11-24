import type { Metadata } from "next";
import { TrTitleBar } from "@/components/TitleBar";
import Gallery, { type CommunityCard, type HistoryRow, type OfficialCard } from "@/components/tier/Gallery";
import { tierPlayerMap } from "@/lib/data";
import { communityLists } from "@/lib/community";
import { latestPatch, patches } from "@/lib/tierlists";
import { SCOPES, emptyTiers, hasGlobal, isRanked, rankedTiers } from "@/lib/tierScope";
import { sharePath } from "@/lib/userTierlist";

export const metadata: Metadata = {
  title: "Tier lists",
  description: "Galerie des tier lists de Kuroko's Basketball: Street Rivals : globale et par poste, versionnées à chaque patch, plus celles de la communauté. Crée et partage la tienne.",
  alternates: { canonical: "/tier-list" },
  openGraph: { title: "Tier lists · Kuroko's Global Guide" },
};

export default function Page() {
  const players = tierPlayerMap();
  const last = latestPatch();
  const official: OfficialCard[] = last
    ? SCOPES.map((scope) => ({
        scope,
        tiers: isRanked(last, scope) ? rankedTiers(last, scope) : null,
        patchName: last.patch.name,
        date: last.patch.date,
        draft: !!last.draft,
        established: scope === "global" ? hasGlobal(last) && isRanked(last, scope) : isRanked(last, scope),
      }))
    : [];
  const history: HistoryRow[] = [...patches].reverse().map((p, i) => ({ id: p.patch.id, name: p.patch.name, date: p.patch.date, draft: !!p.draft, latest: i === 0, globalEstablished: hasGlobal(p) }));
  const community: CommunityCard[] = communityLists.map((c) => {
    const tiers = { ...emptyTiers(), ...c.tiers };
    return { id: c.id, title: c.title, author: c.author, date: c.date, scope: c.scope, tiers, contact: c.contact, href: sharePath({ v: 1, scope: c.scope, title: c.title, author: c.author, tiers }) };
  });
  return (
    <>
      <TrTitleBar kicker={["TIER LISTS", "TIER LISTS"]} title={["Galerie des tier lists", "Tier list gallery"]} />
      <Gallery players={players} official={official} history={history} community={community} />
    </>
  );
}
