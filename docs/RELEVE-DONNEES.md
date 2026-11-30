# Relevé des données : comment on récupère les infos du jeu

Ce document explique **d'où viennent les données du site** et **comment les mettre à jour**, de l'émulateur jusqu'à la mise en ligne. Il sert de vue d'ensemble ; pour ajouter un joueur pas à pas, la référence détaillée reste [PROCEDURE-NOUVEAU-JOUEUR.md](PROCEDURE-NOUVEAU-JOUEUR.md) (à lire **en entier** avant une passe).

## Le principe en une phrase

Le jeu n'a pas d'API publique et ses fichiers de données sont chiffrés : on **lit l'écran du jeu**, comme un joueur. Un émulateur Android fait tourner le jeu, des scripts naviguent dans les menus **en lecture seule** et prennent des captures d'écran, un OCR local (macOS Vision) lit le texte, et on obtient des fiches JSON que le site affiche.

> Limite volontaire : on ne déchiffre pas les fichiers du jeu et on n'instrumente pas le jeu (pas de Frida, pas de hook). Captures d'écran uniquement.

## La chaîne complète

```
 Jeu (version EU, com.quickmagic.kuroko.eu) dans l'émulateur Android
        │  adb : taps + captures d'écran (lecture seule)
        ▼
 datamine/captures/…            captures PNG brutes (locales, non versionnées)
        │  OCR Vision local (tools/game-capture/ocr) + scripts parse_* / reocr_*
        ▼
 datamine/extracted/…           fiches JSON des joueurs, événements bruts (VERSIONNÉ)
        │  + data/*.json         saisies à la main : événements, codes, tier lists (VERSIONNÉ)
        │  npm run data          (scripts/build-data.mjs : fusion + validation)
        ▼
 src/data/*.generated.json      ce que le site lit (VERSIONNÉ)
        │  git push sur main
        ▼
 Vercel → https://knbsr-fr.vercel.app
```

Les **images** (icônes, vignettes de skins, grands visuels détourés, portraits) et les **vidéos** de compétences sont découpées depuis les mêmes captures et écrites directement dans `public/`.

## Organisation du dépôt

Tout est dans **un seul dossier**, `kuroko-global-guide/` :

| Dossier | Contenu | Sur GitHub ? |
|---|---|---|
| `src/`, `scripts/`, `content/`, `data/`, `public/` | le site, ses scripts de données, guides, saisies à la main, images | oui |
| `tools/game-capture/` | scripts de capture, d'OCR, de détourage (Python + Swift) | oui (sauf les binaires compilés) |
| `datamine/extracted/` | fiches JSON relevées en jeu = **source** des fiches joueurs | oui |
| `datamine/captures/` | captures brutes (plusieurs Go) et écrans de référence des scripts | **non**, local |
| `datamine/apk/`, `datamine/data/`, `datamine/assets/`, `datamine/schema/` | fichiers du jeu (APK, bundles) | **non**, local |

Pourquoi les fichiers du jeu et les captures restent hors de GitHub : le dépôt est **public** ; les captures montrent le pseudo et l'identifiant du compte de jeu ; et redistribuer l'APK ou les fichiers du jeu enfreindrait les droits de l'éditeur ; en plus ils pèsent plusieurs Go (GitHub refuse les fichiers de plus de 100 Mo). Les captures brutes ne servent qu'à refaire une extraction : tout ce qui en sort (JSON, images recadrées, vidéos) est versionné. Les règles sont dans `.gitignore` (section « Relevé du jeu »).

Le dossier `datamine/` peut vivre ailleurs : variable d'environnement `KUROKO_CAPTURES_DIR` (lue par `scripts/build-data.mjs`, `scripts/validate-data.mjs` et `tools/game-capture/paths.py`).

Sur Vercel, `datamine/` est exclu (`.vercelignore`) : le build garde les `src/data/*.generated.json` commités tels quels. **Donc : toujours lancer `npm run data` et committer les `.generated.json` après un relevé.**

## Installer l'environnement de relevé (une fois)

macOS obligatoire pour l'OCR et le détourage (frameworks Vision / AppKit).

1. **Android Studio** + un AVD nommé `kuroko` (Android 14, image « Google Play », arm64). Installer le jeu depuis le Play Store dans l'émulateur et se connecter. (BlueStacks et MuMu ont été essayés : écran noir / blocage SMS, abandonnés.)
2. **Outils** : `ffmpeg` (vidéos), `sips` (fourni avec macOS), Python 3 (aucun paquet requis, les pixels sont lus via `sips`), Xcode Command Line Tools (`swiftc`).
3. **Compiler les outils Swift** :
   ```sh
   sh tools/game-capture/build.sh
   ```
