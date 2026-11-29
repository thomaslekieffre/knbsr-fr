# Écrire et publier du contenu

Ce document explique comment ajouter ou modifier ce qui s'affiche sur le site : guides, événements, codes cadeau, tier lists, fiches de joueurs. Tout est dans des fichiers du dépôt (JSON ou Markdown) : il n'y a ni base de données ni back-office en ligne.

## En bref

1. `npm install` (une seule fois), puis `npm run dev`.
2. Ouvrir **http://localhost:3000/admin** (admin local) **ou** modifier les fichiers à la main (voir plus bas).
3. Vérifier la page concernée sur http://localhost:3000.
4. Publier : bouton « Publier » de l'admin (crée un commit local) **ou** `git add` + `git commit`, puis `git push`.
5. Vercel reconstruit le site tout seul après chaque `git push` sur `main` (1 à 2 minutes). Une branche autre que `main` donne un aperçu sur une adresse à part, sans toucher au site en ligne.

## L'admin local

`npm run dev`, puis http://localhost:3000/admin. Il n'existe **qu'en local** : il n'est ni construit ni servi en production (`next build` ignore les fichiers `*.dev.tsx` / `*.dev.ts`).

| Section | Ce qu'on y fait | Fichiers écrits |
|---|---|---|
| Événements | ajouter, modifier, masquer un événement ; prévision des bannières | `data/events.json`, `data/hidden-events.json`, `data/roadmap-forecast.json` |
| Codes | ajouter un code cadeau, marquer périmé / vérifié | `data/codes.json` |
| Guides | écrire un guide (FR + EN) | `content/guides/<slug>.fr.md` et `.en.md` |
| Tier lists | créer un patch, placer les joueurs, justifier ; publier des listes communautaires | `data/tierlists/<id>.json`, `data/community-tierlists/<id>.json` |
| Joueurs | corrections manuelles d'une fiche | `data/players/<slug>.json` |
| Fichiers | voir et restaurer les sauvegardes | — |

Chaque enregistrement est validé (mêmes règles que `npm run validate:data`) puis les données générées sont refaites. Une sauvegarde de l'ancien fichier est gardée (hors dépôt, dossier `.admin-backup/`) : « Annuler » la restaure.

« Publier » fait seulement un **commit local** des fichiers modifiés. Il faut ensuite lancer `git push` (la commande exacte est affichée).

## Écrire à la main

Après toute modification à la main : `npm run validate:data && npm run data`, vérifier la page, puis committer **le fichier modifié et le `src/data/*.generated.json` régénéré** (le site en ligne n'a pas accès aux captures du jeu et ne lit que les fichiers générés commités).

### Un guide

Deux fichiers : `content/guides/<slug>.fr.md` et `content/guides/<slug>.en.md` (les deux langues sont obligatoires). Gabarit et règles : [GUIDES.md](GUIDES.md).

```markdown
---
title: Titre du guide
summary: Une phrase de résumé.
category: bases            # bases | attaque | defense | progression | systemes
status: validated          # draft = brouillon, jamais affiché
source: relevé en jeu, version EU 101.109.21
updated: 2026-11-29
players: taiga-kagami      # optionnel, slugs séparés par des virgules
---
Introduction.

## Première section
Texte, **gras**, *italique*, [lien](https://…), listes `-` et `1.`.
```

`status: draft` = brouillon : le guide n'est affiché nulle part (ni en local, ni en ligne) tant qu'il n'est pas passé en `validated`.

### Un événement

Une entrée dans `data/events.json` (liste) :

```json
{
  "id": "2026-12-09-eu-gacha-nom-court",
  "name": "Nom affiché",
  "type": "gacha",
  "start": "2026-12-09",
  "end": "2026-12-23",
  "players": ["Atsushi Murasakibara"],
  "region": "EU",
  "status": "confirmed",
  "sources": ["Hall des événements, relevé en jeu le 2026-12-09"],
  "note": "Détails facultatifs (heures en UTC)."
}
```

- `type` : `gacha`, `event`, `patch`, `player`, `collab`, `anniversaire`…
- `status` : `confirmed` (vu en jeu ou annonce officielle, avec date) ou `theory` (non vérifié : affiché en pointillés).
- `end` : `null` si la fin n'est pas connue. Ne jamais inventer une date.
- `region` : seul `EU` est affiché.
- Pour retirer un événement du site sans le supprimer : ajouter son `id` dans `data/hidden-events.json`.

Détails des champs et de la fusion avec les captures : [DATA.md](DATA.md).

### Un code cadeau

Une entrée dans `data/codes.json`, liste `codes` :

```json
{ "code": "KBSREU1225", "reward": "Diamants ×100", "region": "eu", "expires": "2026-12-31",
  "permanent": false, "verified": true, "added": "2026-12-25", "source": "https://x.com/KBSR_EU/…" }
```

`expires` = dernier jour de validité (inclus) : le site classe le code en « périmé » le lendemain tout seul. `verified: true` seulement si le code a été testé sur le serveur EU.

### Une tier list

Aucune tier list n'est publiée pour l'instant : elles sont écrites à la main.

- **Avec l'admin** (le plus simple) : Tier lists → « Nouveau patch », placer les joueurs par poste (et dans la globale si voulu), donner pour chaque joueur classé une **justification** (la **source** est facultative : laisse-la vide si c'est ton avis), puis décocher « brouillon ».
- **À la main** : `npm run tier:new -- <id> "<nom du patch>" <AAAA-MM-JJ>` crée `data/tierlists/<id>.json` avec tous les joueurs en « non classés » ; déplacer les joueurs dans `S`/`A`/`B`/`C`/`D`, remplir `reason` (et `source` si besoin), puis passer `"draft": false`.

Un patch en `"draft": true` n'est affiché nulle part sur le site (seulement dans l'admin) : c'est l'état de travail. Le format complet, la globale et les listes communautaires : [TIERLIST.md](TIERLIST.md).

### Un nouveau joueur

Le relevé se fait dans le jeu (émulateur) avec les scripts de `tools/game-capture/`. Lire **en entier** [PROCEDURE-NOUVEAU-JOUEUR.md](PROCEDURE-NOUVEAU-JOUEUR.md) avant de commencer. Une simple correction de texte sur une fiche existante peut se faire dans `data/players/<slug>.json` (ou l'admin, section Joueurs), mais une correction qui doit survivre à un nouveau relevé va dans `~/Desktop/kuroko-game-captures/extracted/players/<slug>.json`.

## Règles de rédaction

- Dire **« joueur(s) »**, jamais « perso(s) » ni « personnage(s) ».
- Rien d'inventé : une valeur inconnue reste « à venir », une date non confirmée reste `theory`.
- Uniquement la **version EU** du jeu.
- Toujours les deux langues (FR et EN) pour les guides ; l'anglais est une traduction fidèle.
- Rien qui dépende d'un compte (rang, niveau, possession…).
- Accessibilité : un seul titre `#` par page (le titre du guide est déjà le `h1` : commencer les sections à `##`), des liens au texte explicite (pas de « cliquez ici »).

## Vérifier avant de publier

```bash
npm run validate:data   # schémas des fiches, événements, guides, tier lists
npm run typecheck && npm run lint
npm test
npm run build           # ce que Vercel lance
```

Si `npm run build` passe en local, il passera sur Vercel.
