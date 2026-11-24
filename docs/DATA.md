# Formats de données

Tous les JSON sont en UTF-8. Les clés commençant par `_` sont des commentaires ignorés. Toute donnée absente = champ omis (affiché « à venir »).

## Fiche joueur (entrée : `data/players/<slug>.json` ou `kuroko-datamine/extracted/players/<slug>.json`)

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

`level_max` (booléen) → `testAccount.levelMax`. Le roster (`roster_eu_*.json`) a la forme `{ "players": [ {name, position, owned, rank?, level?, talent_pct?, special?} ] }`.

Sortie générée (`src/data/players.generated.json`) : tableau de `Player` (voir `src/lib/types.ts`), avec `statsBars`, `skillSlots`, `testAccount: {owned, rank, level, score, talentPct}`, `bonds[].memberSlugs`, `sources`.

### Validation et dossier `_vides`

`npm run validate:data` contrôle clés (toute clé inconnue sans `_` est une erreur) et types, nom obligatoire, `skills[].name`, `bonds[].name`. Fichiers vérifiés : `extracted/players/`, `data/players/`, `data/seed/*.sample.json`. Tout fichier d'un dossier `_vides` (ex. `extracted/_vides/`) est ignoré : c'est l'endroit des coquilles vides (fiches sans données réelles). `build-data` ne lit jamais `_vides`, ignore les `null`/tableaux vides et ne laisse pas une fiche partielle écraser une fiche plus complète.

### Ajouter une fiche

1. Copier `extracted/players/taiga-kagami.json` comme modèle, nommer `<slug>.json` ; ne renseigner que ce qui a été lu (`null` sinon, détails dans `_unreadable`).
2. `npm run validate:data` puis `npm run data`.
3. Vérifier `/players/<slug>` puis committer fiche générée (`src/data/*.generated.json`).

### Repli d'école

`school` dans `data/seed/roster_eu.json` : repli uniquement pour les joueurs dont l'école est certaine (nom lu dans le jeu). Une fiche complète l'emporte toujours.

## Événements (`extracted/events.json` + `data/events.json`)

Sources : `extracted/events.json` puis `extracted/events_global.json` (liste ou champ `events`), puis `data/events.json` (liste manuelle) ; chaque source l'emporte sur la précédente. Fusion par `id` (à défaut clé `region|name|start`). Format d'une entrée (noms de champs tolérants : `name|title`, `start|date|start_date`, `source|url|sources[]`) :

```json
{ "id": "optionnel", "name": "…", "type": "gacha|collab|anniversaire|event|patch|player|…", "start": "YYYY-MM-DD", "end": "YYYY-MM-DD|null",
  "players": ["Nom complet"], "region": "EU", "status": "confirmed|estimated", "source": "https://…", "note": "…" }
```

**Région affichée : EU uniquement.** Le site ne parle que de la version EU (serveur européen, lancé le 12 nov. 2026). Seuls les événements dont `region` figure dans la liste d'inclusion `INCLUDED_REGIONS = ["EU"]` (`scripts/build-data.mjs`) sont affichés. Toute autre valeur (JP, SEA, US, NA, GLOBAL), ou une région absente, est ignorée à l'affichage ; les fichiers source ne sont ni modifiés ni supprimés, et `npm run data` affiche le nombre d'entrées ignorées. **Étendre plus tard** : ajouter la région voulue à `INCLUDED_REGIONS` (puis réintroduire un champ `region` dans le type `GameEvent`, le filtre et les badges, retirés de l'interface).

