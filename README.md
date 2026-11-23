# Kuroba Builder

Site communautaire **non officiel** (FR par défaut, EN en option) pour *Kuroko's Basketball: Street Rivals* (version EU/globale). Aucun visuel, modèle ou texte du jeu n'est repris : les portraits sont des initiales sur fond coloré (couleur d'école), avec un champ `image` optionnel.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4. Données en JSON dans le dépôt, aucune base de données, aucun appel externe. Déployable sur Vercel (non déployé ici).

## Démarrage

```bash
npm install
npm run build        # lance d'abord scripts/build-data.mjs (prebuild)
npm run typecheck && npm run lint
npm run validate:data  # valide le schéma des fiches (aussi lancé avant build/dev)
npm run dev          # (predev régénère aussi les données)
```

## Pages

`/` accueil · `/players` catalogue + `/players/[slug]` fiche · `/team` team builder 3v3 (équipe dans l'URL `?t=slug1,slug2,slug3`) · `/tier-list` · `/roadmap` · `/resources` simulateur · `/account` (localStorage uniquement) · `/tips` · `/sources` (sources & crédits).

## Structure

```
data/seed/            copie versionnée du roster EU + exemples (repli hors-ligne)
data/players/*.json   fiches perso saisies à la main (priorité maximale)
data/roadmap.json     entrées de roadmap saisies à la main (schéma ci-dessous)
scripts/build-data.mjs  fusion -> src/data/*.generated.json
src/data/             JSON générés (committés) + éditables : tierlist.json, resources.json, tips.json
src/i18n/             dictionnaires fr.ts / en.ts (+ useT / useTr)
src/lib/              types, accès aux données, logique team, stub d'import de profil
src/components/       composants UI et vues de pages
docs/DATA.md          formats JSON détaillés
```

## Données et fusion

`npm run data` (aussi exécuté avant `build` et `dev`) fusionne, du moins prioritaire au plus prioritaire :

1. `data/seed/*` ;
2. `~/Desktop/kuroko-datamine/extracted/` : `roster_eu_*.json`, `*.sample.json`, `players/<slug>.json` — **lecture seule** (autre chemin via `KUROKO_DATAMINE_DIR`) ;
3. `data/players/*.json`.

Si le dossier datamine est absent (ex. build Vercel), le repli est `data/seed` + les fichiers `src/data/*.generated.json` déjà committés : **pense à committer les `.generated.json` après un `npm run data`**.

## Valider les fiches

`npm run validate:data` (lancé automatiquement avant `build` et `dev`) vérifie clés et types de `extracted/players/*.json`, `data/players/*.json` et `data/seed/*.sample.json`, et échoue avec un message par fichier/champ. Les clés `_…` sont des commentaires libres ; un type `null` = inconnu. **Le dossier `extracted/_vides/` (coquilles vides) est toujours ignoré** : y ranger toute fiche sans données réelles. Dans `build-data`, une fiche partielle ne remplace jamais une fiche plus complète (compétences, bonds, nœuds d'éveil : le plus riche gagne) et les valeurs `null` sont ignorées.

## Ajouter un perso

- Automatique : déposer `kuroko-datamine/extracted/players/<slug>.json` (modèle complet : `taiga-kagami.json` ; voir `docs/DATA.md`), puis `npm run validate:data && npm run data`, et committer les `.generated.json`.
- Manuel : créer `data/players/<slug>.json` avec au minimum `{ "name": "…" }`, puis `npm run data`. Le `slug` est dérivé du nom (« Taiga Kagami » → `taiga-kagami`) ou fourni via `"slug"`.
- Les champs manquants s'affichent « à venir » ; rien n'est inventé.

## Mettre à jour la roadmap

Éditer `data/roadmap.json` (liste d'entrées, voir `docs/DATA.md`) ou fournir `kuroko-datamine/extracted/roadmap_jp.json` ; les entrées manuelles l'emportent (clé `region|name|start`). Puis `npm run data`. Règle d'affichage : `status: "confirmed"` = annonce officielle ; `"estimated"` = estimation théorique (badge).

## Autres fichiers éditables

- `src/data/tierlist.json` : `status: "draft"` tant que non validé, `updated` (date ISO), entrées par perso avec justification.
- `src/data/resources.json` : montants `null` = inconnus (à confirmer). Un exemple **fictif** est chargeable depuis l'interface (badge « exemple »).
- `src/data/tips.json` : chaque conseil cite sa source dans les données.

## Mon compte / import de captures

100 % local (localStorage). `src/lib/profileImport.ts` contient un **stub documenté** de l'extraction par IA, volontairement non branché : pas d'API externe, pas de serveur, pas de clé dans le dépôt.

## Choix simples faits (à revoir si besoin)

- i18n sans routage par locale : le choix FR/EN est mémorisé en localStorage (le HTML statique est en FR ; l'EN s'applique après hydratation).
- « Rang », « niveau », « score » et « talent % » viennent du **compte de test** : affichés comme tels, jamais comme caractéristiques intrinsèques ; le filtre « rang » porte sur ce relevé.
- L'école vient des fiches complètes ; à défaut, d'un repli `school` dans `data/seed/roster_eu.json` (uniquement les persos de Seirin, nom d'école lu dans le jeu) ; sinon « à venir ». Ne rien ajouter à ce repli sans source certaine. Les valeurs des bonus d'école et de bonds ne sont pas dans les données : le team builder calcule seulement *quels* bonds sont actifs (tous les membres présents) et les écoles communes.
- Un perso au poste « ? » dans le jeu a `position: null`.
- Tier list, conseils et roadmap démarrent sans classement/dates inventés.
- Le sélecteur de joueur du team builder est un `<select>` natif (accessible, simple sur mobile).
- Next.js 16 : `cacheComponents` du gabarit a été retiré (pages statiques classiques).
