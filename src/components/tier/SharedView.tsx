"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useTr } from "@/i18n";
import { Badge, Notice } from "@/components/ui";
import { copyText } from "@/lib/clipboard";
import { useHash, useHydrated } from "@/lib/useBrowser";
import { useLocalStorage } from "@/lib/useLocalStorage";
import {
  CURRENT_KEY, LISTS_KEY, CREATE_PATH, countPlayers, dataFromHash, decodeTierlist, newId, parseLocalLists,
  type KnownPlayers, type LocalTierlist, type TierlistError,
} from "@/lib/userTierlist";
import { TierBoard, type TierPlayer } from "./parts";

const NO_LISTS: unknown[] = [];

export default function SharedView({ players }: { players: Record<string, TierPlayer> }) {
  const hydrated = useHydrated();
  const tr = useTr();
  if (!hydrated) return <p className="m-0 font-bold text-muted" role="status">{tr("Chargement de la tier list…", "Loading the tier list…")}</p>;
  return <Loaded players={players} />;
}

function Loaded({ players }: { players: Record<string, TierPlayer> }) {
  const tr = useTr();
  const hash = useHash();
  const known: KnownPlayers = useMemo(() => new Map(Object.values(players).map((p) => [p.slug, p.position])), [players]);
  const [rawLists, setRawLists] = useLocalStorage<unknown[]>(LISTS_KEY, NO_LISTS);
  const [, setCurrentId] = useLocalStorage<string>(CURRENT_KEY, "");
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const data = dataFromHash(hash);
  const res = useMemo(() => decodeTierlist(data, known), [data, known]);

  const ERR: Record<TierlistError, [string, string]> = {
    empty: ["Ce lien ne contient aucune tier list.", "This link contains no tier list."],
    "too-large": ["Les données de ce lien sont trop volumineuses : elles ont été refusées.", "The data in this link is too large: it was rejected."],
    "bad-encoding": ["Le lien est incomplet ou abîmé (copie tronquée ?).", "The link is incomplete or damaged (truncated copy?)."],
    "bad-format": ["Le contenu du lien n'a pas le bon format.", "The link content has the wrong format."],
    "bad-version": ["Ce lien vient d'une version du site que je ne sais pas lire.", "This link comes from a version of the site that cannot be read."],
    "bad-scope": ["Le périmètre indiqué dans le lien est inconnu.", "The scope in the link is unknown."],
    "bad-text": ["Le titre ou l'auteur du lien est invalide.", "The title or author in the link is invalid."],
    "unknown-player": ["Le lien cite un joueur que le site ne connaît pas.", "The link mentions a player the site does not know."],
    "wrong-position": ["Le lien place un joueur dans un poste qui n'est pas le sien.", "The link places a player in a position that is not theirs."],
    duplicate: ["Le lien place le même joueur deux fois.", "The link places the same player twice."],
    "too-many": ["Le lien contient trop de joueurs.", "The link contains too many players."],
  };

  if (!res.ok) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Notice tone="warn" title={tr("Tier list illisible", "Unreadable tier list")}><p className="m-0">{tr(...ERR[res.error])}</p></Notice>
        <Link href={CREATE_PATH} className="btn !py-2.5">{tr("Créer ma tier list", "Create my tier list")}</Link>
      </div>
    );
  }
  const list = res.value;
  const n = countPlayers(list.tiers);

  const copy = async () => {
    const ok = await copyText(window.location.href);
    setMsg(ok ? tr("Lien copié.", "Link copied.") : tr("Copie impossible : copie l'adresse de la page à la main.", "Could not copy: copy the page address by hand."));
  };
  const save = () => {
    const entry: LocalTierlist = { ...list, id: newId(), updated: Date.now() };
    setRawLists([entry, ...parseLocalLists(rawLists, known)].slice(0, 50));
    setCurrentId(entry.id);
    setSaved(true);
    setMsg(tr("Enregistrée dans « Mes tier lists » (ce navigateur).", "Saved in “My tier lists” (this browser)."));
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2 rounded-2xl border-[3px] border-white bg-white p-5 shadow-[0_4px_14px_rgba(20,50,110,.15)]">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 break-words text-2xl font-black italic">{list.title}</h2>
          <Badge tone="info">{list.scope === "global" ? tr("Globale", "Global") : list.scope}</Badge>
          <Badge tone="neutral">{n} {tr(n > 1 ? "joueurs" : "joueur", n > 1 ? "players" : "player")}</Badge>
        </div>
        <p className="m-0 text-sm font-bold text-muted">{list.author ? `${tr("par", "by")} ${list.author} · ` : ""}{tr("Tier list partagée par lien : elle n'est pas officielle.", "Tier list shared by link: it is not official.")}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <button type="button" className="btn !py-2.5" onClick={copy}>{tr("Copier le lien", "Copy link")}</button>
          <Link href={`${CREATE_PATH}${hash}`} className="btn2 !py-2.5">{tr("Dupliquer pour la modifier", "Duplicate to edit")}</Link>
          <button type="button" className="btn2 !py-2.5" onClick={save} disabled={saved}>{tr("Enregistrer dans mes listes", "Save to my lists")}</button>
          <ExportSlot list={list} players={players} />
        </div>
        <p className="m-0 text-sm font-bold text-muted" role="status" aria-live="polite">{msg}</p>
      </section>
      <TierBoard tiers={list.tiers} players={players} />
    </div>
  );
}

/** Emplacement de l'export image (ajouté dans le commit suivant). */
function ExportSlot(_props: { list: unknown; players: unknown }) {
  void _props;
  return null;
}
