"use client";
import Link from "next/link";
import { useT, type Dict } from "@/i18n";
import { Card, Notice, PageHeader } from "./ui";

const CARDS: { href: string; nav: keyof Dict; desc: keyof Dict }[] = [
  { href: "/players", nav: "nav.players", desc: "home.card.players" },
  { href: "/team", nav: "nav.team", desc: "home.card.team" },
  { href: "/tier-list", nav: "nav.tier", desc: "home.card.tier" },
  { href: "/roadmap", nav: "nav.roadmap", desc: "home.card.roadmap" },
  { href: "/resources", nav: "nav.resources", desc: "home.card.resources" },
  { href: "/account", nav: "nav.account", desc: "home.card.account" },
  { href: "/tips", nav: "nav.tips", desc: "home.card.tips" },
];

export default function HomeContent() {
  const t = useT();
  return (
    <>
      <PageHeader title={t("home.title")} lead={t("home.lead")} />
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/players" className="rounded-lg bg-accent px-4 py-2 font-semibold text-accent-fg">
          {t("home.cta.players")}
        </Link>
        <Link href="/team" className="rounded-lg border border-border bg-surface px-4 py-2 font-semibold hover:bg-surface-2">
          {t("home.cta.team")}
        </Link>
      </div>
      <Notice tone="info" title={t("home.status")}>
        {t("home.statusText")}
      </Notice>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="block h-full">
              <Card className="h-full transition-colors hover:border-accent">
                <h2 className="font-semibold">{t(c.nav)}</h2>
                <p className="mt-1 text-sm text-muted">{t(c.desc)}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