Sortie `src/data/events.generated.json` : `status` devient `confirmed` ou `theory` (tout ce qui n'est pas `confirmed`), `sources[]`, `playerSlugs[]`, `id` unique (page `/events/<id>`). `_meta.collected_at` du fichier source va dans `events.meta.generated.json` ; `_meta.limits` n'est pas repris (il décrit une collecte multi-régions). La région n'est pas exposée dans la sortie. **Aucune date n'est estimée par le site**, à l'exception des dates indicatives de la prévision communautaire (section suivante).

### Calendrier

- Seuls les événements avec un `start` valide (`YYYY-MM-DD`) sont placés ; `start` null = « Sans date précise ». `end` null = l'événement n'occupe qu'un seul jour, son jour de début (jamais une fin inventée, jamais une barre étirée).
- Plage de mois navigable calculée à partir des données : premier mois = mois du plus ancien `start` ; dernier mois = mois de la plus tardive des dates (`start` ou `end`) + 1 mois. Ajouter un événement étend la plage sans modifier le code.
- Couleurs par `type` : `gacha`, `event`, `annonce`, autres (un seul jeu de couleurs) ; `status: confirmed` = barre pleine, `theory` = pointillés.
- Roadmap : générée depuis la prévision (section suivante), plus depuis une annonce. L'ancienne annonce « Ordre de sortie supposé » d'un site de fans est masquée (`HIDDEN_EVENT_IDS` dans `scripts/build-data.mjs`) et retirée de `data/events.json`.
- Les événements `indicative: true` (prévision) sont exclus de l'accueil (événements récents, compteur).

## Prévision communautaire des bannières (`data/roadmap-forecast.json`)

Transcription d'une infographie communautaire (faits uniquement, image non copiée). Format :

```json
{ "source": { "name", "author", "visual", "note" },
  "anchor": { "eventId": "<id dans data/events.json>", "start": "2026-11-12", "end": "2026-11-25" },
  "waves": [ { "id": "vague-1", "name": "…", "note": "…|null" } ],
  "items": [ { "order": 0..12, "wave": "<id de vague>|null (n°0)", "name": "Nom EN", "slug": "<portrait>|null",
               "variant": "MIRACLE|ZONE|SP|LAST GAME|CLASSIQUE", "nickname": "…|null", "uncertain": false,
               "weeksAfterPrevious": 2, "companion": { "name", "slug", "variant" } } ] }
```

`items[0]` (n°0) est l'ancre confirmée (événement « Trial of Shadow & Light ») ; `weeksAfterPrevious` vaut `null` pour lui et un **entier > 0** pour les suivants ; `order` doit être continu 0, 1, 2… ; `companion` (optionnel) sert au n°0 (second joueur du portail). `uncertain: true` = « place pas sûre » (pastille « ? »). `npm run validate:data` contrôle clés, types, ordre, intervalles, vagues et ancre (id existant dans `data/events.json`, même date de début).

**Calcul des dates indicatives** (`scripts/forecast-schema.mjs`, UTC) : la bannière n°1 démarre le jour où se termine le portail d'ancre (`anchor.end`, doit égaler la fin de l'événement d'ancre ; vérifié au build) ; ensuite début de n°k = début de n°(k-1) + `weeksAfterPrevious` × 7 jours (les changements restent le même jour de la semaine). Exemple : n°1 = 2026-11-25, n°2 = 2026-12-09, n°3 = 2026-12-30 … n°12 = 2027-07-07. Le premier intervalle « +2 sem. » de l'infographie reste affiché dans la roadmap mais ne sert plus au calcul de n°1.

**Sortie** : `build-data` crée un événement par bannière n°1 à 12 (id stable `prevision-banniere-NN-<nom>-<variante>`, `type: gacha`, `status: theory`, région EU, sans `end`, `indicative: true`, `source` = nom de la prévision, sans URL) dans `events.generated.json`, et `roadmap-forecast.generated.json` (items avec `start`, `eventId`, `label`) pour le bloc roadmap. Le calendrier les affiche en pointillés et sa plage de mois s'étend automatiquement (dernier mois = août 2027).

**Mettre à jour la prévision** quand elle change : modifier `items` (ordre, variantes, intervalles, `uncertain`) dans `data/roadmap-forecast.json`, ou le remplacer par une nouvelle prévision (nouvelle `source`), puis `npm run validate:data && npm run data`, vérifier `/events` et committer les `.generated.json`. Si une bannière devient officielle, la saisir comme événement `confirmed` dans `data/events.json` et ré-ancrer la prévision (`anchor.eventId` / `anchor.start` / `anchor.end`, n°0 = cette bannière) en retirant les bannières déjà sorties de `items`.

## Tier list

Voir `docs/TIERLIST.md` (`data/tierlists/<patchId>.json`, un fichier par patch, généré dans `src/data/tierlists.generated.json`).

## Guides

Voir `docs/GUIDES.md` (`content/guides/<slug>.fr.md` + `.en.md`, généré dans `src/data/guides.generated.json`).

## Visuels

`public/portraits/<slug>.jpg` (288x370) et, si disponible, `public/heroes/<slug>.jpg` (grand visuel de fiche, recadrage x 700-1560, y 40-930 d'une capture `01_details.png`). `build-data` pose `hasPortrait` / `hasHero` sur chaque fiche ; sans grand visuel, la fiche utilise le portrait agrandi sur fond de couleur d'école. Ce sont des captures du jeu, utilisées à titre de site de fans, retirées sur demande des ayants droit.
