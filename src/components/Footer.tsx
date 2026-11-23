"use client";
import Link from "next/link";
import { useT } from "@/i18n";

export default function Footer() {
  const t = useT();
  return (
    <footer className="mt-auto border-t-[3px] border-white bg-white/60 px-4 py-6 text-[13px] leading-relaxed text-muted sm:px-8">
      <p className="m-0 max-w-3xl">{t("site.fan")} {t("footer.visuals")}</p>
      <p className="mt-2">
        <Link href="/sources" className="font-extrabold text-blue-deep underline">{t("footer.sources")}</Link>
      </p>
    </footer>
  );
}
