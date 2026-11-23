"use client";
import Link from "next/link";
import { useLang, useT } from "@/i18n";
import { Badge } from "@/components/ui";
import { useCat } from "@/components/guides/guideUi";
import type { Guide } from "@/lib/types";
import HomePanel from "./HomePanel";

export type HomeGuide = Pick<Guide, "slug" | "category" | "status"> & { fr: { title: string; summary: string }; en: { title: string; summary: string } };

export default function GuidesCard({ guides }: { guides: HomeGuide[] }) {
  const t = useT();
  const { lang } = useLang();
  const cat = useCat();
  return (
    <HomePanel id="home-guides" title={t("nav.guides")} href="/guides" linkLabel={t("home.guides.all")}>
      <ul className="m-0 grid list-none gap-4 p-4 sm:px-[22px] sm:py-5 md:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}`} className="card flex h-full flex-col gap-2 rounded-[14px] border-[3px] border-line bg-[#f4f8ff] p-[18px]">
              <span className="text-xs font-black uppercase tracking-[.06em] text-blue-deep">{cat(g.category)}</span>
              <span className="text-[19px] font-black leading-tight">{g[lang].title}</span>
              <span className="text-[13px] leading-snug text-muted">{g[lang].summary}</span>
              {g.status === "draft" && <span className="mt-auto self-start pt-1"><Badge tone="warn">{t("common.draft")}</Badge></span>}
            </Link>
          </li>
        ))}
      </ul>
    </HomePanel>
  );
}
