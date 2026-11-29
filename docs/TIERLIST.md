# Tier list versionnée par patch

Chaque version est un fichier `data/tierlists/<patchId>.json` (le nom du fichier = `patch.id`). La page `/tier-list` affiche la **dernière version** (date la plus récente) ; un sélecteur permet de voir les précédentes, et la vue « Changements depuis le patch précédent » (monté / descendu / nouveau / retiré) est **calculée automatiquement** par comparaison avec le patch daté juste avant.

## Format

```json
{
  "patch": { "id": "patch-2-0", "name": "Patch 2.0", "date": "2027-01-15", "region": "EU" },
  "draft": true,
  "positions": {
    "PG": {
      "S": [{ "slug": "yukio-kasamatsu", "reason": "…", "source": "https://… ou « test en jeu, 2027-01-16 »" }],
      "A": [], "B": [], "C": [], "D": [],
      "unranked": [{ "slug": "koki-furihata" }]
    },
    "SG": {}, "SF": {}, "PF": {}, "C": {}, "?": {}
  },
  "notes": { "fr": "…", "en": "…" }
}
```

- Postes : `PG SG SF PF C`, plus `?` pour les joueurs au poste inconnu dans le jeu. Un joueur doit être dans le poste de sa fiche.
- Rangs : `S A B C D` et `unranked` (« non classés »).
- Un joueur **classé** exige `reason` (justification). `source` (URL ou relevé daté) est **facultative** : sans source, le classement est l'avis de l'auteur et aucune ligne « Source » n'est affichée. Un joueur non classé n'a besoin de rien.
- `reason` et `notes` : chaîne simple, ou `{ "fr": "…", "en": "…" }` (recommandé).
- `draft: true` affiche le bandeau « Brouillon · à valider ». Passer à `false` (ou retirer) uniquement après validation.
- Chaque joueur classé a une justification (l'avis de l'auteur suffit) ; sans justification, laisser en `unranked`.

## Workflow de mise à jour à chaque patch

1. `npm run tier:new -- <id> "<nom du patch>" <YYYY-MM-DD> [région]` : copie le dernier patch (nouveau fichier en `draft: true`, nouveaux joueurs ajoutés en non classés).
2. Éditer `data/tierlists/<id>.json` : déplacer les joueurs concernés, renseigner `reason` (et `source` si le classement s'appuie sur une source).
3. `npm run validate:data && npm run data` (vérifie schéma, slugs, doublons ; régénère `src/data/tierlists.generated.json`).
4. Vérifier `/tier-list` (onglet « Changements »), puis committer le JSON de patch **et** le `.generated.json`.
5. Retirer `draft` une fois validé.

Aucune tier list n'est publiée pour l'instant (le classement provisoire « Lancement EU » sur les barres de stats a été retiré le 2026-11-29 : les tier lists sont écrites à la main). Sans patch précédent, `npm run tier:new` crée un squelette où tous les joueurs sont non classés. Tant qu'aucun patch publié (non brouillon) n'existe, le site affiche « Aucune tier list publiée pour l'instant ».

## Galerie, globale et tier lists utilisateur

- `/tier-list` : galerie (globale + un poste par carte, historique des patchs, communauté, bouton « Créer ma tier list »). Détail : `/tier-list/global`, `/tier-list/pg|sg|sf|pf|c` (`?patch=<id>` ouvre un ancien patch). Les joueurs au poste inconnu restent sur `/tier-list/inconnu`.
- **Globale** : clé optionnelle `global` du patch, même forme qu'un poste (`{ "S": [{slug, reason, source}], …, "unranked": [] }`), **sans contrainte de poste**. Elle n'est jamais déduite des postes : sans clé `global`, la page affiche « pas encore établie ». Un joueur peut figurer à la fois dans son poste et dans la globale.
- **Communauté** : un fichier `data/community-tierlists/<id>.json` (nom = `id`) par liste, publiée à la main après réception du lien (Discord) :

```json
{ "v": 1, "id": "ma-liste", "scope": "global", "title": "…", "author": "pseudo", "date": "2026-11-20",
  "contact": "https://… (optionnel, https uniquement)", "tiers": { "S": ["slug"], "A": [], "B": [], "C": [], "D": [] } }
```

  `scope` = `global` ou `PG|SG|SF|PF|C` (les joueurs doivent alors être à ce poste). Validé par `npm run validate:data`, slugs vérifiés et copie vers `src/data/community-tierlists.generated.json` par `npm run data`. Pour publier une liste reçue : décoder son lien (`/tier-list/partage#d=…`) ou la recréer, puis ajouter le fichier. Aucune liste fictive n'est jamais ajoutée.
- **Créateur / partage** : tout reste côté navigateur (localStorage `kuroba.tierlists.v1`). Le lien `/tier-list/partage#d=<base64url>` encode `[1, périmètre, titre, auteur, [[S],[A],[B],[C],[D]]]` (slugs de joueurs, 6000 caractères max, rejet des slugs inconnus, doublons, mauvais postes). Code : `src/lib/userTierlist.ts` (testé).
