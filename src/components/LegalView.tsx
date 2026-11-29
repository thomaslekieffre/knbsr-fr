"use client";
import Link from "next/link";
import { useTr } from "@/i18n";
import { LEGAL_CONTACT, LEGAL_HOST, LEGAL_PUBLISHER, SITE_NAME } from "@/lib/site";

/** Mentions légales (LCEN, droit d'auteur, RGPD). L'identité de l'éditeur vient de `lib/site.ts` et n'est jamais inventée. */
export default function LegalView() {
  const tr = useTr();
  const h2 = "m-0 text-xl font-black italic";
  const todo = tr("à renseigner par l'éditeur", "to be provided by the publisher");
  const mail = LEGAL_CONTACT.includes("@") && !LEGAL_CONTACT.startsWith("mailto:") ? `mailto:${LEGAL_CONTACT}` : LEGAL_CONTACT;
  return (
    <div className="flex flex-col gap-5">
      <section className="panel" aria-labelledby="l-editeur">
        <div className="panel-head"><h2 id="l-editeur" className={h2}>{tr("Éditeur du site", "Site publisher")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            `${SITE_NAME} est un site de fans, non officiel, gratuit, sans but lucratif et sans publicité. Il n'est ni édité, ni cautionné, ni affilié aux ayants droit de Kuroko's Basketball ou de son jeu mobile.`,
            `${SITE_NAME} is an unofficial, free, non-profit, ad-free fan site. It is not published, endorsed or affiliated with the rights holders of Kuroko's Basketball or its mobile game.`,
          )}</p>
          <p><strong>{tr("Éditeur : ", "Publisher: ")}</strong>{LEGAL_PUBLISHER || todo}</p>
          <p><strong>{tr("Contact : ", "Contact: ")}</strong>{LEGAL_CONTACT ? <a href={mail}>{LEGAL_CONTACT}</a> : todo}</p>
          <p><strong>{tr("Directeur de la publication : ", "Publication director: ")}</strong>{LEGAL_PUBLISHER || todo}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="l-host">
        <div className="panel-head"><h2 id="l-host" className={h2}>{tr("Hébergement", "Hosting")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(`Le site est hébergé par ${LEGAL_HOST}.`, `The site is hosted by ${LEGAL_HOST}.`)}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="l-pi">
        <div className="panel-head"><h2 id="l-pi" className={h2}>{tr("Propriété intellectuelle", "Intellectual property")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            "Kuroko's Basketball, ses personnages, noms, visuels et son jeu mobile « Kuroko's Basketball: Street Rivals » appartiennent à leurs ayants droit (© Tadatoshi Fujimaki / SHUEISHA, Team Kuroko, et l'éditeur du jeu). Toutes les marques citées sont la propriété de leurs titulaires.",
            "Kuroko's Basketball, its characters, names, artwork and the mobile game “Kuroko's Basketball: Street Rivals” belong to their rights holders (© Tadatoshi Fujimaki / SHUEISHA, Team Kuroko, and the game's publisher). All trademarks cited belong to their owners.",
          )}</p>
          <p>{tr(
            "Les images (grands visuels, portraits, icônes, vignettes, vidéos de démonstration) sont des captures et enregistrements du jeu, utilisés à titre informatif et de commentaire, sans intention de concurrencer le jeu. Elles seront retirées à la première demande des ayants droit.",
            "Images (hero art, portraits, icons, thumbnails, demo videos) are captures and recordings from the game, used for information and commentary, with no intent to compete with the game. They will be removed at the first request of the rights holders.",
          )}</p>
          <p>{tr(
            "Les textes de jeu (descriptions, talents, liens, événements) sont recopiés tels qu'affichés dans le jeu. Les mises en page, le code et les textes originaux du site sont la création de l'éditeur ; toute reprise doit citer le site.",
            "Game texts (descriptions, talents, bonds, events) are copied as displayed in the game. The site's layouts, code and original texts are the publisher's creation; any reuse must credit the site.",
          )}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="l-data">
        <div className="panel-head"><h2 id="l-data" className={h2}>{tr("Données personnelles et cookies", "Personal data and cookies")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            "Le site ne demande aucun compte, ne collecte aucune donnée personnelle et n'utilise aucun cookie ni traceur publicitaire.",
            "The site asks for no account, collects no personal data and uses no cookies or advertising trackers.",
          )}</p>
          <p>{tr(
            "Mesure d'audience : le site utilise Vercel Web Analytics, sans cookie et sans stockage dans votre navigateur. Il compte des visites de façon agrégée (pages vues, pays, type d'appareil, navigateur, site d'origine) ; aucune adresse IP n'est conservée et un visiteur n'est reconnu que par une empreinte anonyme renouvelée chaque jour, qui ne permet pas de le suivre d'un jour à l'autre ni d'un site à l'autre.",
            "Audience measurement: the site uses Vercel Web Analytics, with no cookies and nothing stored in your browser. It counts visits in aggregate (page views, country, device type, browser, referring site); no IP address is kept and a visitor is only recognised by an anonymous fingerprint renewed every day, which cannot track them from one day to the next or across sites.",
          )}</p>
          <p>{tr(
            "Il enregistre uniquement dans votre navigateur (stockage local, qui ne quitte pas votre appareil) : votre langue (FR/EN), vos tier lists créées et le dernier joueur mis en avant sur l'accueil (le temps de la session). Vous pouvez les effacer en vidant les données du site dans votre navigateur. Un lien de partage de tier list encode la liste dans la partie « # » de l'adresse : elle n'est pas envoyée au serveur.",
            "It only stores in your browser (local storage, which never leaves your device): your language (FR/EN), the tier lists you create and the last player featured on the home page (for the session). You can erase them by clearing the site's data in your browser. A tier list share link encodes the list in the “#” part of the address: it is not sent to the server.",
          )}</p>
          <p>{tr(
            "Comme tout hébergeur, le prestataire d'hébergement peut conserver des journaux techniques de connexion (adresse IP, date) pour la sécurité et le bon fonctionnement du service, selon sa propre politique.",
            "Like any host, the hosting provider may keep technical connection logs (IP address, date) for security and service operation, under its own policy.",
          )}</p>
          <p>{tr(
            "Conformément au RGPD et à la loi Informatique et Libertés, vous disposez de droits d'accès, de rectification et d'effacement ; comme le site ne collecte aucune donnée personnelle (la mesure d'audience est anonyme et agrégée), il n'y a rien à rectifier ou effacer côté éditeur. Pour toute question, utilisez le contact ci-dessus.",
            "Under the GDPR and the French Data Protection Act you have rights of access, rectification and erasure; since the site collects no personal data (audience measurement is anonymous and aggregated), there is nothing to rectify or erase on the publisher's side. For any question, use the contact above.",
          )}</p>
        </div>
      </section>

      <section className="panel" aria-labelledby="l-resp">
        <div className="panel-head"><h2 id="l-resp" className={h2}>{tr("Responsabilité et liens", "Liability and links")}</h2></div>
        <div className="prose-game p-5 sm:p-[22px]">
          <p>{tr(
            "Les informations viennent du jeu (version EU) et peuvent contenir des erreurs de lecture ou devenir obsolètes à chaque mise à jour ; aucune garantie d'exactitude n'est donnée. Les dates sont en UTC. Le site renvoie parfois vers des sites tiers dont l'éditeur n'est pas responsable du contenu.",
            "Information comes from the game (EU version) and may contain reading errors or become outdated with each update; no guarantee of accuracy is given. Dates are in UTC. The site sometimes links to third-party sites whose content the publisher is not responsible for.",
          )}</p>
          <p>{tr("Droit applicable : droit français.", "Governing law: French law.")}</p>
          <p><Link href="/sources">{tr("Sources & crédits", "Sources & credits")}</Link> · <Link href="/accessibilite">{tr("Accessibilité", "Accessibility")}</Link> · <Link href="/plan-du-site">{tr("Plan du site", "Site map")}</Link></p>
        </div>
      </section>
    </div>
  );
}
