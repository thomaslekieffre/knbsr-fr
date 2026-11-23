"use client";
import { useTr } from "@/i18n";
import { roadmap } from "@/lib/data";
import { Card, Notice, PageHeader } from "./ui";

const FAN_SITE = "https://kurokonobasket.streetrivals.workers.dev/fr/";

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-8 scroll-mt-20">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <div className="grid gap-2 text-sm">{children}</div>
    </section>
  );
}

export default function SourcesView() {
  const tr = useTr();
  const entries = roadmap.filter((e) => /^https?:\/\//.test(e.source));

  return (
    <>
      <PageHeader
        title={tr("Sources & crédits", "Sources & credits")}
        lead={tr("D'où viennent les données de ce site, et ce qu'elles ne sont pas.", "Where this site's data comes from, and what it is not.")}
      />

      <div className="mb-8">
        <Notice tone="warn" title={tr("Site de fans non officiel", "Unofficial fan site")}>
          {tr(
            "Kuroba Builder est un site de fans non officiel, non affilié à Five Cross, Quick Magic AI ni aux ayants droit de Kuroko no Basket. Les noms, images et données de jeu appartiennent à leurs propriétaires respectifs.",
            "Kuroba Builder is an unofficial fan site, not affiliated with Five Cross, Quick Magic AI or the rights holders of Kuroko no Basket. Names, images and game data belong to their respective owners.",
          )}
        </Notice>
      </div>

      <Section title={tr("Données des personnages", "Character data")}>
        <Card>
          <p>
            {tr(
              "Les fiches viennent de captures d'écran du jeu, version EU (101.109.21), relevées sur un compte de test. Roster et statut « possédé » : relevé du 2026-11-22. Les textes de compétences, talents, nœuds d'éveil et bonds sont recopiés tels qu'affichés à l'écran (en anglais).",
              "Profiles come from screenshots of the EU version of the game (101.109.21), taken on a test account. Roster and “owned” status: collected on 2026-11-22. Skill, talent, awakening node and bond texts are copied as displayed on screen (in English).",
            )}
          </p>
          <p className="mt-2 text-muted">
            {tr(
              "Rang, niveau, score et pourcentage de talent sont ceux du compte de test, pas des caractéristiques intrinsèques. Certains textes sont tronqués par le jeu ou déduits (portraits) : chaque fiche liste ces limites dans « Notes de relevé ». Aucune donnée n'est inventée ; ce qui manque est affiché « à venir ».",
              "Rank, level, score and talent percentage are the test account's, not intrinsic traits. Some texts are truncated by the game or inferred (portraits): each profile lists these limits under “Collection notes”. Nothing is invented; missing data shows as “soon”.",
            )}
          </p>
        </Card>
      </Section>

      <Section title={tr("Roadmap sourcée", "Sourced roadmap")}>
        <p className="text-muted">
          {tr(
            "Faits publics uniquement (noms, dates, types), relevés le 2026-11-23, textes reformulés. Cette liste est incomplète (annonces plus anciennes introuvables ou illisibles). Sources de chaque entrée :",
            "Public facts only (names, dates, types), collected on 2026-11-23, texts rephrased. This list is incomplete (older announcements not found or unreadable). Source of each entry:",
          )}
        </p>
        <ul className="grid gap-1">
          {entries.map((e, i) => (
            <li key={i} className="break-words">
              <span className="font-medium">{e.name}</span>{" "}
              <span className="text-muted">({e.region}{e.start ? `, ${e.start}` : ""})</span>{" "}
              <a className="underline" href={e.source} target="_blank" rel="noopener noreferrer">{e.source.replace(/^https?:\/\//, "")}</a>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="theorie-sortie" title={tr("Théorie d'ordre de sortie (communautaire)", "Release-order theory (community)")}>
        <Card>
          <p>
            {tr(
              "Une théorie communautaire suppose que la version globale suit l'ordre du serveur NA : un portail toutes les 2 semaines pour les 3 premiers, puis un toutes les 3 semaines. Elle n'est pas confirmée par l'éditeur : elle n'est utilisée sur ce site qu'à titre d'hypothèse et aucune date EU n'en est déduite.",
              "A community theory assumes the global version follows the NA server's order: one gacha portal every 2 weeks for the first 3, then one every 3 weeks. It is not confirmed by the publisher: this site only treats it as a hypothesis and derives no EU date from it.",
            )}
          </p>
        </Card>
      </Section>

      <Section title={tr("Sources externes de référence", "External reference sources")}>
        <Card>
          <p>
            <a className="font-medium underline" href={FAN_SITE} target="_blank" rel="noopener noreferrer">Street Rivals FR</a>{" "}
            {tr(
              "(site de fans) : cité comme référence pour la tier list communautaire et pour la théorie d'ordre de sortie ci-dessus. Aucun contenu de ce site n'est repris ici.",
              "(fan site): cited as a reference for the community tier list and for the release-order theory above. None of its content is reused here.",
            )}
          </p>
        </Card>
      </Section>

      <Section title={tr("Mentions", "Notices")}>
        <p className="text-muted">
          {tr(
            "Aucun visuel, modèle 3D ni texte officiel de présentation n'est hébergé : les portraits sont des initiales sur fond coloré. Kuroko no Basket © Tadatoshi Fujimaki / Shueisha ; le jeu appartient à ses éditeurs et ayants droit.",
            "No official art, 3D model or presentation text is hosted: portraits are initials on a coloured background. Kuroko no Basket © Tadatoshi Fujimaki / Shueisha; the game belongs to its publishers and rights holders.",
          )}
        </p>
      </Section>
    </>
  );
}
