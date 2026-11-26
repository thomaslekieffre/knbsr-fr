"use client";
import Image from "next/image";
import Link from "next/link";
import { useT, useTr } from "@/i18n";
import { getPlayer, hueOf, initials } from "@/lib/data";
import type { Player } from "@/lib/types";
import { Badge, Panel, Soon } from "@/components/ui";
import SkillVideo from "./SkillVideo";
import SkillIcon from "./SkillIcon";

/** Découpe « 「Titre」 texte 「Titre」 texte » en entrées ; sans crochets, renvoie le texte tel quel. */
export function splitTalents(text: string): { title?: string; text: string }[] {
  const parts = [...text.matchAll(/[「【\[]([^」】\]]{3,40})[」】\]]\s*([^「【\[]*)/g)];
  if (!parts.length) return [{ text }];
  return parts.map((m) => ({ title: m[1], text: m[2].trim() }));
}

const BAR_LABELS: Record<string, [string, string]> = {
  physical_ability: ["Physique", "Physical"],
  special_ability: ["Capacité spéciale", "Special ability"],
  spirit: ["Mental", "Spirit"],
  stamina: ["Endurance", "Stamina"],
  technique: ["Technique", "Technique"],
};
const TAG_BG: Record<string, string> = { Block: "var(--green)", Offense: "var(--orange)", Defense: "var(--blue-dark)" };

function nameLines(name: string): [string, string] {
  const w = name.split(" ");
  return w.length < 2 ? [name, ""] : [w.slice(0, -1).join(" "), w[w.length - 1]];
}

