"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { Badge } from "@/components/ui";
import { norm } from "@/lib/data";
import { readingMinutes } from "@/lib/markdown";
import { GUIDE_CATEGORIES, type Guide, type GuideCategory } from "@/lib/types";
import { useCat } from "./guideUi";

export default function GuidesView({ guides }: { guides: Guide[] }) {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const cat = useCat();
  const [q, setQ] = useState("");
  const [c, setC] = useState<"" | GuideCategory>("");

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return guides.filter((g) => (!c || g.category === c) && (!nq || norm(`${g[lang].title} ${g[lang].summary} ${g[lang].body}`).includes(nq)));
  }, [guides, q, c, lang]);

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3.5 rounded-2xl border-[3px] border-white bg-white p-4 shadow-[0_4px_14px_rgba(20,50,110,.15)] sm:px-5">
        <label className="field min-w-[220px] flex-[1_1_240px]">{t("common.search")}
          <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Mot-clé, perso, système…", "Keyword, character, system…")} />
        </label>
        <div role="group" aria-label={tr("Catégorie", "Category")} className="flex flex-wrap gap-2">
          {(["", ...GUIDE_CATEGORIES] as const).map((k) => <button key={k || "all"} type="button" className="pill" aria-pressed={c === k} onClick={() => setC(k)}>{k ? cat(k) : t("common.all")}</button>)}
        </div>
      </form>
      <p role="status" aria-live="polite" className="m-0 text-sm font-bold text-muted">{list.length} / {guides.length}</p>
      {list.length === 0 ? <p className="py-10 text-center font-bold text-muted">{t("common.noResult")}</p> : (
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {list.map((g) => (
            <li key={g.slug}>
              <Link href={`/guides/${g.slug}`} className="card panel flex h-full flex-col">
                <span className="panel-head !text-base">{cat(g.category)}<span className="text-xs not-italic">{readingMinutes(g[lang].body)} {t("common.read")}</span></span>
                <span className="flex flex-1 flex-col gap-2 p-5">
                  <span className="text-xl font-black leading-snug">{g[lang].title}</span>
                  <span className="text-sm leading-relaxed text-muted">{g[lang].summary}</span>
                  <span className="mt-auto flex flex-wrap gap-2 pt-2">
                    {g.status === "draft" && <Badge tone="warn">{t("common.draft")}</Badge>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
