# Écrire un guide

Un guide = deux fichiers dans `content/guides/` : `<slug>.fr.md` et `<slug>.en.md` (les deux langues sont obligatoires, `npm run validate:data` échoue sinon).

## Gabarit

```markdown
---
title: Titre du guide
summary: Une phrase qui résume le guide (liste et métadonnées).
category: bases            # bases | attaque | defense | progression | systemes
status: draft              # draft tant que non validé en jeu, puis validated
source: relevé en jeu, version 101.109.21 (ce qui a été relevé, sur quel joueur)
updated: 2026-11-23        # YYYY-MM-DD
players: taiga-kagami      # optionnel : slugs séparés par des virgules
---
Introduction (un ou deux paragraphes).

## Première section
Texte, **gras**, *italique*, [lien](https://…).

- liste à puces

## Deuxième section
```

Les titres `##` forment le sommaire ; le temps de lecture est calculé (≈ 200 mots/min). Markdown pris en charge : `##`, `###`, paragraphes, listes `-` et `1.`, citations `>`, gras, italique, code, liens.

## Règles

- **Uniquement des faits présents dans les données** (descriptions de compétences, textes de talents, nœuds d'éveil, systèmes visibles en jeu, événements sourcés). Pas de conseil « méta » sans source.
- Chaque guide cite sa `source` (ex. « relevé en jeu, version 101.109.21 »). Un guide non testé reste `status: draft` (badge et bandeau affichés).
- Dire les limites (texte tronqué, valeur non relevée) plutôt que combler.
- Le contenu en anglais est une traduction fidèle, pas un autre guide.

Ensuite : `npm run validate:data && npm run data`, vérifier `/guides/<slug>`, committer les `.md` et `src/data/guides.generated.json`.