export default function PlayerDetail({ player: p }: { player: Player }) {
  const t = useT();
  const tr = useTr();
  const nodes = p.awakening?.nodes ?? [];
  const hue = hueOf(p);
  const bg = `hsl(${hue} 45% 36%)`;
  // Fond de la scène : dégradé aux couleurs de l'école, trame de points, rayures obliques et halo derrière le joueur.
  const stage = [
    "radial-gradient(60% 55% at 58% 62%, rgba(255,255,255,.28), transparent 70%)",
    "repeating-linear-gradient(115deg, rgba(255,255,255,.07) 0 16px, transparent 16px 44px)",
    "radial-gradient(rgba(255,255,255,.16) 1.2px, transparent 1.6px) 0 0 / 14px 14px",
    `linear-gradient(160deg, hsl(${hue} 55% 26%), hsl(${(hue + 14) % 360} 52% 42%))`,
  ].join(",");
  const schoolWord = (p.school ?? p.name).replace(/^(Lycée|Académie|Collège)\s+/i, "").split(" ")[0].toUpperCase();
  const [l1, l2] = nameLines(p.name);
  const bars = p.statsBars ? Object.entries(p.statsBars) : [];
  const max = p.statsBarsMax ?? 5;

  return (
    <article className="flex flex-col gap-6">
      <section aria-label={p.name} className="flex flex-col overflow-hidden rounded-[22px] border-[5px] border-white bg-[#f4f7fd] shadow-[0_8px_24px_rgba(20,50,110,.25)] md:flex-row">
        <div className="relative flex min-h-[560px] min-w-0 flex-1 flex-col md:min-h-[620px]" style={{ background: `linear-gradient(115deg,#F4F7FD 0 44%,transparent 44% 100%), ${stage}` }}>
          <div className="relative z-[2] flex flex-col gap-1.5 p-5 pb-0 sm:p-8 sm:pb-0 md:w-[52%]">
            <span className="flex items-center gap-2.5 text-lg font-extrabold text-[#2b3f6b]">
              <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full text-[15px] font-black text-white" style={{ background: bg }} aria-hidden="true">{(p.school ?? "?")[0]}</span>
              {p.school ?? t("common.soon")}
            </span>
            <h1 className="m-0 text-[44px] font-black leading-[.95] text-ink sm:text-[56px] lg:text-[64px]">
              {l1}{l2 && <>{" "}<br />{l2}</>}
            </h1>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {p.tags.map((tag) => <span key={tag} className="rounded-md px-3.5 py-1 text-sm font-black text-white" style={{ background: TAG_BG[tag] ?? "var(--navy)" }}>{tag}</span>)}
              {p.special && <span className="rounded-md px-3.5 py-1 text-sm font-black text-[#4a3000]" style={{ background: "var(--amber)" }}>{tr("SPÉCIAL", "SPECIAL")}</span>}
            </div>
            {p.cv && <span className="mt-2 self-start bg-[#8b2e3a] px-3 py-1 text-sm font-extrabold text-white">CV {p.cv}</span>}
            <p className="m-0 mt-1 max-w-[260px] text-base font-bold leading-snug text-[#33466f]">{p.title ?? t("common.soon")}</p>
          </div>
          <div className="relative mt-4 min-h-[300px] flex-1 overflow-hidden md:absolute md:inset-y-0 md:right-0 md:mt-0 md:w-[58%] md:min-h-0">
            <span aria-hidden="true" className="pointer-events-none absolute -right-4 top-6 select-none whitespace-nowrap text-[120px] font-black italic leading-none text-white/[.09] sm:text-[150px]" style={{ WebkitTextStroke: "2px rgba(255,255,255,.16)" }}>{schoolWord}</span>
            {p.hasHero ? (
              <Image src={`/heroes/${p.slug}.png`} alt="" fill priority sizes="(max-width:768px) 100vw, 420px" className="origin-bottom scale-[1.2] object-contain object-bottom" />
            ) : p.hasPortrait ? (
              <Image src={`/portraits/${p.slug}.png`} alt="" fill priority sizes="(max-width:768px) 100vw, 420px" className="origin-bottom scale-[1.2] object-contain object-bottom" />
            ) : (
              <span className="flex h-full items-center justify-center text-7xl font-black text-white/70" aria-hidden="true">{initials(p.name)}</span>
            )}
          </div>
        </div>

        <div className="dark-surface flex shrink-0 flex-col gap-4 p-5 text-white sm:p-7 md:w-[380px]" style={{ background: "linear-gradient(#323649,#262A3A)" }}>
          <div className="flex items-center justify-end">
            <span className="bg-[#1d63d6] px-4 py-1.5 text-lg font-black" aria-label={`${tr("Poste", "Position")} ${p.position ?? "?"}`}>{p.position ?? "?"}</span>
          </div>
          {bars.length ? (
            <dl className="m-0 flex flex-col gap-3">
              {bars.map(([k, v]) => {
                const [f, e] = BAR_LABELS[k] ?? [k, k];
                return (
                  <div key={k} className="flex items-center gap-3">
                    <dt className="w-[116px] shrink-0 text-[15px] font-bold text-[#d4dbf0] sm:w-[140px]">{tr(f, e)}</dt>
                    <dd className="m-0 grid flex-1 grid-cols-5 gap-[5px]" role="img" aria-label={`${v}/${max}`}>
                      {Array.from({ length: max }, (_, i) => <span key={i} className="h-[9px] rounded-[5px]" style={{ background: i < v ? "#27b7ff" : "#555b72" }} />)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : <p className="m-0 text-sm font-bold text-[#d4dbf0]">{tr("Barres de stats", "Stat bars")} : {t("common.soon")}</p>}
          {p.skills.length > 0 && (
            <ol className="m-0 flex list-none gap-2.5 p-0" aria-label={tr("Compétences", "Skills")}>
              {p.skills.map((s, i) => (
                <li key={i} className="flex-1">
                  {p.hasSkillIcons ? (
                    <a href={`#skill-${i + 1}`} title={s.name} aria-label={s.name} className="block rounded-full transition-transform hover:-translate-y-0.5 hover:scale-105">
                      <SkillIcon slug={p.slug} slot={s.slot ?? i + 1} className="aspect-square h-auto w-full" ring={s.isUltimate ? "#ffc53d" : "#27b7ff"} />
                    </a>
                  ) : (
                    <a href={`#skill-${i + 1}`} title={s.name} aria-label={s.name} className="flex aspect-square items-center justify-center rounded-full border-4 text-[22px] font-black text-white" style={{ borderColor: s.isUltimate ? "#ffc53d" : "#27b7ff", background: s.isUltimate ? "#a94d00" : "#3a4160" }}>{s.slot ?? i + 1}</a>
                  )}
                </li>
              ))}
            </ol>
          )}
          {p.skills.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm" aria-label={tr("Noms des compétences", "Skill names")}>
              {p.skills.map((s, i) => (
                <li key={i}>
                  <a href={`#skill-${i + 1}`} className="flex min-h-9 items-center gap-2.5 rounded-lg px-2 py-1 font-bold text-[#d4dbf0] hover:bg-white/10">
                    <span className="w-5 shrink-0 text-center font-black" style={{ color: s.isUltimate ? "#ffc53d" : "#27b7ff" }}>{s.slot ?? i + 1}</span>
                    <span className="min-w-0 flex-1">{s.name}</span>
                    {s.isUltimate && <span className="shrink-0 rounded px-1.5 text-xs font-black text-[#4a3000]" style={{ background: "var(--amber)" }}>{tr("Ultime", "Ultimate")}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto flex gap-3 pt-1">
            {nodes.length > 0 && <a className="btn2 flex-1" href="#eveil">{tr("Éveil", "Awakening")}</a>}
            <a className="btn flex-1" href="#competences">{tr("Compétences", "Skills")}</a>
          </div>
        </div>
      </section>
      <p className="-mt-3 mb-0 px-2 text-xs font-bold text-muted">{t("common.visual")}</p>

      <nav aria-label={tr("Sections de la fiche", "Profile sections")} className="flex flex-wrap gap-3">
        {([["#infos", tr("Détails", "Details")], ["#competences", tr("Compétences", "Skills")], ["#eveil", tr("Éveil", "Awakening")], ["#bonds", tr("Liens", "Bonds")], ["#skins", "Skins"]] as const).map(([h, l]) => (
          <a key={h} href={h} className="btn2 !rounded-xl !px-6 !py-2.5 !text-[17px] !not-italic">{l}</a>
        ))}
      </nav>

      <Panel id="infos" title={tr("Détails", "Details")}>
        <dl className="m-0 grid gap-x-6 gap-y-4 p-5 text-[15px] sm:grid-cols-2 sm:p-[22px] lg:grid-cols-4">
          {([
            [tr("École", "School"), p.school],
            [tr("Poste", "Position"), p.position],
            ["CV", p.cv],
            [tr("Emplacements de compétence", "Skill slots"), p.skillSlots],
          ] as [string, string | number | undefined | null][]).map(([k, v]) => (
            <div key={k}><dt className="text-[13px] font-extrabold text-muted">{k}</dt><dd className="m-0 font-black">{v ?? <Soon label={t("common.soon")} />}</dd></div>
          ))}
        </dl>
        {p.talent && (p.talent.name || p.talent.description) && (
          <div className="border-t-2 border-line p-5 sm:p-[22px]">
            <p className="m-0 font-black">Talent{p.talent.name ? ` : ${p.talent.name}` : ""}</p>
            {p.talent.description && <p className="m-0 mt-1 text-sm leading-relaxed text-muted">{p.talent.description}</p>}
          </div>
        )}
      </Panel>

      <Panel id="competences" title={tr("Compétences", "Skills")} aside={p.skillSlots != null ? `${p.skills.length}/${p.skillSlots}` : undefined}>
        {p.skills.length ? (
          <ol className="m-0 grid list-none gap-3.5 p-4 sm:p-[22px] md:grid-cols-2 xl:grid-cols-3">
            {p.skills.map((s, i) => (
              <li key={i} id={`skill-${i + 1}`} className="flex scroll-mt-24 flex-col gap-2 rounded-[14px] border-[3px] bg-[#f4f8ff] p-4" style={{ borderColor: s.isUltimate ? "var(--amber)" : "var(--line)" }}>
                {p.hasSkillIcons ? (
                  <SkillIcon slug={p.slug} slot={s.slot ?? i + 1} className="h-16 w-16" ring={s.isUltimate ? "#ffc53d" : "#27b7ff"} />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-black text-white" style={{ background: s.isUltimate ? "var(--orange)" : "var(--blue)" }} aria-hidden="true">{s.slot ?? i + 1}</span>
                )}
                <h3 className="m-0 text-xl font-black leading-tight">{s.name}</h3>
                {p.hasSkillVideos && <SkillVideo src={`/videos/${p.slug}/${s.slot ?? i + 1}.mp4`} label={`${tr("Démonstration", "Demo")} : ${s.name}`} describedBy={s.description ? `skill-desc-${i + 1}` : undefined} name={s.name} description={s.description} icon={p.hasSkillIcons ? { slug: p.slug, slot: s.slot ?? i + 1, ultimate: !!s.isUltimate } : undefined} />}
                <span className="text-xs font-extrabold uppercase" style={{ color: s.isUltimate ? "var(--orange)" : "var(--blue-deep)" }}>{s.isUltimate ? tr("Ultime", "Ultimate") : s.type ?? tr("Compétence", "Skill")}</span>
                {s.description ? <p id={`skill-desc-${i + 1}`} className="m-0 text-sm leading-relaxed text-[#33466f]">{s.description}</p> : <Soon label={`${tr("Description", "Description")} : ${t("common.soon")}`} />}
                {s.talentText && (
                  <div className="mt-1 border-t-2 border-line pt-2">
                    <p className="m-0 text-xs font-black uppercase tracking-wide text-muted">{tr("Textes de talent", "Talent texts")}</p>
                    <ul className="m-0 mt-1.5 grid list-none gap-2 p-0 text-sm leading-relaxed">
                      {splitTalents(s.talentText).map((x, j) => (
                        <li key={j}>{x.title && <strong className="font-black text-ink">「{x.title}」 </strong>}<span className="text-[#33466f]">{x.text}</span></li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : <p className="m-0 p-5"><Soon label={t("common.soon")} /></p>}
      </Panel>

      <Panel id="eveil" title={`${tr("Éveil", "Awakening")}${p.awakening?.level != null ? ` · ${tr("niveau", "level")} ${p.awakening.level}` : ""}`} aside={p.awakening?.stars != null ? `${p.awakening.stars} ${tr("étoiles sur", "stars of")} ${p.awakening.stars_max ?? "?"}` : undefined}>
        {nodes.length ? (
          <ol className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-6 px-4 py-6 sm:grid-cols-3 sm:px-[22px] lg:grid-cols-6">
            {nodes.map((n, i) => {
              const on = n.unlocked === true;
              return (
                <li key={i} className="flex flex-col items-center gap-2.5 text-center">
                  {p.hasAwakeningIcons ? (
                    <Image src={`/awakening/${p.slug}/${i + 1}.jpg`} alt="" width={96} height={96} className="h-24 w-24 rounded-full" />
                  ) : (
                    <span className="hex flex h-24 w-24 items-center justify-center text-3xl font-black" style={{ background: on ? "linear-gradient(#FFC15A,#FF8A1F)" : "#c9d3e6", color: on ? "#4a2600" : "#4f5c79" }} aria-hidden="true">{n.index ?? i + 1}</span>
                  )}
                  <span className="text-[15px] font-black leading-tight">{n.name ?? `${tr("Nœud", "Node")} ${n.index ?? i + 1}`}</span>
                  {n.effect && <span className="text-xl font-black" style={{ color: on ? "#a64b00" : "#4f5c79" }}>{n.effect}</span>}
                  {n.unlocked != null && <Badge tone={on ? "warn" : "neutral"}>{on ? tr("Débloqué", "Unlocked") : tr("Verrouillé", "Locked")}</Badge>}
                  {n.description && <span className="text-xs leading-snug text-muted">{n.description}</span>}
                </li>
              );
            })}
          </ol>
        ) : <p className="m-0 p-5"><Soon label={t("common.soon")} /></p>}
      </Panel>

      <Panel id="bonds" title={tr("Liens", "Bonds")}>
        {p.bonds.length ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-4 sm:p-[22px]">
            {p.bonds.map((b) => (
              <li key={b.name} className="rounded-xl border-2 border-line bg-soft px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold">{b.name}{b.progress ? ` · ${b.progress}` : ""}</span>
                  <span className="font-black" style={{ color: b.activated ? "var(--green)" : "var(--muted)" }}>{b.activated ? tr("Activé", "Active") : b.activated === false ? tr("Non activé", "Inactive") : ""}</span>
                </div>
                <p className="m-0 mt-1 text-sm text-muted">
                  {b.members.length ? b.members.map((m, i) => (
                    <span key={m}>{i > 0 && ", "}{getPlayerLink(b.memberSlugs[i]) ? <Link className="font-bold text-blue-deep underline" href={`/players/${b.memberSlugs[i]}`}>{m}</Link> : m}</span>
                  )) : tr("Membres non relevés", "Members not collected")}
                </p>
                {b.description && <p className="m-0 mt-1 text-sm">{b.description}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="m-0 p-5"><Soon label={t("common.soon")} /></p>}
      </Panel>

      <Panel id="skins" title="Skins">
        {p.skins && p.skins.length ? (
          <ul className="m-0 grid list-none gap-3 p-4 sm:grid-cols-2 sm:p-[22px] lg:grid-cols-3">
            {p.skins.map((k) => (
              <li key={k.name} className="overflow-hidden rounded-xl border-2 border-line bg-soft">
                {k.image && <Image src={k.image} alt={k.name} width={290} height={262} className="h-auto w-full" />}
                <div className="px-4 pt-3 font-extrabold">{k.name}</div>
                <div className="mt-1 flex flex-wrap gap-2 px-4 pb-3 text-sm">
                  {k.rarity && <Badge tone="warn">{k.rarity}</Badge>}
                  {k.bonus && <span className="font-bold text-muted">{k.bonus}</span>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="m-0 p-5"><Soon label={t("common.soon")} /></p>}
      </Panel>

      {p.unreadable && p.unreadable.length > 0 && (
        <Panel id="notes" title={tr("Notes de relevé", "Collection notes")}>
          <div className="p-5 text-sm text-muted">
            <p className="m-0">{tr("Limites de la lecture des captures (textes tronqués par le jeu, éléments déduits).", "Limits of the screenshot reading (texts truncated by the game, inferred elements).")}</p>
            <ul className="mb-0 mt-2 list-disc pl-5">{p.unreadable.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        </Panel>
      )}
    </article>
  );
}

// Un lien n'est affiché que si le joueur existe dans le catalogue.
const getPlayerLink = (slug?: string) => (slug ? getPlayer(slug) : undefined);
