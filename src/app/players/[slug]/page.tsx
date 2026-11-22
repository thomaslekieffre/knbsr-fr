import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlayerDetail from "@/components/PlayerDetail";
import { getPlayer, players } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => players.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: getPlayer(slug)?.name ?? "Personnage" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getPlayer(slug)) notFound();
  return <PlayerDetail slug={slug} />;
}
