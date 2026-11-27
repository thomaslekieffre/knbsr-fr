"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT, type Dict } from "@/i18n";
import BallIcon from "./icons/BallIcon";
import { NAV_ICONS, type NavIconName } from "./icons/NavIcons";

export const NAV: { href: string; key: keyof Dict; icon: NavIconName }[] = [
  { href: "/", key: "nav.home", icon: "home" },
  { href: "/players", key: "nav.players", icon: "players" },
  { href: "/tier-list", key: "nav.tier", icon: "tier" },
  { href: "/events", key: "nav.events", icon: "events" },
  { href: "/guides", key: "nav.guides", icon: "guides" },
  { href: "/codes", key: "nav.codes", icon: "codes" },
  { href: "/outils", key: "nav.tools", icon: "tools" },
  { href: "/recherche", key: "nav.search", icon: "search" },
  { href: "/sources", key: "nav.sources", icon: "sources" },
];

function Logo() {
  return (
    <>
      <BallIcon size={42} className="shrink-0" />
      <span className="text-xl font-black italic leading-none text-white">KUROKO&rsquo;S<br /><span className="text-sky" style={{ color: "var(--sky)" }}>GLOBAL GUIDE</span></span>
    </>
  );
}

/** Menu latéral (bureau) qui devient barre supérieure + menu déroulant (mobile). */
export default function Sidebar() {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); btn.current?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = NAV.map((n) => {
    const active = n.href === "/" ? path === "/" : path === n.href || path.startsWith(n.href + "/");
    const NavIcon = NAV_ICONS[n.icon];
    if (n.href === "/recherche") {
      return (
        <li key={n.href}>
          <button
            type="button"
            onClick={() => { setOpen(false); window.dispatchEvent(new Event("open-search")); }}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-base font-extrabold hover:bg-[#1e3563]"
            style={{ color: "var(--navy-text)" }}
          >
            <NavIcon className="shrink-0" />
            <span className="flex-1">{t(n.key)}</span>
            <kbd className="hidden rounded-md border border-[#3a5088] px-1.5 py-0.5 text-[11px] font-bold lg:inline" aria-hidden="true">⌘K</kbd>
          </button>
        </li>
      );
    }
    return (
      <li key={n.href}>
        <Link
          href={n.href}
          onClick={() => setOpen(false)}
          aria-current={active ? "page" : undefined}
          className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-base font-extrabold ${active ? "text-white" : "text-navy-text hover:bg-[#1e3563]"}`}
          style={active ? { background: "linear-gradient(#2f86f5,#1558c9)" } : { color: active ? undefined : "var(--navy-text)" }}
        >
          <NavIcon className="shrink-0" />
          {t(n.key)}
        </Link>
      </li>
    );
  });

  return (
    <header className="dark-surface z-40 shrink-0 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[232px] lg:flex-col" style={{ background: "linear-gradient(#12203C,#0C1730)" }}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-6 lg:pb-5 lg:pt-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${t("site.name")} – ${t("nav.home")}`}>
          <Logo />
        </Link>
        <button
          ref={btn}
          type="button"
          className="btn2 !min-h-11 !px-4 !py-1.5 lg:!hidden"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? t("nav.close") : t("nav.menu")}
        </button>
      </div>
      <nav id="main-nav" aria-label={t("nav.main")} className={`${open ? "block" : "hidden"} px-3.5 pb-4 lg:block lg:flex-1`}>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">{links}</ul>
      </nav>
    </header>
  );
}
