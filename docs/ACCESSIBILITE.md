# Accessibilité (RGAA 4.1 / WCAG 2.1 AA) : procédure de passe et état

> Document **additif** : on ajoute une ligne au journal à chaque passe, on corrige une règle quand elle change. À relire en entier avant une passe.
> Le site vise le RGAA ; il est **partiellement conforme** (audit interne, aucun audit externe, aucun taux officiel annoncé). La page publique `/accessibilite` doit toujours refléter ce document (date `A11Y_AUDIT_DATE` et contact `A11Y_CONTACT` dans `src/lib/site.ts`).

## Comment faire une passe

1. `npm run build` puis `npx next start -p 3100` (le serveur `next dev` peut servir un CSS périmé : **auditer le build de production**, avec `NEXT_DIST_DIR=.next-a11y` pour ne pas toucher `.next`, puis `git checkout tsconfig.json`).
2. Copier `tools/a11y/audit.js` dans `public/_audit/audit.js` (**temporaire, ne pas committer**), puis dans le navigateur, sur chaque page : `eval(await (await fetch('/_audit/audit.js')).text())`. Le script (maison, sans dépendance externe) renvoie : titre, langue, h1, sauts de titres, repères (header/nav/main/footer), noms des `nav`, images sans `alt`, liens/boutons sans nom, champs sans étiquette, `id` en double, vidéos, **contrastes calculés** (4,5:1, 3:1 grand texte), textes < 12 px, `tabindex` > 0, `target=_blank` sans `rel`, tableaux sans `th`, `li` hors liste, `aria-*` cassés, liens vagues. **Ne pas injecter de script depuis un CDN** (refusé par le garde-fou de l'outil et inutile).
3. Pages à passer : `/`, `/players`, 2-3 fiches (`/players/<slug>` : une possédée, une « spéciale »), `/events`, `/tier-list`, `/tier-list/global`, `/tier-list/creer`, `/guides`, `/codes`, `/sources`, `/plan-du-site`, `/accessibilite`, `/mentions-legales`, une 404 ; sur `/events`, la **frise** (vue par défaut) : titres de groupes en `h2`, lignes = liens avec phrase complète en `aria-label`, barres décoratives. Résultat attendu : 1 seul `h1`, 0 contraste, aucune autre entrée.
4. **Reflow 320 px** (RGAA 10.11) : charger chaque page dans une `iframe` de 320 px de large et chercher les éléments dont `getBoundingClientRect().right > largeur` hors conteneurs `overflow-*` (le redimensionnement de fenêtre de l'outil ne change pas le viewport).
5. **Clavier** : `Tab` depuis le haut de page → le lien d'évitement « Aller au contenu » doit apparaître ; l'ordre de tabulation suit la lecture ; focus toujours visible (`:focus-visible` global dans `globals.css`) ; boutons Pause/Lecture des vidéos atteignables et opérants.
6. Relire les contrôles **non automatisables** (liste ci-dessous) sur toute nouvelle page ou nouveau composant.
7. Mettre à jour `A11Y_AUDIT_DATE`, la page `/accessibilite` si une limite change, et le journal ci-dessous ; committer.

## Règles du projet (à respecter dans tout nouveau composant)

- **Un seul `h1` par page** ; sur la fiche joueur, c'est le nom du joueur (la barre de titre utilise `heading={false}`). Pas de saut de niveau de titre.
- **Repères** : `header` (menu latéral = bannière), `nav` avec `aria-label` distinct (menu principal, sections de la fiche, pied de page), `main#main`, `footer`. Lien d'évitement en premier (`SkipLink`, texte selon la langue).
- **Navigation** (RGAA 12.2-12.4) : menu + **plan du site** (`/plan-du-site`, lien en pied de page) ; la page `/accessibilite` est aussi liée en pied de page. Toute nouvelle route : l'ajouter à `sitemap.ts` **et** à `SitemapView`.
- **Images** : décoratives `alt=""` quand le nom est déjà en texte à côté (`Portrait decorative`) ; informatives avec un `alt` utile quand elles sont le seul contenu du lien.
- **Couleurs** : texte ≥ 4,5:1 (3:1 si ≥ 24 px, ou ≥ 18,66 px gras). Jetons : `--orange` = `#a94d00`, `--muted` = `#4f5c79` ; gris des jours hors mois `#5a6783`. Ne jamais coder l'information par la couleur seule (les types d'événements ont aussi un libellé ; l'état d'un lien est écrit).
- **Mouvement** (RGAA 13.8) : aucune animation **infinie** ; les animations d'entrée sont courtes et coupées par `prefers-reduced-motion` (règle globale dans `globals.css`). Toute vidéo/animation > 5 s : **bouton Pause/Lecture** visible (`SkillVideo`), pas de démarrage automatique en `prefers-reduced-motion`, vidéo sans son.
- **Liens** : intitulé explicite ; lien qui s'ouvre dans un nouvel onglet = `rel="noopener noreferrer"` + texte « (nouvel onglet) » en `sr-only`. URL longues : `break-all` (reflow).
- **Formulaires** : chaque champ a une étiquette (`label` englobant ou `aria-label`) ; régions de résultat en `aria-live="polite"`.
- **Texte** : pas de texte sous 12 px ; ne jamais mettre du texte dans une image ; langue : `<html lang>` suit le bouton FR/EN ; les passages en langue différente devraient porter `lang` (limite connue).
- **Modale « voir en grand »** (`SkillVideo`) : `<dialog>` natif (`showModal`) → focus piégé, Échap ferme, contenu derrière inerte ; focus d'arrivée sur « Fermer », retour du focus sur le bouton d'origine ; titre (`aria-labelledby`) et description (`aria-describedby`) ; défilement de la page bloqué, fond flouté ; bouton Pause/Lecture dans la modale.
- **Alternatives** : la tier list se fait au clavier (sélection puis placement) ; les vidéos de compétences ont pour alternative la description de la compétence (`aria-describedby`).

## Contrôles manuels (non couverts par le script)

Ordre de lecture/tabulation logique · focus jamais piégé · fonctions au clavier seul · contenu au zoom 200 % et au texte agrandi · survol/focus qui révèle du contenu (fermable) · messages de statut annoncés · **test avec un lecteur d'écran réel (NVDA / VoiceOver) : jamais fait à ce jour** · contraste sur images/dégradés (le script ignore les fonds image : vérifier à l'œil les textes posés sur des visuels, ex. noms sur les tuiles de joueurs).