4. **Dépendances du site** : `npm install`.
5. **Écrans de référence** (non versionnés : ils montrent le pseudo et l'identifiant du compte de jeu). Les scripts comparent l'écran courant à ces captures pour savoir où ils sont. Sur une nouvelle machine, jeu en français, les refaire avec `adb exec-out screencap -p > datamine/captures/<nom>.png` :
   - `ref_main_fr.png` : menu principal (utilisé par `scrape_all.py` / `scrape_fr.py` pour reconnaître l'accueil) ;
   - `03_main.png`, `04_player_list.png`, `ref_popup_open.png`, `ref_quit_dialog.png` : menu principal, liste des joueurs, fenêtre d'info ouverte, fenêtre « quitter le jeu ? » (anciens scripts `scrape_players.py`).

## Lancer une session

```sh
# émulateur + jeu
(nohup ~/Library/Android/sdk/emulator/emulator -avd kuroko -no-snapshot-save > /tmp/emu.log 2>&1 &)
sleep 55
A=~/Library/Android/sdk/platform-tools/adb
$A shell monkey -p com.quickmagic.kuroko.eu 1
# garder le Mac éveillé pendant les captures
(nohup caffeinate -dims > /dev/null 2>&1 &)
```

Ensuite, **à la main** : mettre le jeu en **français** (il repasse en anglais à chaque redémarrage de l'émulateur) et fermer les fenêtres d'annonce (croix en haut à droite, une à une). Les scripts supposent un écran 2400×1080 en paysage et le jeu en français.

À la fin : `adb emu kill`.

### Règles de sécurité (non négociables)

Les scripts sont en **lecture seule** et s'arrêtent si le jeu n'est plus au premier plan. Ne jamais toucher : entraînement, talent, équiper, « + » (achats), tirages, boutiques, modes de jeu, « Aller / Go / Réclamer », échange de code, invitations d'équipe. Ne jamais taper à l'aveugle depuis le menu principal (risque de lancer une partie). Détails : section 0 de la procédure.

## Les scripts (`tools/game-capture/`)

Lancer depuis n'importe où : `python3 tools/game-capture/<script>.py`. Les chemins viennent de `paths.py`.

### Chaîne actuelle (client en français)

| Étape | Script | Entrée → sortie |
|---|---|---|
| Capturer les fiches | `scrape_fr.py [<POSTE>_<index>]` | jeu → `datamine/captures/fr/<clé>/` (détails, 5 compétences défilées, skins, liens, éveils, `meta.json`) |
| Lire les fiches | `parse_fr.py <clé>` | captures → `datamine/extracted/players/<slug>.json.fr` (à relire puis renommer en `.json`) |
| Seconde lecture des compétences | `reocr_skills.py` puis `apply_reocr.py [--dry]` | plus fiable sur les descriptions et textes de talent (accents, crochets 「」) |
| Seconde lecture des liens | `reocr_bonds.py [--dry]` | paliers de liens écrits sur deux lignes |
| Icônes et vignettes | `crop_assets.py` | captures → `public/skills/`, `public/awakening/`, `public/skins/` |
| Grands visuels détourés | `make_cutouts.py` (`ONLY=<clé>` pour un seul) | captures → `/tmp/cut/` ; vérifier puis copier dans `public/heroes/` |
| Vidéos de compétences | `scrape_videos.py <clé>` | `adb screenrecord` + ffmpeg → `public/videos/<slug>/1-5.mp4` |
| Hall des événements | `scrape_events_fr.py` | jeu → `datamine/captures/events_fr/<onglet>/` ; on lit les pages puis on écrit `data/events.json` à la main |

Outils Swift : `ocr/ocr` et `ocr/ocr2` (OCR Vision, sortie JSON avec positions), `ocr/spell` (mots inconnus du dictionnaire français, pour traquer les fautes d'OCR), `cutout/cutout2` (détourage local).

### Anciens scripts (premier relevé, client en anglais)

`scrape_players.py`, `scrape_all.py`, `build_players.py`, `add_talents.py`, `scrape_bonds.py`, `parse_bonds.py`, `apply_bonds.py` : première version de la chaîne, gardée pour mémoire. `build_players.py` reste importé par les autres scripts (liste des clés, fonction OCR) : ne pas le supprimer.

## Ce qui ne vient pas de l'émulateur

| Donnée | Où l'écrire | Comment on l'obtient |
|---|---|---|
| Événements, bannières, gacha | `data/events.json` | lecture des captures du Hall et des « Annonces de mise à jour » ; noms **en français tels qu'affichés**, heures **UTC** |
| Codes cadeau | `data/codes.json` | listes communautaires (sources citées dans chaque entrée) ; `verified: true` seulement après test en jeu |
| Tier lists | `data/tierlists/` | écrites à la main (`npm run tier:new`, voir [TIERLIST.md](TIERLIST.md)) |
| Guides | `content/guides/*.fr.md` + `.en.md` | écrits à la main (voir [GUIDES.md](GUIDES.md), [ECRIRE.md](ECRIRE.md)) |
| Corrections ponctuelles d'une fiche | `datamine/extracted/players/<slug>.json` | à la main ; c'est la source, une correction faite ici survit à `npm run data` |

## Publier après un relevé

```sh
npm run data            # fusion → src/data/*.generated.json
npm run validate:data
npm run typecheck && npm run lint && npm test
npm run build           # optionnel, ce que fera Vercel
git add -A && git commit -m "…"   # un commit par sujet (fiches, images, vidéos, événements, docs)
git push                # = mise en ligne (Vercel)
```

Puis contrôle visuel des pages touchées (liste dans la procédure, §5.4).

## À quelle fréquence

- **Chaque mise à jour du jeu / nouvelle bannière** (environ toutes les deux semaines) : Hall des événements + gacha → `data/events.json`.
- **Nouveau joueur** : procédure complète ([PROCEDURE-NOUVEAU-JOUEUR.md](PROCEDURE-NOUVEAU-JOUEUR.md)), y compris les autres joueurs dont les liens le citent.
- **Codes** : vérifier les sources et les dates de fin ; retirer ou marquer les codes périmés.

## Problèmes connus

- Le jeu repasse en **anglais** à chaque redémarrage de l'émulateur.
- Le jeu peut **planter** (crash natif) : le script s'arrête ; relancer, refermer les annonces, supprimer le dossier de capture partiel, reprendre.
- Les **index du roster** (`<POSTE>_<index>`) changent quand un joueur s'ajoute : revérifier le nom lu sur `01_details.png`.
- Un **bandeau d'annonce défilant** peut polluer l'OCR et le détourage.
- Liste complète et à jour : section « Pièges appris » de la procédure.
