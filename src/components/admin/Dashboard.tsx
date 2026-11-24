"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Panel } from "@/components/ui";
import { copyText } from "@/lib/clipboard";
import { adminGet, adminPost } from "./api";
import { LoadState, OutcomeNotice, useLoad, type Outcome } from "./ui";

type State = {
  counts: Record<"players" | "manualPlayers" | "events" | "manualEvents" | "hiddenEvents" | "codes" | "patches" | "community" | "guides", number>;
  git: { available: boolean; branch: string | null; remote: string | null; hasUpstream: boolean; ahead: number | null; files: { path: string; code: string; publishable: boolean }[]; pushCommand: string | null };
};
type PublishResult = { ok: true; commit: string; files: string[] } | { ok: false; error: string };

const CARDS: [keyof State["counts"], string, string][] = [
  ["players", "Joueurs", "/admin/joueurs"], ["events", "Événements affichés", "/admin/evenements"], ["codes", "Codes cadeau", "/admin/codes"],
  ["patches", "Patchs de tier list", "/admin/tier-lists"], ["community", "Tier lists communautaires", "/admin/tier-lists"], ["guides", "Guides", "/admin/guides"],
];

export default function Dashboard() {
  const { data, error, loading, reload } = useLoad(() => adminGet<State>("state"));
  const [message, setMessage] = useState("Contenu : mise à jour depuis l'admin");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [pushCmd, setPushCmd] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const publish = async () => {
    setBusy(true);
    setOutcome(null);
    try {
      const r = await adminPost<PublishResult>("publish", { message });
      if (r.ok) {
        setOutcome({ kind: "ok", text: `Commit local créé (${r.commit}) : ${r.files.length} fichier(s). Rien n'a été envoyé en ligne.`, details: r.files });
        const fresh = await adminGet<State>("state");
        setPushCmd(fresh.git.pushCommand ?? "none");
        await reload();
      } else setOutcome({ kind: "error", text: r.error });
    } catch (e) {
      setOutcome({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const g = data?.git;
  const publishable = g?.files.filter((f) => f.publishable) ?? [];
  const others = g?.files.filter((f) => !f.publishable) ?? [];
  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={loading} error={error} />
      {data && (
        <>
          <Panel title="Contenu du site">
            <ul className="m-0 grid list-none gap-3 p-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))]">
              {CARDS.map(([k, label, href]) => (
                <li key={k} className="rounded-xl border-2 border-line bg-soft p-4">
                  <Link href={href} className="block font-bold text-blue-deep">
                    <span className="block text-3xl font-black text-ink">{data.counts[k]}</span>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="m-0 px-5 pb-5 text-sm font-bold text-muted">
              {data.counts.manualPlayers} fiche(s) joueur manuelle(s), {data.counts.manualEvents} événement(s) manuel(s), {data.counts.hiddenEvents} événement(s) masqué(s).
            </p>
          </Panel>

          <Panel title="Publier" aside={g?.available ? <Badge tone={g.remote ? "ok" : "warn"}>{g.remote ? `remote : ${g.remote}` : "aucun remote"}</Badge> : undefined}>
            <div className="flex flex-col gap-4 p-5">
              {!g?.available ? <p className="m-0 font-bold">Ce dossier n&apos;est pas un dépôt git.</p> : (
                <>
                  <p className="m-0 flex flex-wrap items-center gap-2 text-sm font-bold">
                    <span>Branche :</span><Badge tone="info">{g.branch ?? "?"}</Badge>
                    <span>En avance sur le remote :</span><Badge tone={g.ahead ? "warn" : "neutral"}>{g.ahead === null ? (g.remote ? "inconnu (pas de suivi)" : "aucun remote") : `${g.ahead} commit(s)`}</Badge>
                  </p>
                  <div>
                    <h3 className="m-0 mb-2 text-base font-black">Fichiers modifiés non commités ({g.files.length})</h3>
                    {g.files.length === 0 ? <p className="m-0 text-sm font-bold text-muted">Rien à publier : tout est commité.</p> : (
                      <ul className="m-0 grid list-none gap-1 p-0 text-sm font-bold">
                        {publishable.map((f) => <li key={f.path} className="break-all"><Badge tone="ok">{f.code}</Badge> {f.path}</li>)}
                        {others.map((f) => <li key={f.path} className="break-all text-muted"><Badge>{f.code}</Badge> {f.path} <em>(hors liste blanche : non inclus dans « Publier »)</em></li>)}
                      </ul>
                    )}
                  </div>
                  <label className="field max-w-[640px]">Message du commit (200 caractères maximum)
                    <input className="input" value={message} maxLength={200} onChange={(e) => setMessage(e.target.value)} />
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" className="btn !py-2.5" onClick={publish} disabled={busy || publishable.length === 0 || !message.trim()}>{busy ? "Publication…" : `Publier (${publishable.length} fichier${publishable.length > 1 ? "s" : ""})`}</button>
                    <span className="text-sm font-bold text-muted">Crée un commit local (git add + git commit). Aucun push.</span>
                  </div>
                  <OutcomeNotice outcome={outcome} />
                  {(pushCmd || (g.ahead ?? 0) > 0) && pushCmd !== "none" && g.pushCommand && (
                    <div className="rounded-2xl border-[3px] border-line bg-soft p-4">
                      <p className="m-0 mb-2 text-sm font-black">Pour mettre en ligne, lance toi-même dans un terminal :</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <code className="rounded-lg bg-white px-3 py-2 font-bold">{g.pushCommand}</code>
                        <button type="button" className="btn2 !min-h-[44px] !py-1.5" onClick={async () => { setCopied(await copyText(g.pushCommand!)); }}>{copied ? "Copié" : "Copier"}</button>
                      </div>
                    </div>
                  )}
                  {!g.remote && (
                    <p className="m-0 rounded-2xl border-[3px] border-[#ffd9a8] bg-[#fff4e6] p-4 text-sm font-bold text-[#5a3a12]">
                      Aucun dépôt distant n&apos;est configuré : ajoute-le avec <code>git remote add origin https://github.com/&lt;compte&gt;/&lt;depot&gt;.git</code>, puis <code>git push -u origin {g.branch ?? "main"}</code>.
                    </p>
                  )}
                </>
              )}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
