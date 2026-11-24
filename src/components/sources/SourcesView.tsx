"use client";
import { useTr } from "@/i18n";
import { Notice, Panel } from "@/components/ui";
import type { GameEvent } from "@/lib/types";

const FAN_SITE = "https://kurokonobasket.streetrivals.workers.dev/fr/";

function Block({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-2 p-5 text-[15px] leading-relaxed">{children}</div>;
}

export default function SourcesView({ events }: { events: GameEvent[] }) {
  const tr = useTr();
  const withSrc = events.filter((e) => e.sources.some((s) => /^https?:\/\//.test(s)));
  return (
    <>
      <Notice tone="warn" title={tr("Site de fans non officiel", "Unofficial fan site")}>
        <p className="m-0">{tr(
          "Kuroko's Global Guide est un site de fans non officiel, non affilié à Five Cross, Quick Magic AI ni aux ayants droit de Kuroko no Basket. Les noms, images et données de jeu appartiennent à leurs propriétaires respectifs.",
          "Kuroko's Global Guide is an unofficial fan site, not affiliated with Five Cross, Quick Magic AI or the rights holders of Kuroko no Basket. Names, images and game data belong to their respective owners.")}</p>
      </Notice>

      <Panel title={tr("Visuels : captures du jeu", "Visuals: game screenshots")} id="visuels">
        <Block>
          <p className="m-0">{tr(
            "Les portraits et grands visuels affichés sur ce site sont des captures d'écran du jeu (version EU 101.109.21), utilisées à titre de site de fans. Ils seront retirés sur simple demande des ayants droit : écris-nous et ils disparaîtront.",
            "Portraits and large visuals shown on this site are screenshots of the game (EU version 101.109.21), used as a fan site. They will be removed on the rights holders' request: just ask and they will be taken down.")}</p>
          <p className="m-0 text-muted">{tr("Kuroko no Basket © Tadatoshi Fujimaki / Shueisha ; le jeu appartient à ses éditeurs et ayants droit.", "Kuroko no Basket © Tadatoshi Fujimaki / Shueisha; the game belongs to its publishers and rights holders.")}</p>
        </Block>
      </Panel>

      <Panel title={tr("Données des joueurs", "Player data")}>
        <Block>
          <p className="m-0">{tr(
            "Les fiches viennent de captures d'écran du jeu, version EU (101.109.21), relevées sur un compte de test. Roster et statut « possédé » : relevé du 2026-11-22. Pour 20 joueurs, seuls les noms et l'ordre des compétences viennent du site communautaire Street Rivals FR (faits uniquement) : les descriptions seront relevées en jeu. Les textes de compétences, talents, nœuds d'éveil et bonds sont recopiés tels qu'affichés à l'écran (en anglais).",
            "Profiles come from screenshots of the EU version of the game (101.109.21), taken on a test account. Roster and “owned” status: collected on 2026-11-22. For 20 players, only skill names and order come from the Street Rivals FR community site (facts only); descriptions will be collected in game. Skill, talent, awakening node and bond texts are copied as displayed on screen (in English).")}</p>
          <p className="m-0 text-muted">{tr(
            "Rang, niveau, score et pourcentage de talent sont ceux du compte de test, pas des caractéristiques intrinsèques. Certains textes sont tronqués par le jeu : chaque fiche liste ces limites dans « Notes de relevé ». Aucune donnée n'est inventée ; ce qui manque est affiché « à venir ».",
            "Rank, level, score and talent percentage are the test account's, not intrinsic traits. Some texts are truncated by the game: each profile lists these limits under “Collection notes”. Nothing is invented; missing data shows as “coming soon”.")}</p>
        </Block>
      </Panel>

      <Panel title={tr("Tier list et guides", "Tier list and guides")}>
        <Block>
          <p className="m-0">{tr(
            "La tier list est versionnée par patch : chaque placement cite sa justification et sa source, et un patch reste « brouillon » tant qu'il n'est pas validé. Les guides sont rédigés uniquement à partir de données relevées en jeu (descriptions, textes de talent, systèmes visibles) ; chacun cite sa source et reste marqué brouillon tant qu'il n'a pas été testé en jeu.",
            "The tier list is versioned per patch: each placement cites its reason and source, and a patch stays “draft” until validated. Guides are written only from data collected in-game (descriptions, talent texts, visible systems); each one cites its source and stays marked draft until tested in-game.")}</p>
        </Block>
      </Panel>

      <Panel title={tr("Événements sourcés", "Sourced events")} id="evenements">
        <Block>
          <p className="m-0 text-muted">{tr(
            "Version EU uniquement. Faits publics (noms, dates, types), textes reformulés. La liste est incomplète : le détail des limites figure sur la page Événements. Source de chaque entrée :",
            "EU version only. Public facts (names, dates, types), texts rephrased. The list is incomplete: the limits are detailed on the Events page. Source of each entry:")}</p>
          <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">
            {withSrc.map((e) => (
              <li key={e.id} className="break-words">
                <span className="font-extrabold">{e.name}</span> <span className="text-muted">{e.start ? `(${e.start})` : ""}</span>{" "}
                {e.sources.filter((s) => /^https?:\/\//.test(s)).map((s, i) => <a key={s} className="mr-2 font-bold text-blue-deep underline" href={s} target="_blank" rel="noopener noreferrer">{i ? `[${i + 1}]` : s.replace(/^https?:\/\//, "").slice(0, 60)}</a>)}
              </li>
            ))}
          </ul>
        </Block>
      </Panel>

      <Panel title={tr("Prévision communautaire des bannières", "Community banner forecast")} id="prevision-bannieres">
        <Block>
          <p className="m-0">{tr(
            "La roadmap et les marqueurs « Bannière n°1 à 12 (prévision) » du calendrier reprennent l'infographie « Les 12 prochaines bannières » de Palmmrs (@palmmrsxo sur TikTok), top player NA, visuel Limulu TV. Seuls les faits sont transcrits (ordre, variantes, surnoms, intervalles) ; l'image n'est pas reproduite.",
            "The roadmap and the “Banner n°1 to 12 (forecast)” calendar markers reuse the “The next 12 banners” infographic by Palmmrs (@palmmrsxo on TikTok), top NA player, visual by Limulu TV. Only the facts are transcribed (order, variants, nicknames, intervals); the image is not reproduced.")}</p>
          <p className="m-0">{tr(
            "Prévision, pas de dates officielles. Version NA, à confirmer en Europe · hors pass saisonnier et invocations tickets roses. Les dates affichées sont indicatives : n°1 = fin du portail Trial of Shadow & Light (25 nov. 2026, confirmé), puis début de la bannière précédente + intervalle. Elles sont toujours marquées « théorie ».",
            "Forecast, no official dates. NA version, to be confirmed in Europe · excludes the seasonal pass and pink-ticket summons. Displayed dates are indicative: no. 1 = end of the Trial of Shadow & Light portal (25 Nov 2026, confirmed), then previous banner start + interval. They are always marked “theory”.")}</p>
          <p className="m-0 text-muted">{tr(
            "Crédit : Palmmrs (@palmmrsxo, TikTok) pour la prévision ; Limulu TV pour le visuel. Cette prévision remplace l'ancienne théorie d'ordre de sortie d'un site de fans, moins précise.",
            "Credit: Palmmrs (@palmmrsxo, TikTok) for the forecast; Limulu TV for the visual. It replaces the earlier, less precise release-order theory from a fan site.")}</p>
        </Block>
      </Panel>

      <Panel title={tr("Sources externes de référence", "External reference sources")}>
        <Block>
          <p className="m-0">
            <a className="font-extrabold text-blue-deep underline" href={FAN_SITE} target="_blank" rel="noopener noreferrer">Street Rivals FR</a>{" "}
            {tr("(site de fans) : cité comme référence pour la tier list communautaire. Aucun contenu de ce site n'est repris ici.", "(fan site): cited as a reference for the community tier list. None of its content is reused here.")}
          </p>
        </Block>
      </Panel>
    </>
  );
}
