"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { Badge, Notice, Panel } from "@/components/ui";
import { getPlayer } from "@/lib/data";
import { Markdown, parseBlocks, readingMinutes } from "@/lib/markdown";
import type { Guide } from "@/lib/types";
import { useCat } from "./guideUi";

export default function GuideDetail({ guide: g }: { guide: Guide }) {
  const t = useT();
  const tr = useTr();
  const { lang } = useLang();
  const cat = useCat();
  const x = g[lang];
  const blocks = useMemo(() => parseBlocks(x.body), [x.body]);
  const toc = blocks.filter((b) => b.type === "h2");
  const related = g.players.map((s) => getPlayer(s)).filter((p): p is NonNullable<typeof p> => !!p);
  const date = new Date(g.updated + "T00:00:00").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">{cat(g.category)}</Badge>
          <Badge>{readingMinutes(x.body)} {t("common.read")}</Badge>
          {g.status === "draft" && <Badge tone="warn">{t("common.draft")}</Badge>}
        </div>
        <h2 className="m-0 text-3xl font-black leading-tight sm:text-4xl">{x.title}</h2>
        <p className="m-0 max-w-3xl text-lg font-bold text-[#33466f]">{x.summary}</p>
      </header>
      {g.status === "draft" && (
        <Notice tone="warn" title={t("common.draft")}>
          <p className="m-0">{tr("Ce guide est issu des données relevées et n'a pas encore été validé par un test en jeu.", "This guide comes from collected data and has not yet been validated by in-game testing.")}</p>
        </Notice>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <div className="panel min-w-0 flex-[3_1_520px] p-5 sm:p-8"><Markdown blocks={blocks} /></div>
        <aside className="flex min-w-0 flex-[1_1_240px] flex-col gap-4 lg:sticky lg:top-4">
          {toc.length > 0 && (
            <Panel title={tr("Sommaire", "Contents")}>
              <nav aria-label={tr("Sommaire", "Contents")}>
                <ol className="m-0 flex list-none flex-col gap-1 p-4">
                  {toc.map((b) => b.type === "h2" && <li key={b.id}><a href={`#${b.id}`} className="block rounded-lg px-2 py-1.5 font-bold text-blue-deep hover:bg-soft">{b.text}</a></li>)}
                </ol>
              </nav>
            </Panel>
          )}
          <Panel title={t("common.source")}>
            <div className="flex flex-col gap-2 p-4 text-sm">
              <p className="m-0 font-bold">{x.source}</p>
              <p className="m-0 text-muted">{tr("Mis à jour le", "Updated on")} {date}</p>
              <Link href="/sources" className="font-bold text-blue-deep underline">{tr("Sources & crédits", "Sources & credits")}</Link>
            </div>
          </Panel>
          {related.length > 0 && (
            <Panel title={tr("Persos cités", "Characters mentioned")}>
              <ul className="m-0 flex list-none flex-col gap-1 p-4">
                {related.map((p) => <li key={p.slug}><Link href={`/players/${p.slug}`} className="font-bold text-blue-deep underline">{p.name}</Link></li>)}
              </ul>
            </Panel>
          )}
        </aside>
      </div>
      <p><Link href="/guides" className="btn2">← {t("nav.guides")}</Link></p>
    </article>
  );
}
