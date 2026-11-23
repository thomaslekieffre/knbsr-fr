"use client";
import Image from "next/image";
import Link from "next/link";
import { useT } from "@/i18n";

export type HeroPlayer = { slug: string; name: string };

/** Héros : panneau clair + grande diagonale rouge à droite ; grand visuel d'un joueur qui déborde en bas/à droite. */
export default function Hero({ player }: { player: HeroPlayer | null }) {
  const t = useT();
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
        {player && (
          <Image
            src={`/heroes/${player.slug}.jpg`}
            alt={player.name}
            width={860}
            height={890}
            priority
            sizes="(min-width: 1024px) 400px, 340px"
            className="absolute bottom-0 left-1/2 h-[104%] w-auto max-w-none -translate-x-1/2 lg:left-auto lg:right-[-10px] lg:h-[112%] lg:translate-x-0 lg:[-webkit-mask-image:linear-gradient(to_right,transparent_0,#000_20%)] lg:[mask-image:linear-gradient(to_right,transparent_0,#000_20%)]"
          />
        )}
      </div>
    </section>
  );
}
