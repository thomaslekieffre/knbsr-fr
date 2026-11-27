"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang, useTr } from "@/i18n";
import { norm } from "@/lib/data";

type Item = { kind: "player" | "guide" | "event"; href: string; fr: string; en: string; sub: string; hay: string };

export default function SearchView({ items }: { items: Item[] }) {
  const tr = useTr();
  const { lang } = useLang();
  const [q, setQ] = useState("");
  const kinds = { player: tr("Joueurs", "Players"), guide: "Guides", event: tr("Événements", "Events") };
  const index = useMemo(() => items.map((i) => ({ ...i, n: norm(i.hay) })), [items]);
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const hits = terms.length ? index.filter((i) => terms.every((t) => i.n.includes(t))).slice(0, 60) : [];

  return (
    <div className="flex flex-col gap-5">
      <label className="field">{tr("Que cherches-tu ?", "What are you looking for?")}
        <input className="input" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Kagami, contre, gacha…", "Kagami, block, gacha…")} />
      </label>
      <p role="status" aria-live="polite" className="m-0 text-sm font-bold text-muted">
        {terms.length ? `${hits.length} ${tr(hits.length > 1 ? "résultats" : "résultat", hits.length > 1 ? "results" : "result")}` : ""}
      </p>
      {(["player", "guide", "event"] as const).map((k) => {
        const list = hits.filter((h) => h.kind === k);
        if (!list.length) return null;
        return (
          <section key={k} className="panel">
            <div className="panel-head"><h2 className="m-0 text-xl font-black italic">{kinds[k]} ({list.length})</h2></div>
            <ul className="m-0 flex list-none flex-col p-2">
              {list.map((h) => (
                <li key={h.href}>
                  <Link href={h.href} className="flex flex-col rounded-xl px-3 py-2 hover:bg-soft">
                    <span className="font-black text-blue-deep">{lang === "fr" ? h.fr : h.en}</span>
                    {h.sub && <span className="line-clamp-1 text-sm text-muted">{h.sub}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
