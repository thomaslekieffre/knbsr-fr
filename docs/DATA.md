# Formats de données

Tous les JSON sont en UTF-8. Les clés commençant par `_` sont des commentaires ignorés. Toute donnée absente = champ omis (affiché « à venir »).

## Fiche perso (entrée : `data/players/<slug>.json` ou `kuroko-datamine/extracted/players/<slug>.json`)

Même format que `aomine.sample.json` / `kagami.sample.json`. Champs reconnus :

| Champ | Type | Remarque |
|---|---|---|
| `name` | string | obligatoire |
| `slug` | string | optionnel, sinon dérivé du nom |
| `position` | `"PG"\|"SG"\|"SF"\|"PF"\|"C"` | toute autre valeur (`"?"`) => `null` |
| `school`, `cv`, `title` | string | |
| `tags` | string[] | ex. `["Offense","Block"]` |
| `stats_bars` / `stats_bars_max` | `{physical_ability, special_ability, spirit, stamina, technique}` / number | barres du jeu (/5) |
| `skill_slots` | number | |
| `skills` | `{slot?, name, description?, talent_text?, is_ultimate?, type?}[]` | `talent_text` = texte des talents de la compétence (« 「Titre」 texte … ») → `talentText` ; `is_ultimate` → `isUltimate` |
| `talent` | `{name?, description?}` | optionnel ; `talent_progress_pct` va dans le compte de test |
| `bonds` | `{name, progress?, activated?, members: string[]\|null, description?}[]` | `members` = noms complets résolus en slugs ; `null` = membres illisibles (affiché « non relevés ») |
| `awakening` | `{level, stars, stars_max, nodes: [{index, name, effect, description, unlocked}]}` | ancien format (`nodes: ["I",…]`, `nodes_unlocked`, `nodes_read`) encore accepté, normalisé en objets |
| `tabs` | string[] | informatif |
| `_unreadable` | string[] | notes de relevé (textes tronqués, éléments déduits), affichées sur la fiche |
| `image` | string | optionnel : portrait que tu as le droit d'utiliser |
| `special` | boolean | cartes spéciales (ex. ZONE) |
| `owned`, `rank`, `level`, `score`, `talent_pct`, `talent_progress_pct` | | **relevé du compte de test** => `testAccount` |

Le roster (`roster_eu_*.json`) a la forme `{ "players": [ {name, position, owned, rank?, level?, talent_pct?, special?} ] }`.

Sortie générée (`src/data/players.generated.json`) : tableau de `Player` (voir `src/lib/types.ts`), avec `statsBars`, `skillSlots`, `testAccount: {owned, rank, level, score, talentPct}`, `bonds[].memberSlugs`, `sources`.

### Validation et dossier `_vides`

`npm run validate:data` contrôle clés (toute clé inconnue sans `_` est une erreur) et types, nom obligatoire, `skills[].name`, `bonds[].name`. Fichiers vérifiés : `extracted/players/`, `data/players/`, `data/seed/*.sample.json`. Tout fichier d'un dossier `_vides` (ex. `extracted/_vides/`) est ignoré : c'est l'endroit des coquilles vides (fiches sans données réelles). `build-data` ne lit jamais `_vides`, ignore les `null`/tableaux vides et ne laisse pas une fiche partielle écraser une fiche plus complète.

### Ajouter une fiche

1. Copier `extracted/players/taiga-kagami.json` comme modèle, nommer `<slug>.json` ; ne renseigner que ce qui a été lu (`null` sinon, détails dans `_unreadable`).
2. `npm run validate:data` puis `npm run data`.
3. Vérifier `/players/<slug>` puis committer fiche générée (`src/data/*.generated.json`).

### Repli d'école

`school` dans `data/seed/roster_eu.json` : repli uniquement pour les persos dont l'école est certaine (nom lu dans le jeu). Une fiche complète l'emporte toujours.

## Roadmap (`data/roadmap.json`, `roadmap_jp.json`)

```json
[{ "name": "…", "type": "gacha|collab|anniversaire|event", "start": "YYYY-MM-DD", "end": "YYYY-MM-DD",
   "players": ["Nom complet"], "region": "JP|GLOBAL|SEA|EU", "status": "confirmed|estimated", "source": "…" }]
```
`roadmap_jp.json` peut aussi être `{ "events": [...] }`. `confirmed` = annonce officielle ; `estimated` = estimation théorique (déduite du calendrier JP).

## Tier list (`src/data/tierlist.json`)

`{ status: "draft"|"validated", updated: "YYYY-MM-DD"|null, tiers: ["S","A",…], entries: [{ slug, position, tier, reason_fr, reason_en }] }`. Les persos non listés apparaissent dans « Non classés ».

## Ressources (`src/data/resources.json`)

`sources[]`: `{ id, label_fr, label_en, kind: per_day|per_week|per_month|per_event, amount: number|null, note }`. `amount: null` = à confirmer. `example_amounts` : valeurs fictives du bouton « exemple ».

## Conseils (`src/data/tips.json`)

`tips[]`: `{ id, side: offense|defense|team, title_fr, title_en, text_fr, text_en, source, players?: slug[], status? }`. `source` obligatoire.

## État local du navigateur

`kuroba.account` (`{gameId, owned:[{slug, level?, rank?}]}`), `kuroba.resources`, `kuroba.lang`, `kuroba.theme`. Jamais envoyés à un serveur.
