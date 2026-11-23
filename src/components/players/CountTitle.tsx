"use client";
import TitleBar from "@/components/TitleBar";
import { useT, useTr } from "@/i18n";

export default function CountTitle({ n }: { n: number }) {
  const t = useT();
  const tr = useTr();
  return <TitleBar kicker={t("nav.players").toUpperCase()} title={`${n} ${tr("persos · version EU", "characters · EU version")}`} />;
}
