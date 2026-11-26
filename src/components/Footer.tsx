"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { MADE_BY } from "@/lib/site";

export default function Footer() {
  const t = useT();
  return (
    <footer className="mt-auto border-t-[3px] border-white bg-white/60 px-4 py-6 text-[13px] leading-relaxed text-muted sm:px-8">
      <p className="m-0 max-w-3xl">{t("site.fan")} {t("footer.visuals")}</p>
      <p className="mb-0 mt-2 font-extrabold text-ink">
        {t("footer.madeWith")} <span role="img" aria-label={t("footer.heart")} className="text-[#d6336c]">♥</span> {t("footer.madeBy")} {MADE_BY}
      </p>
      <nav aria-label={t("footer.nav")} className="mt-2">
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">
          <li><Link href="/sources" className="font-extrabold text-blue-deep underline">{t("footer.sources")}</Link></li>
          <li><Link href="/mentions-legales" className="font-extrabold text-blue-deep underline">{t("footer.legal")}</Link></li>
          <li><Link href="/plan-du-site" className="font-extrabold text-blue-deep underline">{t("footer.sitemap")}</Link></li>
          <li><Link href="/accessibilite" className="font-extrabold text-blue-deep underline">{t("footer.a11y")}</Link></li>
        </ul>
      </nav>
    </footer>
  );
}
