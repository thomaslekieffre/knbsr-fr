"use client";
import Link from "next/link";
import { useTr } from "@/i18n";
import { A11Y_AUDIT_DATE, A11Y_CONTACT, SITE_NAME } from "@/lib/site";

const dateFr = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateEn = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Déclaration d'accessibilité (RGAA 4.1 / WCAG 2.1 AA). Honnête : audit interne, aucun taux de conformité inventé. */
export default function AccessibilityView() {
  const tr = useTr();
  const h2 = "m-0 text-xl font-black italic";
  return (
    <div className="flex flex-col gap-5">
      <section className="panel" aria-labelledby="a11y-etat">
        <div className="panel-head"><h2 id="a11y-etat" className={h2}>{tr("État de conformité", "Compliance status")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            `${SITE_NAME} est un site de fans, non officiel. Il vise la conformité au Référentiel général d'amélioration de l'accessibilité (RGAA 4.1, fondé sur les WCAG 2.1 niveau AA). Il est aujourd'hui partiellement conforme : un audit interne a été réalisé le ${dateFr(A11Y_AUDIT_DATE)} ; il n'a pas fait l'objet d'un audit externe et aucun taux de conformité officiel n'est annoncé.`,
            `${SITE_NAME} is an unofficial fan site. It aims at compliance with the French RGAA 4.1 (based on WCAG 2.1 level AA). It is currently partially compliant: an internal audit was carried out on ${dateEn(A11Y_AUDIT_DATE)}; it has not been audited externally and no official compliance rate is claimed.`,
          )}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="a11y-fait">
        <div className="panel-head"><h2 id="a11y-fait" className={h2}>{tr("Ce qui est en place", "What is in place")}</h2></div>
        <ul className="prose-game m-0 p-5 sm:p-[22px]">
          <li>{tr("Lien d'évitement « Aller au contenu », repères de page (en-tête, navigation, contenu principal, pied de page), un seul titre de niveau 1 par page, titres hiérarchisés.", "Skip link, page landmarks (header, navigation, main, footer), a single level-1 heading per page, ordered headings.")}</li>
          <li>{tr("Deux systèmes de navigation : le menu principal et un plan du site (lien en pied de page de chaque page).", "Two navigation systems: the main menu and a site map (link in every page footer).")}</li>
          <li>{tr("Navigation et fonctions utilisables au clavier, focus visible, contrastes de texte vérifiés (4,5:1, 3:1 pour le grand texte).", "Keyboard-operable navigation and features, visible focus, checked text contrast (4.5:1, 3:1 for large text).")}</li>
          <li>{tr("Chaque page a un titre unique ; la langue de la page est indiquée et change avec le bouton FR/EN.", "Each page has a unique title; the page language is declared and follows the FR/EN switch.")}</li>
          <li>{tr("Les démonstrations vidéo des compétences sont muettes, démarrent seules uniquement quand elles sont visibles, et ont un bouton Pause/Lecture ; elles ne démarrent pas si vous avez demandé de réduire les animations.", "Skill demo videos are silent, start only when visible, and have a Pause/Play button; they do not start if you asked to reduce motion.")}</li>
          <li>{tr("Les animations de l'interface sont courtes et désactivées avec « réduire les animations ».", "Interface animations are short and disabled with “reduce motion”.")}</li>
          <li>{tr("La tier list se compose au clavier (sélection puis placement), sans glisser-déposer obligatoire.", "The tier list can be built with the keyboard (select then place), without mandatory drag and drop.")}</li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="a11y-non">
        <div className="panel-head"><h2 id="a11y-non" className={h2}>{tr("Contenus non accessibles ou à améliorer", "Content not accessible or to improve")}</h2></div>
        <ul className="prose-game m-0 p-5 sm:p-[22px]">
          <li>{tr("Les vidéos de compétences n'ont pas de transcription dédiée ; la description textuelle de la compétence, affichée à côté, en tient lieu.", "Skill videos have no dedicated transcript; the skill's text description, shown next to it, stands in.")}</li>
          <li>{tr("Les visuels (grands visuels, portraits, icônes) sont des captures du jeu : décoratifs, sans description détaillée ; le nom du joueur est toujours disponible en texte.", "Visuals (hero art, portraits, icons) are game captures: decorative, with no detailed description; the player's name is always available as text.")}</li>
          <li>{tr("Les textes de jeu (descriptions, talents, liens) sont recopiés par lecture automatique d'écran : de rares fautes de lecture peuvent subsister.", "Game texts (descriptions, talents, bonds) are copied by automatic screen reading: rare reading errors may remain.")}</li>
          <li>{tr("Le calendrier d'événements affiche les types par couleur ET par libellé, mais sa grille mensuelle reste dense sur petit écran (une vue liste est proposée).", "The events calendar shows types by colour AND by label, but its monthly grid stays dense on small screens (a list view is available).")}</li>
          <li>{tr("Les textes anglais cités tels quels (noms propres, termes du jeu) ne sont pas toujours balisés par une langue.", "English texts quoted as-is (proper names, game terms) are not always tagged with a language.")}</li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="a11y-methode">
        <div className="panel-head"><h2 id="a11y-methode" className={h2}>{tr("Établissement de cette déclaration", "How this statement was established")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            `Audit interne du ${dateFr(A11Y_AUDIT_DATE)} sur toutes les pages publiques : revue du code, contrôle automatisé dans le navigateur (repères, titres, noms accessibles, étiquettes, doublons d'identifiants, contrastes calculés) et essais au clavier. Le site est conçu avec Next.js (HTML, CSS, JavaScript) ; il est testé avec un navigateur récent. Ce n'est pas un audit de conformité officiel.`,
            `Internal audit on ${dateEn(A11Y_AUDIT_DATE)} of all public pages: code review, automated in-browser checks (landmarks, headings, accessible names, labels, duplicate ids, computed contrast) and keyboard testing. The site is built with Next.js (HTML, CSS, JavaScript) and tested with a recent browser. This is not an official compliance audit.`,
          )}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="a11y-contact">
        <div className="panel-head"><h2 id="a11y-contact" className={h2}>{tr("Signaler un défaut", "Report a problem")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr("Si vous ne parvenez pas à accéder à un contenu ou à une fonctionnalité, vous pouvez le signaler à l'éditeur du site afin qu'une alternative soit proposée.", "If you cannot access content or a feature, you can report it to the site's publisher so that an alternative can be provided.")}</p>
          <p><strong>{tr("Contact : ", "Contact: ")}</strong>{A11Y_CONTACT ? <a href={A11Y_CONTACT.includes("@") && !A11Y_CONTACT.startsWith("mailto:") ? `mailto:${A11Y_CONTACT}` : A11Y_CONTACT}>{A11Y_CONTACT}</a> : tr("pas encore publié par l'éditeur.", "not yet published by the publisher.")}</p>
          <p>{tr("En l'absence de réponse satisfaisante, vous pouvez écrire au Défenseur des droits (defenseurdesdroits.fr).", "If you do not get a satisfactory answer, you can write to the French Défenseur des droits (defenseurdesdroits.fr).")}</p>
          <p><Link href="/plan-du-site">{tr("Plan du site", "Site map")}</Link></p>
        </div>
      </section>
    </div>
  );
}
