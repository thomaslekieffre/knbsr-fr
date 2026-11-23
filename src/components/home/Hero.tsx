"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useT, useTr } from "@/i18n";
import { pickHero } from "@/lib/home";

export type HeroPlayer = { slug: string; name: string };

const LAST_KEY = "kgg-hero-last";
const FADE_MS = 350;

const readLast = () => { try { return sessionStorage.getItem(LAST_KEY); } catch { return null; } };
const writeLast = (slug: string) => { try { sessionStorage.setItem(LAST_KEY, slug); } catch { /* stockage indisponible : on ignore */ } };

function HeroImage({ player, priority, className, onLoad }: { player: HeroPlayer; priority?: boolean; className: string; onLoad?: () => void }) {
  return (
    <Image
      src={`/heroes/${player.slug}.jpg`}
      alt={player.name}
      width={860}
      height={890}
      priority={priority}
      onLoad={onLoad}
      sizes="(min-width: 1024px) 400px, 340px"
      className={`absolute bottom-0 left-1/2 h-[104%] w-auto max-w-none -translate-x-1/2 lg:left-auto lg:right-[-10px] lg:h-[112%] lg:translate-x-0 lg:[-webkit-mask-image:linear-gradient(to_right,transparent_0,#000_20%)] lg:[mask-image:linear-gradient(to_right,transparent_0,#000_20%)] ${className}`}
    />
  );
}

/**
 * Héros : panneau clair + grande diagonale rouge à droite ; grand visuel d'un joueur qui déborde en bas/à droite.
 * Le serveur rend `player` (statique) ; au montage le client tire un joueur de `pool` (hors dernier affiché),
 * précharge son image puis fait un fondu court (sans fondu si prefers-reduced-motion).
 */
export default function Hero({ player, pool }: { player: HeroPlayer | null; pool: HeroPlayer[] }) {
  const t = useT();
  const tr = useTr();
  const [shown, setShown] = useState<HeroPlayer | null>(player);
  const [next, setNext] = useState<HeroPlayer | null>(null);
  const [fading, setFading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const drawn = useRef(false);
  useEffect(() => {
    if (drawn.current) return; // un seul tirage par chargement (le mode strict de dev monte deux fois)
    drawn.current = true;
    const pick = pickHero(pool, readLast(), Math.random);
    if (!pick) return;
    writeLast(pick.slug);
    // Hors du corps synchrone de l'effet (après l'hydratation) : pas de rendu en cascade.
    setTimeout(() => { if (pick.slug !== player?.slug) setNext(pick); }, 0);
  }, [pool, player]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Appelé quand l'image tirée est chargée (et donc prête à être montrée sans clignotement).
  const reveal = () => {
    if (!next) return;
    setFading(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => { setShown(next); setNext(null); setFading(false); }, reduced ? 0 : FADE_MS);
  };

  return (
    <section aria-labelledby="home-hero-h" className="hero-bg grid overflow-hidden rounded-[22px] border-[5px] border-white shadow-[0_8px_24px_rgba(20,50,110,.25)] lg:grid-cols-[1.15fr_1fr]">
      <div className="relative z-[2] flex flex-col justify-center gap-3.5 px-6 py-8 sm:px-[38px] sm:py-[34px]">
        <h2 id="home-hero-h" className="m-0 text-[34px] font-black leading-[.98] text-ink sm:text-5xl lg:text-[54px]">{t("home.hero.title")}</h2>
        <p className="m-0 max-w-[460px] text-base leading-normal text-[#3a4e7a] sm:text-[17px]">{t("home.hero.lead")}</p>
        <div className="mt-1.5 flex flex-wrap gap-3">
          <Link href="/players" className="btn">{t("home.hero.players")}</Link>
          <Link href="/tier-list" className="btn2">{t("home.hero.tier")}</Link>
        </div>
      </div>
      <div className="relative min-h-[300px] sm:min-h-[330px]">
        {shown && <HeroImage key={shown.slug} player={shown} priority className="" />}
        {next && (
          <HeroImage
            key={next.slug}
            player={next}
            onLoad={reveal}
            className={`transition-opacity duration-[350ms] motion-reduce:transition-none ${fading ? "opacity-100" : "opacity-0"}`}
          />
        )}
        {(fading ? next : shown) && (
          <Link
            href={`/players/${(fading ? next : shown)!.slug}`}
            style={{ color: "#fff" }}
            className="absolute bottom-3 left-1/2 z-[3] min-h-11 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#12203c]/85 px-4 py-2.5 text-sm font-extrabold no-underline hover:bg-[#12203c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white lg:left-auto lg:right-4 lg:translate-x-0"
          >
            {tr(`Voir la fiche de ${(fading ? next : shown)!.name}`, `See ${(fading ? next : shown)!.name}'s profile`)}
          </Link>
        )}
      </div>
    </section>
  );
}
