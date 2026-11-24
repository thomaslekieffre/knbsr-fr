"use client";
import { useState } from "react";
import { useTr } from "@/i18n";
import { renderTierlistPng } from "@/lib/tierImage";
import type { UserTierlist } from "@/lib/userTierlist";
import type { TierPlayer } from "./parts";

/** Export PNG de la liste (dessin canvas local) ; message d'état accessible. */
export default function ExportButton({ list, players, disabled }: { list: UserTierlist; players: Record<string, TierPlayer>; disabled?: boolean }) {
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const run = async () => {
    setBusy(true);
    setMsg("");
    try {
      const scopeName = list.scope === "global" ? tr("Globale", "Global") : list.scope;
      const blob = await renderTierlistPng(list.tiers, players, {
        title: list.title,
        subtitle: `${scopeName}${list.author ? ` · ${tr("par", "by")} ${list.author}` : ""}`,
        empty: tr("Aucun joueur", "No player"),
        footer: tr("Tier list de fan, non officielle · Kuroko's Global Guide", "Unofficial fan tier list · Kuroko's Global Guide"),
      }, 1);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(list.title.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tier-list")}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setMsg(tr("Image PNG téléchargée.", "PNG image downloaded."));
    } catch {
      setMsg(tr("Impossible de générer l'image sur cet appareil.", "Could not generate the image on this device."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="btn2 !py-2.5" onClick={run} disabled={disabled || busy}>{busy ? tr("Génération…", "Generating…") : tr("Exporter en PNG", "Export as PNG")}</button>
      <span className="sr-only" role="status" aria-live="polite">{msg}</span>
      {msg && <span aria-hidden="true" className="self-center text-sm font-bold text-muted">{msg}</span>}
    </>
  );
}
