import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlayerDetail from "@/components/players/PlayerDetail";
import { TrTitleBar } from "@/components/TitleBar";
import { getPlayer, players } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => players.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getPlayer(slug);
  if (!p) return { title: "Joueur" };
  const desc = [p.position, p.school, p.title].filter(Boolean).join(" · ");
  const img = p.hasHero ? `/heroes/${p.slug}.png` : p.hasPortrait ? `/portraits/${p.slug}.png` : undefined;
  return {
    title: p.name,
    description: `${p.name}${desc ? ` (${desc})` : ""} : stats, compétences, talents, éveil et bonds dans Kuroko's Basketball: Street Rivals.`,
    alternates: { canonical: `/players/${p.slug}` },
    openGraph: { title: `${p.name} · Kuroko's Global Guide`, type: "article", images: img ? [img] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getPlayer(slug);
  if (!p) notFound();
  return (
    <>
      <TrTitleBar kicker={["FICHE JOUEUR", "PLAYER PROFILE"]} title={["Détails", "Details"]} backHref="/players" heading={false} />
      <PlayerDetail player={p} />
    </>
  );
}
