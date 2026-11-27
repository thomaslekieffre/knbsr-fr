"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang, useTr } from "@/i18n";
import { norm } from "@/lib/data";
import type { SearchItem } from "@/lib/searchItems";

/** Recherche globale en fenêtre modale : Ctrl+K / Cmd+K ou le lien « Recherche » du menu. Flèches pour choisir, Entrée pour ouvrir, Échap pour fermer. */
export default function SearchModal({ items }: { items: SearchItem[] }) {
  const tr = useTr();
  const { lang } = useLang();
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  const index = useMemo(() => items.map((i) => ({ ...i, n: norm(i.hay) })), [items]);
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const hits = useMemo(() => (terms.length ? index.filter((i) => terms.every((t) => i.n.includes(t))).slice(0, 40) : []), [index, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const kinds = { player: tr("Joueur", "Player"), guide: "Guide", event: tr("Événement", "Event") };

  const open = useCallback(() => {
    const d = dlg.current;
    if (!d || d.open) return;
    opener.current = document.activeElement as HTMLElement | null;
    setQ(""); setActive(0);
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => input.current?.focus());
  }, []);
  const close = useCallback(() => dlg.current?.close(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-search", open);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("open-search", open); };
  }, [open]);

  const go = (href: string) => { close(); router.push(href); };
  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Enter" && hits[active]) { e.preventDefault(); go(hits[active].href); }
  };

  return (
    <dialog
      ref={dlg}
      className="search-dialog"
      aria-label={tr("Recherche", "Search")}
      onClose={() => { document.documentElement.style.overflow = ""; opener.current?.focus(); }}
      onClick={(e) => { if (e.target === dlg.current) close(); }}
    >
      <div className="search-card panel">
        <div className="flex items-center gap-3 border-b-2 border-line p-4">
          <input
            ref={input}
            className="input !min-h-12 flex-1"
            type="search"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? `sr-${active}` : undefined}
            aria-label={tr("Que cherches-tu ?", "What are you looking for?")}
            placeholder={tr("Kagami, contre, gacha…", "Kagami, block, gacha…")}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onInputKey}
          />
          <button type="button" className="btn2 !min-h-11 !px-4 !py-2" onClick={close}>{tr("Fermer", "Close")}</button>
        </div>
        <p role="status" aria-live="polite" className="m-0 px-5 pt-3 text-sm font-bold text-muted">
          {terms.length ? `${hits.length} ${tr(hits.length > 1 ? "résultats" : "résultat", hits.length > 1 ? "results" : "result")}` : tr("Tape pour chercher un joueur, un guide ou un événement.", "Type to find a player, a guide or an event.")}
        </p>
        <ul id="search-results" role="listbox" className="m-0 max-h-[55vh] list-none overflow-y-auto p-2">
          {hits.map((h, i) => (
            <li key={h.href} id={`sr-${i}`} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onClick={() => go(h.href)} onMouseMove={() => setActive(i)} className={`flex w-full flex-col rounded-xl px-3 py-2 text-left ${i === active ? "bg-soft" : ""}`}>
                <span className="flex items-center gap-2">
                  <span className="rounded-md bg-blue px-1.5 py-0.5 text-[11px] font-black uppercase text-white">{kinds[h.kind]}</span>
                  <span className="font-black text-blue-deep">{lang === "fr" ? h.fr : h.en}</span>
                </span>
                {h.sub && <span className="line-clamp-1 text-sm text-muted">{h.sub}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
