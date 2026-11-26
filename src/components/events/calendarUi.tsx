"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { useLang, useT, useTr } from "@/i18n";
import { colorsOf, rangeLabel, type CalEvent } from "@/lib/calendar";
import type { GameEvent } from "@/lib/types";
import { useEventLabels } from "./eventUi";

/** Date du jour du navigateur (YYYY-MM-DD), null côté serveur : évite tout écart d'hydratation. */
const todaySnapshot = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const useToday = (): string | null => useSyncExternalStore(() => () => {}, todaySnapshot, () => null);

/** Paramètres d'URL (?vue=, ?mois=) sans useSearchParams : la page reste entièrement statique. */
const URL_EVENT = "kuroba:urlchange";
const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_EVENT, cb);
  return () => { window.removeEventListener("popstate", cb); window.removeEventListener(URL_EVENT, cb); };
};
export function useUrlParams(): [URLSearchParams, (patch: Record<string, string | null>) => void] {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const set = useCallback((patch: Record<string, string | null>) => {
    const q = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) { if (v === null) q.delete(k); else q.set(k, v); }
    const qs = q.toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
    window.dispatchEvent(new Event(URL_EVENT));
  }, []);
  return [new URLSearchParams(search), set];
}

/** Phrase complète lue par les lecteurs d'écran : « Nom, gacha, du 12 au 25 novembre 2026, confirmé ». */
export function useEventAria() {
  const { lang } = useLang();
  const t = useT();
  const L = useEventLabels();
  return (e: GameEvent) => `${e.name}, ${L.type(e.type).toLowerCase()}, ${rangeLabel(e as CalEvent, lang)}, ${(e.status === "confirmed" ? t("common.confirmed") : t("common.theory")).toLowerCase()}`;
}

/** Pastille de type, dans la couleur du type (texte blanc, contraste AA). */
export function TypeChip({ type }: { type: string }) {
  const L = useEventLabels();
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-black text-white" style={{ background: colorsOf(type).solid }}>{L.type(type)}</span>;
}

/** Carte portrait (image du jeu si le portrait existe, sinon initiales). */
export function PortraitCard({ name, portrait, href, width = 84, tag }: { name: string; portrait: string | null; href?: string | null; width?: number; tag?: { label: string; bg: string } }) {
  const inner = (
    <>
      {portrait ? (
        <Image src={`/portraits/${portrait}.png`} alt="" width={288} height={340} sizes={`${width}px`} className="block aspect-[288/340] w-full bg-gradient-to-b from-[#d6e6fb] to-[#9fc2ee] object-contain object-bottom" />
      ) : (
        <span className="flex aspect-[288/340] w-full items-center justify-center bg-[#2a2f45] text-2xl font-black text-[#b7c6e6]" aria-hidden="true">
          {name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase()}
        </span>
      )}
      <span className="block bg-navy px-1 py-[5px] text-center text-[11px] font-extrabold leading-tight text-white">{name}</span>
      {tag && <span className="block px-1 py-[3px] text-center text-[11px] font-black text-white" style={{ background: tag.bg }}>{tag.label}</span>}
    </>
  );
  const cls = "block overflow-hidden rounded-xl border-[3px] border-white bg-[#2a2f45] shadow-[0_3px_8px_rgba(20,50,110,.3)]";
  return href ? <Link href={href} className={`${cls} card`} style={{ width }}>{inner}</Link> : <div className={cls} style={{ width }}>{inner}</div>;
}

export function useDetailsLabel() {
  const tr = useTr();
  return (e: GameEvent) => `${tr("Détails et sources", "Details and sources")}${e.sources.length ? ` (${e.sources.length})` : ""}`;
}
