"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { TrTitleBar } from "./TitleBar";

export default function NotFoundContent() {
  const t = useT();
  return (
    <>
      <TrTitleBar kicker={["ERREUR 404", "ERROR 404"]} title={["Page introuvable", "Page not found"]} />
      <div className="panel mx-auto w-full max-w-xl text-center">
        <div className="panel-head justify-center">{t("notfound.title")}</div>
        <div className="flex flex-col items-center gap-5 p-8">
          <span className="text-[88px] font-black italic leading-none text-blue" aria-hidden="true">404</span>
          <p className="m-0 text-lg font-bold">{t("notfound.text")}</p>
          <Link href="/" className="btn">{t("notfound.home")}</Link>
        </div>
      </div>
    </>
  );
}
