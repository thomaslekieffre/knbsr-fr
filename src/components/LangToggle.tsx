"use client";
import { useLang, useT } from "@/i18n";

export default function LangToggle() {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "fr" ? "en" : "fr")}
      aria-label={t("lang.toggle")}
      className="h-10 min-w-10 rounded-lg border border-border bg-surface px-2 text-sm font-semibold uppercase hover:bg-surface-2"
    >
      {lang === "fr" ? "EN" : "FR"}
    </button>
  );
}
