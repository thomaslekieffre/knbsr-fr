import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrTitleBar } from "@/components/TitleBar";
import GuideDetail from "@/components/guides/GuideDetail";
import { getGuide, guides } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return { title: "Guide" };
  return {
    title: g.fr.title,
    description: g.fr.summary,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { title: `${g.fr.title} · Kuroko's Global Guide`, description: g.fr.summary, type: "article", modifiedTime: g.updated },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  return (
    <>
      <TrTitleBar kicker={["GUIDE", "GUIDE"]} title={["Lecture", "Reading"]} backHref="/guides" />
      <GuideDetail guide={g} />
    </>
  );
}
