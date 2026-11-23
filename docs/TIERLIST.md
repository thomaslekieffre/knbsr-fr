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
- Un joueur **classé** exige `reason` (justification) et `source` (URL ou relevé daté). Un joueur non classé n'a besoin de rien.
- `reason` et `notes` : chaîne simple, ou `{ "fr": "…", "en": "…" }` (recommandé).
- `draft: true` affiche le bandeau « Brouillon · à valider ». Passer à `false` (ou retirer) uniquement après validation.
- Aucun classement ne doit être inventé : sans justification sourcée, laisser en `unranked`.

## Workflow de mise à jour à chaque patch

1. `npm run tier:new -- <id> "<nom du patch>" <YYYY-MM-DD> [région]` : copie le dernier patch (nouveau fichier en `draft: true`, nouveaux joueurs ajoutés en non classés).
2. Éditer `data/tierlists/<id>.json` : déplacer les joueurs concernés, renseigner `reason` et `source`.
3. `npm run validate:data && npm run data` (vérifie schéma, slugs, doublons ; régénère `src/data/tierlists.generated.json`).
4. Vérifier `/tier-list` (onglet « Changements »), puis committer le JSON de patch **et** le `.generated.json`.
5. Retirer `draft` une fois validé.

Le premier fichier, `eu-launch.json` (« Lancement EU, 12 nov. 2026 »), est un brouillon où tous les joueurs sont non classés.
