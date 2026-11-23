"use client";
import Link from "next/link";
import { useT } from "@/i18n";

export default function Footer() {
  const t = useT();
  return (
    <footer className="mt-12 border-t border-border py-6 text-sm text-muted">
      <div className="mx-auto max-w-6xl px-4">
        <p>{t("site.tagline")}</p>
        <p className="mt-1">{t("site.disclaimer")}</p>
        <p className="mt-1"><Link href="/sources" className="underline">{t("footer.sources")}</Link></p>
      </div>
    </footer>
  );
}
