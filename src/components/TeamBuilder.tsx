"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useT, useTr } from "@/i18n";
import { getPlayer, hueOf, initials, players } from "@/lib/data";
import { parseTeam, schoolGroups, serializeTeam, teamBonds, TEAM_SIZE } from "@/lib/team";
import type { Player } from "@/lib/types";
import { Badge, Card, Notice, PageHeader } from "./ui";

// Emplacements sur le demi-terrain (en %), disposition en triangle.
const SPOTS = [
  { left: "50%", top: "22%" },
  { left: "22%", top: "62%" },
  { left: "78%", top: "62%" },
];

export default function TeamBuilder() {
  const t = useT();
  const tr = useTr();
  const router = useRouter();
  const params = useSearchParams();
  const slugs = parseTeam(params.get("t"));
  const team = slugs.map((s) => getPlayer(s)).filter((p): p is Player => !!p);
  const [msg, setMsg] = useState("");
  const live = useRef<HTMLParagraphElement>(null);

  function setSlot(i: number, slug: string) {
    const next = [...slugs];
    next[i] = slug;
    const s = serializeTeam(next);
    router.replace(s ? `/team?t=${s}` : "/team", { scroll: false });
  }
  const say = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };
  const url = () => `${window.location.origin}/team${serializeTeam(slugs) ? `?t=${serializeTeam(slugs)}` : ""}`;

  async function copy(text: string, ok: string) {
    try { await navigator.clipboard.writeText(text); say(ok); } catch { say(tr("Copie impossible : copie manuelle requise.", "Copy failed: please copy manually.")); }
  }
  const asText = () =>
    [`Kuroba Builder — ${tr("Équipe 3v3", "3v3 team")}`, ...team.map((p) => `- ${p.name} (${p.position ?? "?"}${p.school ? `, ${p.school}` : ""})`), url()].join("\n");

  function downloadPng() {
    const c = document.createElement("canvas");
    c.width = 900; c.height = 420;
    const g = c.getContext("2d");
    if (!g) return;
    const dark = document.documentElement.dataset.theme === "dark";
    g.fillStyle = dark ? "#0f1012" : "#f7f7f5"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = dark ? "#ececea" : "#1a1a1a"; g.font = "bold 28px sans-serif"; g.fillText("Kuroba Builder — 3v3", 30, 50);
    team.forEach((p, i) => {
      const x = 150 + i * 300;
      g.fillStyle = `hsl(${hueOf(p)} 45% 38%)`; g.beginPath(); g.arc(x, 190, 70, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.fillText(initials(p.name), x, 206);
      g.fillStyle = dark ? "#ececea" : "#1a1a1a"; g.font = "bold 22px sans-serif"; g.fillText(p.name, x, 300);
      g.fillStyle = dark ? "#a1a19b" : "#5e5e58"; g.font = "18px sans-serif"; g.fillText(`${p.position ?? "?"} · ${p.school ?? "—"}`, x, 330);
    });
    g.textAlign = "left"; g.fillStyle = dark ? "#a1a19b" : "#5e5e58"; g.font = "14px sans-serif"; g.fillText("Fan site non officiel", 30, 400);
    const a = document.createElement("a");
    a.download = "equipe-kuroba.png"; a.href = c.toDataURL("image/png"); a.click();
  }

  const bonds = teamBonds(team);
  const schools = schoolGroups(team);

  return (
    <>
      <PageHeader title={t("nav.team")} lead={tr("Choisis 3 persos. Les bonds actifs et les écoles communes sont calculés à partir des données relevées.", "Pick 3 characters. Active bonds and shared schools are computed from the collected data.")} />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <div
            role="group"
            aria-label={tr("Terrain", "Court")}
            className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-2xl border border-border"
            style={{ background: "color-mix(in srgb, var(--accent) 14%, var(--surface))" }}
          >
            <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full text-fg/40" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="6" y="6" width="388" height="288" rx="6" />
              <path d="M130 294V190h140v104" />
              <circle cx="200" cy="190" r="40" />
              <path d="M70 294c0-110 60-180 130-180s130 70 130 180" />
              <circle cx="200" cy="262" r="8" />
            </svg>
            {SPOTS.map((s, i) => {
              const p = getPlayer(slugs[i]);
              return (
                <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={s}>
                  <span
                    aria-hidden
                    className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-surface text-lg font-bold text-white shadow sm:h-16 sm:w-16"
                    style={{ background: p ? `hsl(${hueOf(p)} 45% 38%)` : "var(--muted)" }}
                  >
                    {p ? initials(p.name) : i + 1}
                  </span>
                  <span className="mt-1 block max-w-24 truncate rounded bg-surface/90 px-1 text-xs font-semibold">{p ? p.position ?? "?" : "—"}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {Array.from({ length: TEAM_SIZE }, (_, i) => (
              <label key={i} className="grid gap-1 text-sm font-medium">
                {tr("Joueur", "Player")} {i + 1}
                <select value={slugs[i]} onChange={(e) => setSlot(i, e.target.value)} className="h-10 rounded-lg border border-border bg-surface px-2 text-sm">
                  <option value="">—</option>
                  {players.map((p) => (
                    <option key={p.slug} value={p.slug} disabled={slugs.includes(p.slug) && slugs[i] !== p.slug}>
                      {p.name} ({p.position ?? "?"})
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-4">
          <Card>
            <h2 className="font-semibold">{tr("Écoles", "Schools")}</h2>
            {schools.length ? (
              <ul className="mt-2 grid gap-1 text-sm">
                {schools.map((s) => (
                  <li key={s.school}>
                    <span className="font-medium">{s.school}</span> — {s.members.length}/{TEAM_SIZE} ({s.members.map((m) => m.name).join(", ")}){" "}
                    {s.members.length > 1 && <Badge tone="ok">{tr("école commune", "shared school")}</Badge>}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted">{team.length ? tr("École inconnue pour ces persos : ", "School unknown for these characters: ") + t("common.soon") : "—"}</p>}
            <p className="mt-2 text-xs text-muted">{tr("Valeur du bonus d'école", "School bonus value")} : {t("common.soon")}</p>
          </Card>

          <Card>
            <h2 className="font-semibold">Bonds</h2>
            {bonds.length ? (
              <ul className="mt-2 grid gap-2 text-sm">
                {bonds.map(({ bond, active, missing }) => (
                  <li key={bond.name + bond.memberSlugs.join()}>
                    <span className="font-medium">{bond.name}</span>{" "}
                    <Badge tone={active ? "ok" : "neutral"}>{active ? tr("Actif", "Active") : tr("Incomplet", "Incomplete")}</Badge>
                    <span className="block text-muted">{bond.members.join(", ")}{!active && ` — ${tr("manque", "missing")} : ${missing.join(", ")}`}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted">{tr("Aucun bond connu pour cette équipe.", "No known bond for this team.")}</p>}
            <p className="mt-2 text-xs text-muted">{tr("Valeur des effets de bond", "Bond effect values")} : {t("common.soon")}</p>
          </Card>

          <Card>
            <h2 className="font-semibold">{tr("Partager / exporter", "Share / export")}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                [tr("Copier le lien", "Copy link"), () => copy(url(), tr("Lien copié.", "Link copied."))],
                [tr("Copier en texte", "Copy as text"), () => copy(asText(), tr("Texte copié.", "Text copied."))],
                [tr("Image PNG", "PNG image"), downloadPng],
              ].map(([label, fn]) => (
                <button key={label as string} type="button" disabled={!team.length} onClick={fn as () => void}
                  className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2 disabled:opacity-50">
                  {label as string}
                </button>
              ))}
            </div>
            <p ref={live} role="status" className="mt-2 min-h-5 text-sm text-ok">{msg}</p>
          </Card>
          <Notice tone="info" title={tr("L'équipe est dans l'URL", "The team lives in the URL")}>
            {tr("Aucune donnée n'est envoyée à un serveur : le lien contient simplement les identifiants des persos.", "Nothing is sent to a server: the link simply contains the character slugs.")}
          </Notice>
        </div>
      </div>
    </>
  );
}
