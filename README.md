# Kuroko's Global Guide

Site communautaire **non officiel** (FR par défaut, EN en option) de référence pour *Kuroko's Basketball: Street Rivals* : catalogue et fiches des joueurs, événements (chronologie), tier list versionnée par patch, guides, sources & crédits. Design « interface de jeu » (maquettes validées), thème clair.

Les visuels (portraits, grands visuels) sont des **captures du jeu**, utilisées à titre de site de fans et retirées sur demande des ayants droit (mention dans le pied de page et sur `/sources`).

## Stack

Next.js 16 (App Router, pages statiques) + TypeScript + Tailwind CSS v4, police Nunito (`next/font`), images `next/image`. Données en JSON dans le dépôt, aucun secret. Mesure d'audience : Vercel Web Analytics (sans cookie, statistiques dans l'onglet Analytics du projet Vercel). Déployé sur Vercel : **https://knbsr-fr.vercel.app** (chaque `git push` sur `main` met le site à jour). `NEXT_PUBLIC_SITE_URL` (optionnel, par défaut cette adresse) fixe l'URL absolue du sitemap et des métadonnées OpenGraph.

**Écrire du contenu** (guides, événements, codes, tier lists) : voir [`docs/ECRIRE.md`](docs/ECRIRE.md).

**D'où viennent les données et comment les mettre à jour** (émulateur, captures, OCR, publication) : voir [`docs/RELEVE-DONNEES.md`](docs/RELEVE-DONNEES.md).

## Démarrage

```bash
npm install
npm run validate:data  # schéma des fiches, tier lists, guides (aussi avant build/dev)
npm run typecheck && npm run lint
npm test               # logique du calendrier (node --test)
npm run build          # prebuild : validate-data + build-data
npm run dev
npm run tier:new -- <id> "<nom>" <YYYY-MM-DD>   # nouveau patch de tier list (docs/TIERLIST.md)
```

## Pages

`/` · `/players` + `/players/[slug]` · `/tier-list` · `/events` (calendrier ou liste) + `/events/[id]` · `/guides` + `/guides/[slug]` · `/sources` · `sitemap.xml`, `robots.txt`, 404.

## Structure

```
data/seed/              roster EU + exemples (repli hors-ligne)
data/players/*.json     fiches saisies à la main (priorité maximale)
data/events.json        événements saisis à la main (liste, prioritaire)
data/roadmap-forecast.json  prévision communautaire des 12 prochaines bannières (docs/DATA.md)
data/tierlists/*.json   un fichier par patch de tier list
content/guides/*.md     guides (<slug>.fr.md + <slug>.en.md)
public/portraits|heroes visuels du jeu
scripts/                build-data, validate-data, tier-new (+ schémas)
src/data/*.generated.json  JSON générés (à committer)
src/components, src/lib, src/i18n
docs/                   RELEVE-DONNEES.md (comment on récupère les infos du jeu), ECRIRE.md (écrire et publier du contenu), DATA.md, TIERLIST.md, GUIDES.md, ACCESSIBILITE.md (passe RGAA), PROCEDURE-NOUVEAU-JOUEUR.md (à lire en entier avant d'ajouter un joueur)
tools/game-capture/     scripts de capture/OCR/détourage (docs/RELEVE-DONNEES.md)
datamine/extracted/     fiches JSON relevées en jeu (source des fiches joueurs)
datamine/captures …     captures brutes et fichiers du jeu : locaux, non versionnés
```

## Accueil

`src/app/page.tsx` assemble les données générées ; les sélections (héros = premier joueur à fiche complète avec grand visuel, 4 chiffres dérivés des données, 5 événements datés les plus récents, portraits du dernier patch de tier list, bande de 8 joueurs, 3 guides les plus récents) sont des fonctions pures de `src/lib/home.ts` (testées) ; composants dans `src/components/home/`. Aucune valeur n'est codée en dur.

## Calendrier des événements

`/events` affiche par défaut un **calendrier mensuel** (grille lundi → dimanche, barres d'événements par « couloirs », pleines = confirmé, en pointillés = théorie ; vue agenda sous 768 px) ; la vue **Liste** est la seconde vue : sections « Réalisés », « En cours », « À venir », « Théorie » (tous les événements théorie, y compris la prévision, quelle que soit leur date) puis « Sans date précise », chacune en ordre chronologique croissant avec son compteur (logique pure `src/lib/eventGroups.ts`, « aujourd'hui » = date du navigateur en UTC, calculée côté client ; un cadre neutre s'affiche jusqu'au montage). État dans l'URL : `?vue=liste`, `?mois=2026-11`. Les filtres type/statut valent pour les deux vues. La plage de mois est **dérivée des données** (du mois du plus ancien événement daté au mois du dernier événement daté + 1) ; le mois par défaut est le mois courant du navigateur s'il est dans la plage. Les événements sans date de début vont dans « Sans date précise ». Les 12 bannières de la **prévision communautaire** (`data/roadmap-forecast.json`) sont des événements `theory` à date de début **indicative** (n°1 = fin du portail actuel, soit le 25 nov. 2026, puis intervalles de la prévision) (sans fin, donc un seul jour, en pointillés) ; le bloc roadmap de la page est généré depuis la même prévision (`src/data/roadmap-forecast.generated.json`) et cliquer une bannière met son marqueur en évidence dans le calendrier. Logique en UTC dans `src/lib/calendar.ts` (sans dépendance), testée par `npm test` (`node --test`).

## Données et fusion

`npm run data` (avant `build` et `dev`) fusionne, du moins au plus prioritaire : `data/seed/*` ; `datamine/extracted/` (`roster_eu_*.json`, `*.sample.json`, `players/<slug>.json`, `events.json`, `events_global.json`) en **lecture seule** (dossier `datamine/` du dépôt ; autre chemin : `KUROKO_CAPTURES_DIR`) ; `data/players/*.json` et `data/events.json`. Sans datamine (ex. Vercel), les `.generated.json` committés servent : **committer les `.generated.json` après `npm run data`**. Une fiche partielle n'écrase jamais une fiche plus complète ; `extracted/_vides/` est ignoré. **Région affichée : EU uniquement** pour les événements (liste d'inclusion `INCLUDED_REGIONS` dans `scripts/build-data.mjs` ; les autres régions sont ignorées, jamais supprimées des sources ; pour étendre plus tard, modifier cette liste). Détails : `docs/DATA.md`.

## Règles

- Rien n'est inventé : valeur manquante = « à venir » ; aucune date d'événement estimée, sauf les dates **indicatives** de la prévision communautaire (toujours marquées « théorie ») ; aucun classement sans justification (la source est facultative : l'avis de l'auteur suffit).
- « Rang », « niveau », « score », « talent % » viennent du compte de test et sont présentés comme tels.
- i18n sans routage par locale : choix FR/EN en localStorage ; chaque texte a ses deux langues (dictionnaires typés `src/i18n`, `useTr("fr", "en")`, guides FR+EN obligatoires).
- Accessibilité : liens/boutons sémantiques, focus visible, contrastes AA, menu latéral devenant menu mobile.
