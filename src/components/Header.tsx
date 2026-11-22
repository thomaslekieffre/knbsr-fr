"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT, type Dict } from "@/i18n";
import ThemeToggle from "./ThemeToggle";
import LangToggle from "./LangToggle";

export const NAV: { href: string; key: keyof Dict }[] = [
  { href: "/players", key: "nav.players" },
  { href: "/team", key: "nav.team" },
  { href: "/tier-list", key: "nav.tier" },
  { href: "/roadmap", key: "nav.roadmap" },
  { href: "/resources", key: "nav.resources" },
  { href: "/tips", key: "nav.tips" },
  { href: "/account", key: "nav.account" },
];

export default function Header() {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const links = NAV.map((n) => {
    const active = path === n.href || path.startsWith(n.href + "/");
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`rounded-lg px-3 py-2 text-sm font-medium ${
          active ? "bg-accent text-accent-fg" : "text-fg hover:bg-surface-2"
        }`}
      >
        {t(n.key)}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
        <Link href="/" className="mr-auto text-lg font-bold tracking-tight">
          <span className="text-accent">Kuroba</span> Builder
        </Link>
        <nav aria-label={t("nav.main")} className="hidden items-center gap-1 lg:flex">
          {links}
        </nav>
        <LangToggle />
        <ThemeToggle />
        <button
          type="button"
          className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {t("nav.menu")}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label={t("nav.main")} className="flex flex-col gap-1 border-t border-border px-4 py-2 lg:hidden">
          {links}
        </nav>
      )}
    </header>
  );
}
