"use client";
import Link from "next/link";
import { useT, type Dict } from "@/i18n";
import TitleBar from "./TitleBar";

export type HomeCounts = { players: number; events: number; patch: string; guides: number };

export default function HomeContent({ counts }: { counts: HomeCounts }) {
  const t = useT();
  const cards: { href: string; nav: keyof Dict; desc: keyof Dict; stat: string; statLabel: keyof Dict; color: string }[] = [
    { href: "/players", nav: "nav.players", desc: "home.players", stat: String(counts.players), statLabel: "home.count.players", color: "#236fe6" },
    { href: "/tier-list", nav: "nav.tier", desc: "home.tier", stat: counts.patch, statLabel: "home.count.patch", color: "#d9640a" },
    { href: "/events", nav: "nav.events", desc: "home.events", stat: String(counts.events), statLabel: "home.count.events", color: "#8f45d6" },
    { href: "/guides", nav: "nav.guides", desc: "home.guides", stat: String(counts.guides), statLabel: "home.count.guides", color: "#1f9650" },
  ];
  return (
    <>
      <TitleBar kicker="KUROKO'S GLOBAL GUIDE" title={t("home.title")} />
      <p className="m-0 max-w-3xl text-lg font-bold leading-relaxed text-[#33466f]">{t("home.lead")}</p>
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="card panel flex h-full flex-col">
              <span className="px-[22px] py-2 text-xl font-black italic text-white" style={{ background: `linear-gradient(90deg, ${c.color}, ${c.color}cc)` }}>{t(c.nav)}</span>
              <span className="flex flex-1 items-center justify-between gap-4 p-5">
                <span className="text-[15px] font-bold leading-snug text-muted">{t(c.desc)}</span>
                <span className="flex shrink-0 flex-col items-end leading-none">
                  <span className="text-3xl font-black italic" style={{ color: c.color }}>{c.stat}</span>
                  <span className="mt-1 text-xs font-extrabold uppercase text-muted">{t(c.statLabel)}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/sources" className="btn2 self-start">{t("home.sources")}</Link>
    </>
  );
}
