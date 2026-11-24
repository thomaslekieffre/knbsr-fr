"use client";
import { useState } from "react";
import { useLang, useTr } from "@/i18n";
import { Badge, Notice, Panel } from "@/components/ui";
import { useToday } from "@/components/events/calendarUi";
import { codeStatus, sortCodes, type GiftCode } from "@/lib/codes";

function CopyButton({ code }: { code: string }) {
  const tr = useTr();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* presse-papiers indisponible */ }
  };
  return <button type="button" className="btn2 !min-h-11 !px-4 !py-1.5" onClick={copy}>{done ? tr("Copié ✓", "Copied ✓") : tr("Copier", "Copy")}</button>;
}

export default function CodesView({ codes }: { codes: GiftCode[] }) {
  const tr = useTr();
  const { lang } = useLang();
  const today = useToday();
  const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  // Avant l'hydratation (today = null) on garde l'ordre des données et on n'affiche aucun statut.
  const list = today ? sortCodes(codes, today) : codes;

  return (
    <>
      <Notice tone="info" title={tr("Comment utiliser un code", "How to redeem a code")}>
        <p className="m-0">{tr(
          "Dans le jeu : onglet « Gift Code Redeem », saisis le code (majuscules, tel qu'écrit) puis valide. Un code est valable une fois par compte.",
          "In game: open the “Gift Code Redeem” tab, enter the code exactly as written, then confirm. A code works once per account.")}</p>
        <p className="m-0">{tr(
          "Les codes viennent de listes communautaires (Gach'Actu pour les dates de fin, MEmu pour les récompenses) ; le compte officiel X @KBSR_EU n'a pas pu être lu. Les dates sont celles de ces sources, nous n'avons pas encore testé les codes en jeu.",
          "Codes come from community lists (Gach'Actu for end dates, MEmu for rewards); the official X account @KBSR_EU could not be read. Dates are those of these sources; we have not tested the codes in game yet.")}</p>
      </Notice>

      <Panel title={tr("Codes cadeau", "Gift codes")} aside={`${codes.length}`}>
        <ul className="m-0 grid list-none gap-0 p-0">
          {list.map((c) => {
            const st = today ? codeStatus(c, today) : null;
            const expired = st?.state === "expired";
            return (
              <li key={c.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-line p-4 last:border-b-0">
                <div className="min-w-[200px] flex-1">
                  <p className={`m-0 font-mono text-xl font-black tracking-wide ${expired ? "text-muted line-through" : "text-ink"}`}>{c.code}</p>
                  <p className="m-0 mt-1 text-sm text-muted">
                    {c.reward ?? tr("Récompense non précisée", "Reward not specified")} · {c.region === "eu" ? "EU" : c.region === "global" ? tr("serveur global/NA", "global/NA server") : tr("serveur non précisé", "server not specified")} ·{" "}
                    <a href={c.source} rel="noopener noreferrer" target="_blank">{tr("source", "source")}</a>
                  </p>
                </div>
                <div className="grid justify-items-start gap-1 sm:justify-items-end">
                  {st?.state === "expired" && <Badge tone="warn">{tr("Périmé", "Expired")}</Badge>}
                  {st?.state === "limited" && <Badge tone="info">{tr("Actif · durée limitée", "Active · limited time")}</Badge>}
                  {st?.state === "permanent" && <Badge tone="ok">✓ {tr("Actif · permanent", "Active · permanent")}</Badge>}
                  {st?.state === "open" && <Badge tone="ok">✓ {tr("Actif", "Active")}</Badge>}
                  {st?.state === "unverified" && <Badge tone="neutral">? {tr("Non vérifié sur EU", "Unverified on EU")}</Badge>}
                  {c.expires && st && (
                    <span className="text-sm font-bold text-ink">
                      {st.state === "expired"
                        ? tr(`Fini le ${fmt(c.expires)}`, `Ended ${fmt(c.expires)}`)
                        : st.daysLeft === 0
                          ? tr(`Dernier jour : ${fmt(c.expires)}`, `Last day: ${fmt(c.expires)}`)
                          : tr(`Jusqu'au ${fmt(c.expires)} (${st.daysLeft} j)`, `Until ${fmt(c.expires)} (${st.daysLeft} d)`)}
                    </span>
                  )}
                  {!c.expires && st && (st.state === "open" || st.state === "unverified") && <span className="text-sm text-muted">{tr("Fin inconnue", "End date unknown")}</span>}
                </div>
                {!expired && <CopyButton code={c.code} />}
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
