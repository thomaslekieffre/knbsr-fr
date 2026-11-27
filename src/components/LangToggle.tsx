"use client";
import { useLang, useT } from "@/i18n";
import ThemeToggle from "./ThemeToggle";

export default function LangToggle() {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <div role="group" aria-label={t("lang.toggle")} className="flex gap-2.5">
      {(["fr", "en"] as const).map((l) => (
        <button key={l} type="button" className="btn2 !px-5 !py-2" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}>
          {l.toUpperCase()}
        </button>
      ))}
      <ThemeToggle />
    </div>
  );
}