## Journal des passes (additif)

| Date | Portée | Corrigé | Reste |
|---|---|---|---|
| 2026-11-27 | Toutes les pages publiques (build de production) | Repère `header`, `nav` nommés, un seul `h1` (fiche joueur), lien d'évitement traduit, contrastes (`--orange`, gris du calendrier), animation infinie supprimée, bouton Pause/Lecture des vidéos + `aria-describedby`, plan du site, page Accessibilité, pied de page avec 3 liens, liens `_blank` annoncés, reflow de la page Sources, textes 11 px → 12 px, portraits décoratifs dans les cartes | Pas de test lecteur d'écran ; pas de transcription dédiée des vidéos ; contact d'accessibilité = l'adresse de l'éditeur (`A11Y_CONTACT`) ; `lang` non posé sur les termes anglais isolés ; textes posés sur images non mesurés |


## Thème sombre (2026-11-27)

- Bascule « Mode sombre » (bouton `aria-pressed`, mémorisée, sinon réglage du système). Les couleurs passent par des jetons (`--ink`, `--panel`, `--soft`, `--line`, `--muted`…) redéfinis sous `:root[data-theme="dark"]`.
- Règle : un **fond** bleu garde sa valeur claire (texte blanc dessus, ≥ 4,5:1) ; le **texte** bleu (liens, dates, étiquettes) est éclairci sous sombre (`.text-blue`, `.text-blue-deep` → #8fb8ff). Les zones qui restent claires dans les deux thèmes (héros d'accueil, texte du héros de la fiche) utilisent `.light-scope` / `.hero-bg`, qui remettent les jetons clairs.
- Éviter les couleurs en dur dans les composants (`#…` en `style`) : utiliser un jeton ou une variable CSS.
- Passe du 2026-11-27 : 20 pages auditées avec `tools/a11y/audit.js` en thème sombre, 0 défaut de contraste détecté après correction (liens bleus, étiquettes « Compétence », effets d'éveil, titres de groupes de la frise, pastilles actives). Non fait : mesure sur les dégradés et images (le script ne les évalue pas), test lecteur d'écran.

## Passe finale avant mise en ligne (2026-11-27)

- Audit `tools/a11y/audit.js` sur le build de production, **thème clair et sombre**, 20 pages : 0 défaut de contraste (les 6 alertes « Voir en grand / Lire la démonstration » sont du texte masqué `sr-only`, faux positifs).
- Reflow : 15 pages testées à 360 px en clair et en sombre, aucun défilement horizontal de la page (seules la frise et le comparateur défilent dans leur zone, au clavier).
- Dégradés calculés à la main : en-têtes de panneau blanc sur #17418f → #236fe6 (≥ 4,68:1 ; dégradé ramené de #2a78f0 à #236fe6, qui donnait 4,16:1 pour les petits textes), boutons blanc sur #236fe6/#1558c9 (4,68 / 6,42), texte bleu clair du thème sombre #8fb8ff sur #16223b (7,89).
- **Non fait** : test avec un lecteur d'écran réel (VoiceOver, NVDA) ; évaluation automatique des contrastes sur images (héros, vignettes) : texte toujours placé sur zone unie ou sur dégradé calculé.
