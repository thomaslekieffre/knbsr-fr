"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useT, useTr } from "@/i18n";
import { pickHero } from "@/lib/home";

export type HeroPlayer = { slug: string; name: string };

const LAST_KEY = "kgg-hero-last";

const readLast = () => { try { return sessionStorage.getItem(LAST_KEY); } catch { return null; } };
const writeLast = (slug: string) => { try { sessionStorage.setItem(LAST_KEY, slug); } catch { /* stockage indisponible : on ignore */ } };

/**
 * Héros : panneau clair + grande diagonale rouge à droite ; grand visuel (détouré) d'un joueur tiré au hasard.
 * Rien n'est rendu côté serveur pour le visuel : au montage, le client tire un joueur (hors dernier affiché), charge
 * l'image (cachée tant qu'elle n'est pas chargée), puis la fait entrer (glissé + flou + reflet). Plus aucun « premier joueur » qui clignote avant le bon.
 * Sans animation si prefers-reduced-motion (règle globale).
 */
export default function Hero({ pool }: { pool: HeroPlayer[] }) {
  const t = useT();
  const tr = useTr();
  const [picked, setPicked] = useState<HeroPlayer | null>(null);
  const [ready, setReady] = useState(false); // l'image est chargée : on peut la faire entrer
  const drawn = useRef(false);

  useEffect(() => {
    if (drawn.current) return; // un seul tirage par chargement (le mode strict de dev monte deux fois)
    drawn.current = true;
    const pick = pickHero(pool, readLast(), Math.random);
    if (!pick) return;
    writeLast(pick.slug);
    setTimeout(() => setPicked(pick), 0); // après l'hydratation, hors du corps synchrone de l'effet
  }, [pool]);

  return (
    <section aria-labelledby="home-hero-h" className="hero-bg grid overflow-hidden rounded-[22px] border-[5px] border-white shadow-[0_8px_24px_rgba(20,50,110,.25)] lg:grid-cols-[1.15fr_1fr]">
      <div className="relative z-[2] flex flex-col justify-center gap-3.5 px-6 py-8 sm:px-[38px] sm:py-[34px]">
        <h2 id="home-hero-h" className="rise m-0 text-[34px] font-black leading-[.98] text-ink sm:text-5xl lg:text-[54px]">{t("home.hero.title")}</h2>
        <p className="rise m-0 max-w-[460px] text-base leading-normal text-[#3a4e7a] sm:text-[17px]" style={{ "--d": "120ms" } as React.CSSProperties}>{t("home.hero.lead")}</p>
        <div className="rise mt-1.5 flex flex-wrap gap-3" style={{ "--d": "240ms" } as React.CSSProperties}>
          <Link href="/players" className="btn">{t("home.hero.players")}</Link>
          <Link href="/tier-list" className="btn2">{t("home.hero.tier")}</Link>
        </div>
      </div>
      <div className="relative min-h-[300px] overflow-hidden sm:min-h-[330px]">
        {picked && (
          <div key={picked.slug} className={`absolute inset-0 ${ready ? "hero-in hero-shine" : "opacity-0"}`}>
            <div className="hero-float absolute inset-0">
              <Image
                src={`/heroes/${picked.slug}.png`}
                alt={picked.name}
                onLoad={() => setReady(true)}
                width={900}
                height={715}
                priority
                sizes="(min-width: 1024px) 520px, 420px"
                className="absolute inset-0 h-full w-full max-w-none object-contain object-bottom lg:object-right-bottom"
              />
            </div>
            <Link
              href={`/players/${picked.slug}`}
              style={{ color: "#fff" }}
              className="chip-pop absolute bottom-3 left-1/2 z-[3] min-h-11 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#12203c]/85 px-4 py-2.5 text-sm font-extrabold no-underline hover:bg-[#12203c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white lg:left-auto lg:right-4 lg:translate-x-0"
            >
              {tr(`Voir la fiche de ${picked.name}`, `See ${picked.name}'s profile`)}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
