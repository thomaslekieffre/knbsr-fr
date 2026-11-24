"use client";
import Link from "next/link";
import { useState } from "react";
import { useTr } from "@/i18n";
import { Panel } from "@/components/ui";
import { copyText } from "@/lib/clipboard";
import { countPlayers, sharePath, type UserTierlist } from "@/lib/userTierlist";
import ExportButton from "./ExportButton";
import type { TierPlayer } from "./parts";

/** Partage d'une liste : lien (donnée dans le fragment d'URL, jamais envoyée à un serveur), page de lecture, copie. */
export function SharePanel({ list, players }: { list: UserTierlist; players: Record<string, TierPlayer> }) {
  const tr = useTr();
  const [msg, setMsg] = useState("");
  const n = countPlayers(list.tiers);
  const path = n > 0 ? sharePath(list) : null;
  const copy = async () => {
    if (!path) return;
    const ok = await copyText(`${window.location.origin}${path}`);
    setMsg(ok ? tr("Lien copié.", "Link copied.") : tr("Copie impossible : sélectionne le lien ci-dessus et copie-le à la main.", "Could not copy: select the link above and copy it by hand."));
  };
  return (
    <Panel title={tr("Partager", "Share")}>
      <div className="flex flex-col gap-3 p-5">
        {n === 0 ? <p className="m-0 font-bold text-muted">{tr("Place au moins un joueur pour obtenir un lien de partage.", "Place at least one player to get a share link.")}</p>
          : path === null ? <p className="m-0 font-bold text-[#8f4300]">{tr("Cette liste est trop grande pour tenir dans un lien.", "This list is too large to fit in a link.")}</p>
          : (
            <>
              <label className="field">{tr("Lien de partage (les données sont dans le lien, rien n'est envoyé à un serveur)", "Share link (the data lives in the link, nothing is sent to a server)")}
                <input className="input" readOnly value={path} onFocus={(e) => e.currentTarget.select()} aria-label={tr("Lien de partage", "Share link")} />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn !py-2.5" onClick={copy}>{tr("Copier le lien", "Copy link")}</button>
                <Link href={path} className="btn2 !py-2.5">{tr("Ouvrir la page de partage", "Open the share page")}</Link>
                <ExportButton list={list} players={players} />
              </div>
            </>
          )}
        <p className="m-0 text-sm font-bold text-muted" role="status" aria-live="polite">{msg}</p>
        <p className="m-0 text-sm text-muted">{tr("Envoie ce lien à l'équipe sur Discord si tu veux la voir dans la galerie communautaire (publication manuelle pour l'instant).", "Send this link to the team on Discord if you want it in the community gallery (manual publishing for now).")}</p>
      </div>
    </Panel>
  );
}
