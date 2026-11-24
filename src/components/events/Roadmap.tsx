"use client";
import Image from "next/image";
import { useLang, useTr } from "@/i18n";
import { portraitSlug, rangeLabel, shortDate, VARIANT_COLORS } from "@/lib/calendar";
import { hueOf, initials } from "@/lib/data";
import type { Forecast, ForecastItem } from "@/lib/types";

function VariantPill({ variant }: { variant: string }) {
  const c = VARIANT_COLORS[variant] ?? VARIANT_COLORS.CLASSIQUE;
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-px text-[11px] font-black leading-snug" style={{ background: c.bg, color: c.ink }}>{variant}</span>;
}

/** Portrait de la bannière ; sans portrait : initiales sur fond coloré (teinte dérivée du nom). */
function Face({ name, slug, portraits, w }: { name: string; slug: string | null; portraits: ReadonlySet<string>; w: number }) {
  const p = portraitSlug(name, slug, portraits);
  return p ? (
    <Image src={`/portraits/${p}.jpg`} alt="" width={288} height={340} sizes={`${w}px`} className="block aspect-[288/340] w-full object-cover" />
  ) : (
    <span className="flex aspect-[288/340] w-full items-center justify-center text-3xl font-black text-white" style={{ background: `hsl(${hueOf({ name })} 45% 30%)` }} aria-hidden="true">{initials(name)}</span>
  );
}

const sel = "0 0 0 3px var(--ink), 0 0 0 6px #fff";

/**
 * Roadmap fidèle à la prévision communautaire : n°0 (en ce moment, confirmé) puis deux vagues, avec les intervalles
 * entre bannières. Toucher une bannière met son marqueur en évidence dans le calendrier ; la date affichée est indicative.
 */
