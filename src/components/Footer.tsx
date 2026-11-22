"use client";
import { useT } from "@/i18n";

export default function Footer() {
  const t = useT();
  return (
    <footer className="mt-12 border-t border-border py-6 text-sm text-muted">
      <div className="mx-auto max-w-6xl px-4">
        <p>{t("site.tagline")}</p>
        <p className="mt-1">{t("site.disclaimer")}</p>
      </div>
    </footer>
  );
}
