"use client";
import { useT } from "@/i18n";

/** Lien d'évitement (RGAA 12.7) : premier élément focalisable, visible au focus, dans la langue de la page. */
export default function SkipLink() {
  const t = useT();
  return (
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-extrabold">
      {t("nav.skip")}
    </a>
  );
}