export default function Roadmap({ forecast, portraits, selectedId, onSelect, onShow }: {
  forecast: Forecast; portraits: ReadonlySet<string>; selectedId: string | null;
  onSelect: (item: ForecastItem) => void; onShow: (item: ForecastItem) => void;
}) {
  const tr = useTr();
  const { lang } = useLang();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const { source, items, waves } = forecast;
  const now = items.find((i) => i.order === 0);
  const picked = items.find((i) => i.eventId === selectedId);
  const waveNote = (id: string, fr: string | null) => (fr === null ? null : tr(fr, id === "vague-1" ? "Gintama collab: unlikely for us" : fr));

  const aria = (i: ForecastItem) => {
    const base = `${tr("Bannière", "Banner")} n°${i.order} : ${i.label}`;
    if (i.order === 0) return `${tr("En ce moment", "Right now")} : Kuroko MIRACLE, Kagami ZONE, ${rangeLabel({ id: i.eventId, start: i.start, end: i.end }, lang)}, ${tr("confirmé", "confirmed")}`;
    return `${base}, ${tr("théorie", "theory")}, ${rangeLabel({ id: i.eventId, start: i.start, end: null, indicative: true }, lang)}${i.uncertain ? `, ${tr("place pas sûre", "position uncertain")}` : ""}`;
  };

  return (
    <section className="panel" aria-labelledby="roadmap-h">
      <h2 id="roadmap-h" className="panel-head m-0">
        <span>{tr("Roadmap · prévision des 12 prochaines bannières", "Roadmap · forecast of the next 12 banners")}</span>
        <span className="text-[13px] font-extrabold not-italic">{tr("Théorie · dates indicatives", "Theory · indicative dates")}</span>
      </h2>

      <div className="flex flex-col gap-5 p-4 sm:p-5">
        {now && (
          <div>
            <h3 className="m-0 mb-2 text-base font-black">{tr("En ce moment · jusqu'au 25/11", "Right now · until 25/11")}</h3>
            <button type="button" aria-pressed={selectedId === now.eventId} aria-label={aria(now)} onClick={() => onSelect(now)}
              className="flex items-stretch gap-3 rounded-2xl border-[3px] border-white bg-[#eaf2ff] p-2.5 text-left shadow-[0_3px_8px_rgba(20,50,110,.25)]"
              style={{ boxShadow: selectedId === now.eventId ? sel : undefined }}>
              <span className="flex gap-2">
                <span className="block w-[76px] overflow-hidden rounded-lg"><Face name={now.name} slug={now.slug} portraits={portraits} w={76} /></span>
                {now.companion && <span className="block w-[76px] overflow-hidden rounded-lg"><Face name={now.companion.name} slug={now.companion.slug} portraits={portraits} w={76} /></span>}
              </span>
              <span className="flex flex-col justify-center gap-1.5">
                <span className="text-xs font-black text-muted">n°0 · {tr("confirmé", "confirmed")}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-black">Kuroko <VariantPill variant={now.variant} /></span>
                {now.companion && <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-black">Kagami <VariantPill variant={now.companion.variant} /></span>}
                <span className="text-xs font-extrabold text-muted">{shortDate(now.start, locale)} → {now.end ? shortDate(now.end, locale) : ""}</span>
              </span>
            </button>
          </div>
        )}

        {waves.map((w) => {
          const list = items.filter((i) => i.wave === w.id);
          return (
            <div key={w.id}>
              <h3 className="m-0 mb-2 text-base font-black">{w.id === "vague-1" ? tr(w.name, "Wave 1 · ZONE and SP") : w.id === "vague-2" ? tr(w.name, "Wave 2 · LAST GAME, the movie") : w.name}</h3>
              <ol role="group" aria-label={w.name} tabIndex={0} className="m-0 flex list-none snap-x items-stretch overflow-x-auto p-1.5 pb-3">
                {list.map((i) => {
                  const on = selectedId === i.eventId;
                  return (
                    <li key={i.order} className="flex shrink-0 snap-start items-stretch">
                      <span className="mx-1.5 inline-flex min-h-7 items-center self-center whitespace-nowrap rounded-full border-2 border-[#9fb4da] bg-white px-2.5 text-xs font-black text-[#2c3f66]" title={tr(`${i.weeksAfterPrevious} semaines après le début de la bannière précédente`, `${i.weeksAfterPrevious} weeks after the previous banner starts`)}>
                        <span aria-hidden="true">+{i.weeksAfterPrevious} {tr("sem.", "wk")}</span>
                        <span className="sr-only">{tr(`${i.weeksAfterPrevious} semaines après la bannière précédente`, `${i.weeksAfterPrevious} weeks after the previous banner`)}</span>
                      </span>
                      <button type="button" aria-pressed={on} aria-label={aria(i)} onClick={() => onSelect(i)}
                        className="flex w-[132px] flex-col overflow-hidden rounded-xl border-[3px] border-white bg-[#2a2f45] text-left shadow-[0_3px_8px_rgba(20,50,110,.3)]"
                        style={{ boxShadow: on ? sel : undefined }}>
                        <Face name={i.name} slug={i.slug} portraits={portraits} w={132} />
                        <span className="flex flex-1 flex-col gap-1 bg-navy px-2 py-2 text-white">
                          <span className="flex items-center justify-between gap-1 text-[11px] font-black text-[#c9d6f2]">
                            n°{i.order}
                            {i.uncertain && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#fde68a] px-1 text-[12px] font-black text-[#3b2300]" title={tr("Place pas sûre", "Position uncertain")} aria-hidden="true">?</span>}
                          </span>
                          <span className="text-[13px] font-black leading-tight">{i.name}</span>
                          <span><VariantPill variant={i.variant} /></span>
                          {i.nickname && <span className="text-xs font-bold italic text-[#dbe6ff]">« {i.nickname} »</span>}
                          <span className="mt-auto text-[11px] font-extrabold leading-tight text-[#c9d6f2]">≈ {shortDate(i.start, locale)}<br />{tr("indicative · théorie", "indicative · theory")}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}

        <div role="status" aria-live="polite" className="min-h-6 text-sm font-bold text-[#33466f]">
          {picked && (
            <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                {picked.order === 0
                  ? tr(`En ce moment : ${rangeLabel({ id: "x", start: picked.start, end: picked.end }, "fr")}.`, `Right now: ${rangeLabel({ id: "x", start: picked.start, end: picked.end }, "en")}.`)
                  : tr(`Bannière n°${picked.order} : ${rangeLabel({ id: "x", start: picked.start, end: null, indicative: true }, "fr")}, théorie.`, `Banner n°${picked.order}: ${rangeLabel({ id: "x", start: picked.start, end: null, indicative: true }, "en")}, theory.`)}
              </span>
              <button type="button" className="btn2 !min-h-9 !py-1 text-sm" onClick={() => onShow(picked)}>{tr("Voir dans le calendrier", "Show in calendar")}</button>
            </p>
          )}
        </div>
      </div>

      <aside aria-labelledby="roadmap-source-h" className="m-4 mt-0 rounded-2xl border-2 border-dashed border-[#9fb4da] bg-[#f4f7fd] px-4 py-3 text-[13px] leading-relaxed text-[#33466f] sm:mx-5">
        <h3 id="roadmap-source-h" className="m-0 text-sm font-black text-ink">{tr("Prévision de la communauté, non officielle", "Community forecast, not official")}</h3>
        <p className="m-0 mt-1">
          {tr("Source", "Source")} : {source.author} ; {tr("visuel", "visual")} {source.visual.replace(/^Infographie /, "")}. {tr(source.note, "Forecast, no official dates. NA version, to be confirmed in Europe · excludes the seasonal pass and pink-ticket summons.")}
        </p>
        <p className="m-0 mt-1">{tr(
          "Chaque date affichée est indicative : elle est calculée à partir des intervalles de la prévision (n°1 = fin du portail actuel, le 25 nov. 2026, puis délai entre le début d'une bannière et celui de la suivante).",
          "Every date shown is indicative: it is computed from the forecast's intervals (no. 1 = end of the current portal, 25 Nov 2026, then delay between the start of one banner and the next).")}</p>
        {waves.map((w) => { const n = waveNote(w.id, w.note); return n ? <p key={w.id} className="m-0 mt-1 font-bold">{n}</p> : null; })}
      </aside>
    </section>
  );
}
