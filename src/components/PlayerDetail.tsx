"use client";
import Link from "next/link";
import { useT, useTr } from "@/i18n";
import { getPlayer } from "@/lib/data";
import Portrait from "./Portrait";
import StatBars from "./StatBars";
import { Badge, Card } from "./ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function PlayerDetail({ slug }: { slug: string }) {
  const t = useT();
  const tr = useTr();
  const p = getPlayer(slug);
  if (!p) return null;
  const soon = <p className="text-sm text-muted">{t("common.soon")}</p>;
  const ta = p.testAccount;
  const nodes = p.awakening?.nodes ?? [];
  const unlocked = new Set(p.awakening?.nodes_unlocked ?? []);

  return (
    <article>
      <Link href="/players" className="text-sm text-muted underline">← {t("nav.players")}</Link>
      <header className="mt-3 flex items-center gap-4">
        <Portrait player={p} size={88} />
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{p.name}</h1>
          <p className="text-muted">{p.title ?? t("common.soon")}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge>{p.position ?? "?"}</Badge>
            {p.tags.map((tag) => <Badge key={tag} tone="info">{tag}</Badge>)}
            {p.special && <Badge tone="warn">{tr("Spécial", "Special")}</Badge>}
          </div>
        </div>
      </header>

      <Section title={tr("Informations", "Info")}>
        <Card>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">{tr("École", "School")}</dt><dd>{p.school ?? t("common.soon")}</dd></div>
            <div><dt className="text-muted">{tr("Poste", "Position")}</dt><dd>{p.position ?? t("common.soon")}</dd></div>
            <div><dt className="text-muted">CV</dt><dd>{p.cv ?? t("common.soon")}</dd></div>
            <div><dt className="text-muted">{tr("Emplacements de compétence", "Skill slots")}</dt><dd>{p.skillSlots ?? t("common.soon")}</dd></div>
          </dl>
        </Card>
        <p className="mt-3 text-sm font-medium">{tr("Relevé du compte de test", "Test account reading")}</p>
        <Card className="mt-1">
          {ta.rank || ta.level != null || ta.score != null || ta.talentPct != null ? (
            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div><dt className="text-muted">{tr("Rang", "Rank")}</dt><dd>{ta.rank ?? "–"}</dd></div>
              <div><dt className="text-muted">{tr("Niveau", "Level")}</dt><dd>{ta.level ?? "–"}</dd></div>
              <div><dt className="text-muted">Score</dt><dd>{ta.score ?? "–"}</dd></div>
              <div><dt className="text-muted">{tr("Talent", "Talent")}</dt><dd>{ta.talentPct != null ? `${ta.talentPct}%` : "–"}</dd></div>
            </dl>
          ) : (
            <p className="text-sm text-muted">{ta.owned === false ? tr("Non possédé sur le compte de test.", "Not owned on the test account.") : t("common.soon")}</p>
          )}
        </Card>
      </Section>

      <Section title={tr("Statistiques (barres du jeu)", "Stats (in-game bars)")}>
        <Card><StatBars bars={p.statsBars} max={p.statsBarsMax} /></Card>
      </Section>

      <Section title={tr("Compétences", "Skills")}>
        {p.skills.length ? (
          <ul className="grid gap-2">
            {p.skills.map((s, i) => (
              <li key={i}><Card><p className="font-medium">{s.name}</p>{s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}</Card></li>
            ))}
          </ul>
        ) : soon}
      </Section>

      <Section title="Talent">
        {p.talent ? <Card><p className="font-medium">{p.talent.name}</p><p className="text-sm text-muted">{p.talent.description}</p></Card> : soon}
      </Section>

      <Section title="Bonds">
        {p.bonds.length ? (
          <ul className="grid gap-2">
            {p.bonds.map((b) => (
              <li key={b.name}>
                <Card>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{b.name}</span>
                    {b.progress && <Badge>{b.progress}</Badge>}
                    {b.activated === false && <Badge>{tr("Inactif", "Inactive")}</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {b.members.map((m, i) => (
                      <span key={m}>{i > 0 && ", "}{getPlayer(b.memberSlugs[i]) ? <Link className="underline" href={`/players/${b.memberSlugs[i]}`}>{m}</Link> : m}</span>
                    ))}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        ) : soon}
      </Section>

      <Section title={tr("Éveil", "Awakening")}>
        {p.awakening ? (
          <Card>
            <p className="text-sm">
              {tr("Niveau", "Level")} {p.awakening.level ?? "–"} · {p.awakening.stars ?? "–"}/{p.awakening.stars_max ?? "–"} ★
            </p>
            <ol className="mt-2 flex flex-wrap gap-2" aria-label={tr("Nœuds d'éveil", "Awakening nodes")}>
              {nodes.map((n) => (
                <li key={n} className={`flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-semibold ${unlocked.has(n) ? "border-accent bg-accent text-accent-fg" : "border-border text-muted"}`}>
                  <span aria-label={`${n} ${unlocked.has(n) ? tr("débloqué", "unlocked") : tr("verrouillé", "locked")}`}>{n}</span>
                </li>
              ))}
            </ol>
            {p.awakening.nodes_read?.map((n, i) => (
              <div key={i} className="mt-3 border-t border-border pt-2 text-sm">
                <p className="font-medium">{n.name} {n.effect && <Badge tone="ok">{n.effect}</Badge>}</p>
                <p className="text-muted">{n.description}</p>
              </div>
            ))}
          </Card>
        ) : soon}
      </Section>
    </article>
  );
}
