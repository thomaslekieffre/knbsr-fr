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
| `skills` | `{name, description?, type?}[]` | à venir (captures) |
| `talent` | `{name?, description?}` | à venir ; `talent_progress_pct` va dans le compte de test |
| `bonds` | `{name, progress?, activated?, members: string[], description?}[]` | `members` = noms complets, résolus en slugs |
| `awakening` | `{level, stars, stars_max, nodes[], nodes_unlocked[], nodes_read:[{name,effect,description}]}` | |
| `image` | string | optionnel : portrait que tu as le droit d'utiliser |
| `special` | boolean | cartes spéciales (ex. ZONE) |
| `owned`, `rank`, `level`, `score`, `talent_pct`, `talent_progress_pct` | | **relevé du compte de test** => `testAccount` |

Le roster (`roster_eu_*.json`) a la forme `{ "players": [ {name, position, owned, rank?, level?, talent_pct?, special?} ] }`.

Sortie générée (`src/data/players.generated.json`) : tableau de `Player` (voir `src/lib/types.ts`), avec `statsBars`, `skillSlots`, `testAccount: {owned, rank, level, score, talentPct}`, `bonds[].memberSlugs`, `sources`.

## Roadmap (`data/roadmap.json`, `roadmap_jp.json`)

```json
[{ "name": "…", "type": "gacha|collab|anniversaire|event", "start": "YYYY-MM-DD", "end": "YYYY-MM-DD",
   "players": ["Nom complet"], "region": "JP|EU", "status": "confirmed|estimated", "source": "…" }]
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
