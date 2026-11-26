"use client";
import Link from "next/link";
import { useT, useTr } from "@/i18n";
import BallIcon from "./icons/BallIcon";
import LangToggle from "./LangToggle";

/** Barre de titre de page : pastille ronde + bandeau incliné (+ bascule FR/EN). h1 = titre. */
export default function TitleBar({ kicker, title, backHref, heading = true }: { kicker: string; title: string; backHref?: string; heading?: boolean }) {
  const t = useT();
  const circle = "z-[1] flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full border-4 border-blue bg-white";
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center">
        {backHref ? (
          <Link href={backHref} className={circle} aria-label={t("nav.back")}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#236fe6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7M7 12h13" /></svg>
          </Link>
        ) : (
          <span className={circle} aria-hidden="true">
            <BallIcon size={36} />
          </span>
        )}
        <div className="titlebar min-w-0">
          <span className="text-[15px] font-black uppercase tracking-[.06em]">{kicker}</span>
          {heading ? <h1 className="m-0 text-xl font-extrabold italic sm:text-[23px]">{title}</h1> : <p className="m-0 text-xl font-extrabold italic sm:text-[23px]">{title}</p>}
        </div>
      </div>
      <LangToggle />
    </div>
  );
}

/** Variante bilingue : kicker et title sont des paires [fr, en]. */
export function TrTitleBar({ kicker, title, backHref, heading = true }: { kicker: [string, string]; title: [string, string]; backHref?: string; heading?: boolean }) {
  const tr = useTr();
  return <TitleBar kicker={tr(...kicker)} title={tr(...title)} backHref={backHref} heading={heading} />;
}
