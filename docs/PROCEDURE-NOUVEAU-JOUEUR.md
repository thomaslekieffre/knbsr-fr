# Procédure : ajouter un nouveau joueur (et ne rien oublier)

> **À lire EN ENTIER avant chaque passe, même si tu crois la connaître.**
> Document **additif** : on ajoute (sections « Journal des passes », « Pièges appris », « Idées »), on corrige quand une étape change, on ne supprime jamais une leçon. Chaque passe se termine par une mise à jour de ce fichier.
> Public visé : Claude (ou toi) qui reprend le travail sans le contexte de la conversation d'origine.

Contexte : site **Kuroko's Global Guide**, **version EU uniquement**, tout en **français** (client du jeu en français), vocabulaire **« joueurs »** (jamais « persos/personnages »), site **global** : **aucune donnée liée à un compte** (rang S/A/B/C/D du compte, niveau, score, talent %, « possédé »). Les lettres S/A/B/C/D de la **tier list** sont autre chose (paliers de classement) et restent.

---

## 0. Règles de sécurité (non négociables)

1. **Lecture seule dans le jeu.** Ne **jamais** appuyer sur : Entraînement, Talent, Entraîner, Équiper, Changer d'attribut, Obtenir, « + » (achats), « Aller / Go / Accepter / Réclamer », tirages (« 1 tirage », « 10 tirages »), boutiques, modes de jeu (Match Classé/Normal, Histoire, Épreuve…), échange de code cadeau, le bouton ⇄ (changer de joueur/skin souhaité), « Agree/Accepter » d'une invitation d'équipe.
2. **Ne jamais taper à l'aveugle depuis le menu principal** : un tap au mauvais endroit peut lancer une partie. Toujours une capture d'écran + vérification avant de naviguer ; les scripts s'arrêtent si le jeu n'est plus au premier plan (`guard()`), et reconnaissent le menu principal (`is_main()`).
3. **Ne rien pousser sur GitHub/Vercel** : on commit en local, l'utilisateur pousse.
4. **Ne pas lancer l'émulateur sans que l'utilisateur le demande**, et l'éteindre (`adb emu kill`) quand on a fini. **Le jeu repasse en anglais à chaque redémarrage de l'émulateur** : l'utilisateur remet le français lui-même (c'est un réglage de compte : on n'y touche pas). Vérifier par capture que l'écran est en français avant de capturer.
5. Garder le Mac éveillé pendant les captures : `caffeinate -dims` (l'utilisateur veut l'ordinateur allumé).
6. Texte du jeu = faits, recopiés tels qu'affichés ; ne pas copier les textes/vidéos d'un site de fans. Les vidéos de compétences sont **nos** enregistrements de la démonstration du jeu.
7. Ne rien inventer : champ manquant = absent (le site affiche « à venir »). Une date déduite est signalée comme telle dans la note de l'événement.

---

## 1. Ce qu'il faut récupérer pour UN joueur (liste complète)

| # | Donnée | Où dans le jeu | Où ça atterrit |
|---|---|---|---|
| 1 | Nom exact, poste (PF/SG/SF/PG/C ou « ? »), école, voix (CV), titre, 2 tags, 5 barres de stats (Capacité physique, Capacité spéciale, Force mentale, Énergie, Technique) | Fiche → onglet **Détails** | `extracted/players/<slug>.json` |
| 2 | **5 compétences** : nom, description, **texte de talent complet** (fenêtre à faire défiler) | Détails → icône de compétence (fenêtre d'info) | idem (`skills[]`) |
| 3 | **Vidéo** de chaque compétence (démo ~6 s) | même fenêtre | `public/videos/<slug>/1-5.mp4` |
| 4 | **Icône** de chaque compétence | Détails | `public/skills/<slug>/1-5.jpg` |
| 5 | **6 nœuds d'éveil** : nom, effet, explication + icônes | onglet **Éveil** (taper chaque nœud) | `awakening.nodes[]` + `public/awakening/<slug>/1-6.jpg`. Les joueurs « spéciaux » (ZONE, Miracle) n'ont **pas** d'éveil : normal. |
| 6 | **2 liens** : nom, membres, bonus de talent (0/10/20/30/50/100 %) et d'éveil (niv. 1-6) | onglet **Lien** → carte du lien → onglets « Lien de talent » / « Lien d'éveil » | `bonds[]` |
| 7 | **Skins** : nom, bonus d'attribut, rareté, statut + vignette | onglet **Skin** (la bande se fait défiler) | `skins[]` + `public/skins/<slug>/*.jpg` |
| 8 | **Grand visuel détouré** (accueil + fiche) | onglet Skin (aucun texte posé sur l'art) | `public/heroes/<slug>.png` |
| 9 | **Portrait détouré** (grilles, calendrier, tier list) | carte du roster (liste « Joueur ») | `public/portraits/<slug>.png` |
| 10 | **Événements liés** (bannière, skin, entraînement spécial, dates) | Hall des événements + Actualités + Gacha | `data/events.json` |
| 11 | **Règles du gacha** de la bannière (garantie, taux, liste des garantis) | Gacha → « ? » | note de l'événement |

**Aussi, à chaque nouveau joueur (souvent oublié) :**
- Il apparaît dans les **liens d'autres joueurs** : refaire la capture des liens (et des fiches si besoin) des joueurs dont il est **membre** (la liste des membres change, ex. « L'élite bleue »). Voir §5.
- Il peut apparaître dans la **liste de garantie / probabilités** d'une bannière existante (notes d'événement à mettre à jour).
- Le **tier list** : il n'a pas de rang tant que l'utilisateur ne le place pas dans l'admin → penser à le signaler.
- Les **statistiques de l'accueil** (« 27 joueurs ») et le **tirage du héros** se mettent à jour tout seuls (déduits des données et de la présence de `public/heroes/<slug>.png`).

---

## 2. Préparation

```
# 1) émulateur (AVD Android Studio « kuroko », Android 14 arm64), uniquement si l'utilisateur le demande
cd ~ && (nohup ~/Library/Android/sdk/emulator/emulator -avd kuroko -no-snapshot-save > /tmp/emu.log 2>&1 &)
sleep 55
A=~/Library/Android/sdk/platform-tools/adb
$A shell monkey -p com.quickmagic.kuroko.eu 1      # lance le jeu
sleep 40; $A shell input tap 1200 775              # « Tap to Start » (écran de connexion SR-1)
# 2) l'utilisateur met le jeu en FRANÇAIS ; fermer les fenêtres d'annonce avec leur croix (1933,90), parfois deux fois,
#    UNE PAR UNE, avec une capture entre chaque (ne pas toucher « Appuyez pour accéder »)
# 3) garder le Mac éveillé
(nohup caffeinate -dims > /dev/null 2>&1 &)
```

Écran 2400×1080 paysage. Capture : `adb exec-out screencap -p > fichier.png`. Outils : `tools/game-capture/` dans le dépôt (copie unique depuis le 2026-11-30 ; les chemins sont dans `paths.py`). Le relevé vit dans `datamine/` à la racine du dépôt (vue d'ensemble : [RELEVE-DONNEES.md](RELEVE-DONNEES.md)). Binaires Swift à (re)compiler si absents :
```
sh tools/game-capture/build.sh   # ocr, ocr2, spell, cutout, cutout2
```
Dépendances : `ffmpeg` (vidéos), `sips` (recadrage), Python 3 sans Pillow (les scripts lisent les pixels via `sips -s format bmp`).

**Référence du menu principal** (pour `is_main()`) : `datamine/captures/ref_main_fr.png` = capture de l'écran d'accueil du jeu en français. À refaire si l'interface change.

---

## 3. Capture d'un nouveau joueur (étape par étape)

### 3.1 Trouver sa place dans le roster
Menu principal → onglet **Joueur** (1638,1015). Les filtres de poste (colonne de droite) : Tous (2060,246), C (2060,352), PF (2060,457), SF (2060,561), SG (2060,666), PG (2060,771). Une liste filtrée tient en 2 rangées de 5 : cartes aux colonnes x = 435, 766, 1098, 1430, 1762 et lignes y = 410 (1re) / 850 (2e). Le nouveau joueur est dans la liste de **son poste** (ou, sans poste « ? », dans « Tous » après défilement).
1. Ouvrir la liste du poste, **capturer** l'écran (`list_<poste>.png`) → repérer l'index (0-9) du nouveau joueur.
2. Ajouter dans **`scrape_fr.py`** (`PLAN`) l'entrée `("<POSTE>", <index>)` (et `scrape_videos.py`/`parse_fr.py`/`make_cutouts.py`/`crop_assets.py` via leurs dictionnaires `KEYS`) : clé `<POSTE>_<index>` → nom exact. ⚠ Les index d'un poste **changent** quand un joueur s'ajoute (tri du jeu) : après un ajout, **recapturer l'ordre** et corriger les clés de tout le poste, sinon un joueur reçoit les données d'un autre (le nom OCR de `01_details.png` doit toujours correspondre au nom de la clé : **le vérifier**).

### 3.2 Capture automatique de la fiche
```
cd tools/game-capture   # depuis la racine du dépôt
python3 scrape_fr.py <POSTE>_<index>        # ex. PF_6 ; sans argument = tous les joueurs du PLAN
```
Pour chaque joueur, dans `datamine/captures/fr/<clé>/` : `01_details.png`, `skill1_0..n.png` (… 5 compétences, la fenêtre est **défilée** par pas de 200 px jusqu'à ce que l'image ne bouge plus), `skin_0..2.png`, `bond.png`, `c0_talent/c0_awak/c1_talent/c1_awak.png`, `awaken_0..6.png`, `meta.json` (présent = joueur terminé ; le script saute les dossiers déjà faits : **supprimer le dossier** pour refaire).
Coordonnées utiles (si un script doit être adapté) : onglets de fiche Détails (315,990) / Skin (602,990) / Lien (889,990) / Éveil (1178,990) ; icônes de compétence (1626+158·k, 820) ; fenêtre d'info : repère « ouverte » = pixel (296,162) bleu ; défilement du texte `swipe 1770,760→560` ; fermeture = touche BACK uniquement si la fenêtre est ouverte ; liens : cartes (1835,240) et (2190,240), onglet « Lien d'éveil » (375,360), fermeture en tapant une zone vide (60,540) ; nœuds d'éveil (1775,520) (1865,447) (1963,525) (2055,447) (2150,520) (2245,445) ; flèche retour (225,83).

### 3.3 Conversion (OCR → fiche)
```
python3 parse_fr.py <clé>        # écrit datamine/extracted/players/<slug>.json.fr
```
**Puis la seconde lecture des compétences et des liens** (ajout 2026-11-29, plus fiable que `parse_fr.py` sur ces deux points) :
```
cd ocr && swiftc -O ocr2.swift -o ocr2 && swiftc -O spell.swift -o spell && cd ..   # une seule fois
python3 reocr_skills.py <clé>    # ~8 min pour 27 joueurs ; écrit extracted/_reocr/skills.json (cache OCR dans $REOCR_WORK)
python3 apply_reocr.py --dry     # aperçu, puis sans --dry : reporte descriptions + textes de talent dans extracted/players/
python3 reocr_bonds.py --dry     # paliers de liens écrits sur deux lignes, puis sans --dry
```
`apply_reocr.py` liste les textes qui ne finissent pas par une ponctuation : la plupart sont normaux (ligne bleue « …appuyez sur », « se déclenche passivement… ») ; un texte de talent coupé au milieu d'une phrase = fenêtre trop longue pour 6 défilements → recapturer avec plus de pas. Ensuite, passer le **correcteur** sur tous les textes du site (une ligne par texte sur l'entrée de `ocr/spell`, qui rend les mots inconnus) ; les mots inconnus restants doivent être des noms, des termes de basket (dunk, lay-up, contest…) ou des coquilles du jeu lui-même (« titule », Kasamatsu #1 : vérifié sur l'image, laissé tel quel).

**Relire le résultat** (nom, école, tags, 5 compétences, éveils, liens, skins), corriger les fautes d'OCR **à la main dans le JSON** (accents, `[Titre]` mal lus, noms de membres), puis renommer `.json.fr` → `.json`. Ne pas écraser un fichier relu sans le vouloir. Champs inconnus du schéma = rejet par `npm run validate:data` (schéma : `scripts/player-schema.mjs`).
Contrôles : stats = 5 barres de 1 à 5 ; `position` ∈ PG/SG/SF/PF/C ; noms de membres de liens = noms canoniques des 27+ joueurs ; pas de rang/niveau/score/talent %/possédé dans ce qui est publié (ils sont ignorés à la construction des données, mais ne pas les ajouter à la main).

### 3.4 Images
- **Icônes de compétences, d'éveil, vignettes de skins** : `python3 crop_assets.py` (recadre depuis `captures/fr/<clé>/` vers `public/skills|awakening|skins/<slug>/`, renseigne `skins[].image` dans le JSON). La rangée d'icônes est à (1653+158·k, 780) pour **toutes** les fiches normales (possédées ou non) et à (1626+158·k, 820) pour les fiches **spéciales** (ZONE, Miracle) : le script lit `special` dans le JSON (ancienne règle fausse : `owned`, qui décentrait les icônes). **Vérifier visuellement les 5 icônes de chaque nouveau joueur** (aucune ne doit être décentrée) ; le site les rogne en rond.
- **Grand visuel détouré** : `python3 make_cutouts.py` (ou `ONLY=<clé> python3 make_cutouts.py`) → `/tmp/cut/<slug>_hero.png`, source = `skin_0.png` (aucun texte posé sur l'art), choisit parmi `skin_0/1/2` une capture **sans bandeau d'annonce défilant**. Zones effacées d'office : bande de skins (1440,600,500,200) et aperçu vidéo (1530,0,500,715). Éclaboussures/éléments de décor accrochés à un joueur : ajouter une entrée dans le dictionnaire `post` de `make_cutouts.py` (rectangles dans le repère de l'image rognée). **Toujours regarder le résultat** sur fond bleu (`ffmpeg … overlay`) : main/ballon coupés, fragments de texte, décor. Puis copier : `cp /tmp/cut/<slug>_hero.png public/heroes/<slug>.png`.
- **Portrait détouré** : à partir de la **carte du roster** (capture de la liste du poste) : recadrer la carte (288 px de large, hauteur 370 depuis le haut de la carte ; colonnes x = 290/622/955/1288/1620 ; haut de carte y = 188 (1re ligne) / 676 (2e ligne)) → `public/portraits/<slug>.jpg` temporaire ; puis `cutout2 <carte>.jpg out.png /tmp/x.png 0 0 288 322` (retire la bande « Talent / Niv. » en bas) → `public/portraits/<slug>.png`. (Les portraits existants ont été faits ainsi.) Résolution limitée (288 px) : recapturer plus grand si possible.
- Si un joueur n'a **pas** de grand visuel/portrait/icônes, le site affiche des initiales ou le numéro de compétence (pas d'erreur) : les indicateurs `hasHero`, `hasPortrait`, `hasSkillIcons`, `hasAwakeningIcons`, `hasSkillVideos` sont calculés à `npm run data` d'après les fichiers.

### 3.5 Vidéos des compétences
```
python3 scrape_videos.py <clé>     # screenrecord 6 s par compétence → ffmpeg (recadrage 1118×642 à (262,237), 640 px, 24 fps, crf 32, sans audio)
```
→ `public/videos/<slug>/1-5.mp4` (~100 Ko chacune). Vérifier une image : `ffmpeg -ss 2 -i 3.mp4 -frames:v 1 /tmp/vf.png`.

---

## 4. Événements, gacha, annonces (à chaque sortie)

Menu principal → **Hall des événements** (215,790) : onglets de gauche « Événement limité » (215,215), « Événements de bonus » (217,370), « Actualités » (214,524), « Suivre ». Liste centrale (x≈470) à faire défiler.
```
python3 scrape_events_fr.py         # tout le Hall en lecture seule → datamine/captures/events_fr/<onglet>/NN_*.png + index.json
```
(⚠ la page « Winter Cup » a un bouton « Go Now » : le script ne fait que défiler, jamais taper.) Lire l'OCR de chaque page (titre, **période de l'événement**, tâches/paliers) et surtout **Actualités → Annonce de mise à jour** (liste officielle des nouveautés avec dates UTC).
**Gacha** (menu principal → Gacha (218,490)) : onglets « Limité » / « Permanent » (330,990) ; pour chaque bannière, capturer l'écran + le **« ? »** ((700,80) joueur, (708,88) tenue) ; faire défiler le texte ; fermer par la croix ((1736,232) joueur ; (1552,333) tenue). **Jamais** les boutons de tirage. Récupérer : date de retrait, points de chance (garantie à 120 ?), taux initial/total, garantie toutes les N tirages et **liste des joueurs garantis avec leurs taux**, report des tickets.
Écrire dans `data/events.json` (ids `YYYY-MM-DD-eu-<type>-<slug>`, champs `name`, `type` gacha|event|annonce, `start`, `end`, `players` (**slugs**), `region:"EU"`, `status` confirmed|theory, `sources`, `note`) : noms **tels qu'affichés en français**, heures en **UTC**. Une fin déduite d'un compte à rebours (ex. « 6 j 9 h ») est **signalée** dans la note. Un événement de bannière peut **remplacer** une prévision de même id (`prevision-banniere-NN-…`) : l'entrée manuelle gagne.

Mettre à jour aussi les **événements existants** qui changent (ex. liste des joueurs garantis, fin de bannière).

---

## 5. Passe d'intégration (À FAIRE À CHAQUE FOIS, dans cet ordre)

1. **Fiches des autres joueurs impactés** : relancer `scrape_fr.py` sur les joueurs dont les **liens** contiennent le nouveau joueur (supprimer leur dossier `captures/fr/<clé>` avant), puis `parse_fr.py` ; relire. Vérifier que « L'élite bleue »-type (liens à 5 membres) liste bien le nouveau joueur.
2. **Index du roster** : si l'ordre d'un poste a changé, **recontrôler** que chaque clé `<POSTE>_<index>` pointe encore vers le bon nom (OCR de `01_details.png`).
3. `cd ~/Desktop/kuroko-global-guide && npm run data` puis, **dans cet ordre** :
   `npm run validate:data` · `npm run typecheck` · `npx eslint src scripts` · `npm test` · `NEXT_DIST_DIR=.next-check npm run build ; rm -rf .next-check ; git checkout tsconfig.json` (le build avec `NEXT_DIST_DIR` réécrit `tsconfig.json` : toujours le restaurer).
4. **Contrôle visuel** (navigateur, serveur `npm run dev` sur :3000) pour le nouveau joueur et un joueur voisin :
   - `/players` : carte (portrait détouré, poste, école), compteur « 27 → N ».
   - `/players/<slug>` : grand visuel, stats, **5 compétences** (icône, **vidéo qui se lance**, description, textes de talent), **éveil** (6 nœuds + icônes), **liens** (membres cliquables), **skins** (vignettes), onglets de navigation.
   - `/` : le héros peut tomber sur le nouveau joueur ; stats « joueurs de la version EU » à jour ; pas de joueur par défaut qui clignote.
   - `/events` : bannière/événements du joueur, noms français, dates, notes de gacha.
   - `/tier-list` : rien à faire, mais **signaler** à l'utilisateur qu'il peut classer le joueur dans l'admin.
   - `/sources` : le texte reste exact.
5. **Rien d'un compte** : `grep -rn "testAccount\|compte de test" src` ne doit rien renvoyer ; pas de « Niv. », « Score », « Possédé », lettre de rang de compte sur les cartes ou les fiches.
6. **Commits** (un par fonctionnalité, jamais de push) : données joueur ; images ; vidéos ; calendrier/gacha ; docs. Message en français, factuel.
7. **Mettre à jour CE document** : « Journal des passes » (date, joueur, ce qui a été fait, ce qui manque), « Pièges appris » (tout ce qui a surpris), corriger toute étape devenue fausse. Mettre à jour la mémoire de Claude (`kuroko-site-etat-…`) si un fait durable change.
8. Éteindre l'émulateur (`adb emu kill`), vérifier qu'aucun script ne tourne (`pgrep -fl scrape_`), laisser `caffeinate` si l'utilisateur veut le Mac éveillé.

### Check-list « rien oublié » (cocher dans le journal de la passe)
- [ ] Nom/poste/école/CV/titre/tags/stats relevés (§3.2-3.3)
- [ ] 5 compétences : description + **texte de talent complet**
- [ ] 6 éveils (ou « pas d'éveil » pour un joueur spécial)
- [ ] 2 liens : membres + bonus talent + bonus éveil
- [ ] Skins : noms, bonus, rareté, vignettes
- [ ] Icônes compétences (5) et éveil (6)
- [ ] 5 vidéos
- [ ] Grand visuel détouré vérifié sur fond bleu
- [ ] Portrait détouré
- [ ] Événements + gacha (dates UTC, garanties, taux, liste des garantis) en français
- [ ] Autres joueurs dont les liens citent le nouveau joueur recapturés
- [ ] Notes des bannières existantes mises à jour (listes de garantie)
- [ ] validate · typecheck · eslint · tests · build
- [ ] Contrôle visuel (6 pages)
- [ ] Accessibilité : vidéos avec bouton Pause, images décoratives/`alt`, un seul h1, contrastes (voir `docs/ACCESSIBILITE.md`, passe rapide sur la fiche du nouveau joueur)
- [ ] Rien lié à un compte
- [ ] Commits faits, pas de push
- [ ] Ce document + mémoire mis à jour

---

## 6. Pièges appris (additif : ajouter, ne jamais supprimer)

- **Langue** : le jeu repasse en anglais à chaque redémarrage ; l'OCR français a besoin de `recognitionLanguages = ["fr-FR","en-US"]` (déjà dans `ocr.swift`).
- **Fenêtres d'annonce au lancement** : deux fenêtres successives ; croix en (1933,90) ; un tap en trop peut ouvrir le Hall des événements ou le **profil** (la flèche retour (225,83) du menu principal ouvre le profil !) → toujours vérifier par capture.
- **Crash natif** du jeu déjà observé : le script s'arrête (garde de premier plan) ; relancer le jeu, refermer les annonces, supprimer le dossier partiel, reprendre.
- **Index de roster** : voir §3.1 (ils bougent).
- **Bandeau d'annonce défilant** (« Félicitations à … pour avoir amélioré … ») sur les captures : il pollue l'OCR (titre de lien, nom de compétence) et le détourage ; le script de détourage choisit une capture sans bandeau ; pour les liens, le nom vient de `bond.png` (étiquettes des cartes), pas de l'en-tête de la fenêtre.
- **Textes de talent** : en deux colonnes visuelles ; fusion par similarité de lignes ; il reste des fautes (`[Titre]` lu `[TitreJ`) → relire. Format site : `[Titre] texte` ou `「Titre」 texte`.
- **Détourage** : Vision détoure bien le joueur mais embarque ce qui le touche (texte d'interface, éclaboussures de couleur d'école, coin de la bande de skins, aperçu vidéo). Solutions : onglet Skin comme source, rectangles à effacer, ouverture morphologique, composantes connexes. Les mains/ballons peuvent être coupés par le bord de l'écran.
- **Portraits** : cartes du roster en 288 px : un peu flous si agrandis.
- **`npm run lint` global** remonte des erreurs dans `.next-prod/` (ancien build) : lancer `npx eslint src scripts`.
- **`NEXT_DIST_DIR`** réécrit `tsconfig.json` : `git checkout tsconfig.json` après chaque build.
- **Schéma de validation** : tout champ inconnu d'une fiche est refusé ; ajouter un champ = modifier `scripts/player-schema.mjs` + `scripts/build-data.mjs` (copie du champ) + `src/lib/types.ts` + l'affichage.
- **Fichiers `data/players/*.json`** (saisies manuelles) sont fusionnés **en dernier** et peuvent écraser une fiche capturée si leurs compétences sont aussi nombreuses : ne pas y mettre de compétences.
- **Heures** : le jeu affiche des heures UTC dans les actualités ; le Hall affiche les mêmes heures (vérifié sur « 6h00 » = 06:00 UTC).
- **Skins** : la bande affiche 2-7 cartes ; faire défiler 2 fois ; une carte coupée par le bord de l'écran est ignorée (vérifier qu'aucune ne manque).

---

- **Icônes de compétences décentrées** (2026-11-27) : la rangée d'icônes dépend du type de fiche (normale / spéciale), pas de la possession du joueur ; toujours contrôler les 5 icônes.

---

- **OCR des fenêtres de compétence** (2026-11-29) : `parse_fr.py` dédoublonnait les lignes des captures défilées par ressemblance, ce qui supprimait des lignes voisines proches (« En contestant un **rebond, Atsushi Murasakibara étend ses bras** avec… ») ; le texte de talent, gris clair, était mal lu et les crochets 「」 devenaient `T`, `r`, `'`, `•`… `reocr_skills.py` corrige : recadrage ×2 + contraste, lecture **fr** (accents) **et ja** (crochets justes, sans accents) puis report des titres, recollage **géométrique** (décalage de défilement mesuré entre captures), choix de la lecture d'une ligne au **correcteur macOS** (`ocr/spell`).
- **Lignes coupées** : une ligne tronquée en haut/bas d'une capture est retirée, **sauf en bas de la dernière** (fin du texte). Ne pas fusionner deux lignes voisines au-dessous de 0,92 de ressemblance (Kise #3 : deux lignes quasi identiques, une perdue).
- **Noms de compétence sur deux lignes** (« Réception et tir rapide / à bras tendu ») : la fin du nom déborde dans la description ; `apply_reocr.py` garde le nom de la première lecture et retire ce débordement.
- **Liens** : les paliers écrits sur deux lignes étaient coupés (« Précision de » / « Précision del ») → `reocr_bonds.py`. Sur ces fenêtres, **ne pas agrandir ni contraster** l'image (le texte très clair disparaît). Le jeu écrit bien « tir mi-distance » (sans « à »).
- **Texte trop long** : Midorima #5 (talent) dépasse 6 défilements ; la fin (« …lors de son Accélération de fixation, bénéficiant d'une… ») n'a jamais été capturée. À recapturer.
- **Résolu le 2026-12-02** : fin de Midorima #5 capturée (environ 8 défilements) ; `scrape_fr.py` va désormais jusqu'à 15 et `reocr_skills.py` lit jusqu'à 20 captures. Les 28 autres textes arrivés au 5e défilement ont été contrôlés à l'image : complets.
- **Après un redémarrage**, le jeu peut demander une reconnexion (Facebook, Google, e-mail) : c'est à l'utilisateur de le faire.
- **La fenêtre d'annonce peut disparaître seule** : un tap sur sa croix (1933,90) tombe alors sur l'icône Courrier. Refaire une capture juste avant de taper ; dans le courrier, ne toucher que la flèche retour.
- **Chemins** : les scripts de travail pointaient encore vers `kuroko-datamine` / `kuroba-builder` après le renommage (corrigé le 2026-11-29). `parse_fr.py` ne lance plus `main()` à l'import (importé par `reocr_*.py`).

- **Un seul dossier** (2026-11-30) : `kuroko-game-captures` est devenu `datamine/` dans le dépôt, et `tools/game-capture/` est désormais la **seule** copie des scripts (plus de recopie). Les chemins passent tous par `tools/game-capture/paths.py` : ne plus jamais écrire `~/Desktop/...` en dur dans un script. Ne jamais versionner `datamine/apk`, `datamine/data` ni **aucune** capture, même de référence (dépôt public ; les captures montrent le pseudo et l'identifiant du compte ; droits de l'éditeur ; taille) : voir `.gitignore`.
- **Textes d'éveil défilants** (2026-12-02) : la zone sous les nœuds défile ; une seule capture coupait 121 textes sur 144. Le jeu **conserve le défilement** d'un nœud à l'autre : remonter en haut avant chaque nœud (`scrape_fr.awakening`). Contrôle : chaque éveil a un effet et finit par une ponctuation.
- **Liens : jusqu'à 4 par joueur** (2 colonnes × 2 rangées), pas 2. Et les fenêtres à 5 membres sont plus larges (l'ancien cadre de lecture perdait le premier membre). Remplace la mention « 2 liens » des §1, §3 et de la check-list.
- **Recapture partielle** : `python3 scrape_extra.py bonds|awakening|all CLÉ...` puis `python3 apply_recapture.py [--dry]` (ne touche que liens et éveils), puis `reocr_bonds.py` (restaurer ensuite `extracted/_reocr/avant_liens` si ces sauvegardes ne doivent pas changer). Vérifier à la main les paliers restés « Précision del ».
- **`reocr_skills.py CLÉ` réécrit `_reocr/skills.json` avec ces seules clés** : le sauvegarder avant et fusionner après.
- **Miracle Kuroko dans « Tout »** : sa position change avec le roster (au 2/12 : (1430,610) après 2 défilements). La vérifier avant capture.
- **Serveur de dev déjà lancé** sur :3000 : il peut ignorer un nouveau joueur (404). Vérifier sur une construction à part : `NEXT_DIST_DIR=.next-check npm run build && NEXT_DIST_DIR=.next-check npx next start -p 3123`.
- **Parcours Saisonnier** : mensuel (1er → dernier jour), icône du menu principal (322,235), « ? » (708,88) ; ne jamais toucher « Réclamer » ni « Avancé ».

- **L'ordre des listes suit la progression de talent DU COMPTE** (2026-12-09, « Classement par progression de talent ») : il change quand le compte progresse, et un badge NEW place le nouveau joueur en tête **jusqu'à la première ouverture de sa fiche** (ensuite il passe en fin de liste). Donc : ouvrir la fiche du nouveau joueur une fois, PUIS relever l'ordre de chaque poste et de « Tout », renommer les dossiers `captures/fr/<clé>` et les dictionnaires `KEYS` (parse_fr, make_cutouts, scrape_videos). `scrape_extra.py` vérifie maintenant le nom par OCR avant d'écrire (« MAUVAIS JOUEUR » sinon). Au 9/12 : SF = Kise, Liu Wei, Koganei ; PG = Kasamatsu, Takao, Furihata, Izuki, Imayoshi, Akashi ; C = Mitobe, Kobori, Kiyoshi, Ôtsubo, Wakamatsu, Murasakibara, ZONE Murasakibara ; Kuroko = ALL_6 ; Miracle Kuroko = 3 défilements jusqu'en bas puis (435,460).
- **Jusqu'à 5 liens** (ZONE Atsushi Murasakibara) : `CARDS` a 6 positions (3e rangée y=720) ; `parse_fr`/`reocr_bonds` lisent c0 à c5 ; étiquettes de la 3e rangée à y≈785-860. ZONE Daiki Aomine avait aussi un 5e lien jamais lu (« Ancien coéquipier »).
- **Nom sur deux lignes dans les fenêtres de lien** (« Zone Atsushi » / « Murasakibara ») : `parse_bond_pop` recolle les morceaux empilés avant `canon`.
- **ZONE Atsushi Murasakibara a un éveil** (pas les premiers ZONE ni Miracle) : la liste des fiches sans éveil est `parse_fr.NO_AWAKEN` (PF_4, PF_5, ALL_11). Sur sa fiche, les nœuds sont ~95 px plus à gauche (`scrape_fr.NODES_BY_KEY`, `crop_assets.NODES_BY_KEY`) et le texte commence à x≈1545 (lecture élargie à x≥1530). Contrôle : 6 éveils aux noms différents.
- **Menu principal changé** (mode « Défi de contre », bannière défilante) : `is_main()` ne le reconnaissait plus ; `captures/ref_main_fr.png` refaite le 9/12 (ancienne gardée en `_avant_2026-12-09`).
- **zsh** : `$VAR` contenant plusieurs clés n'est pas découpé ; passer les clés via `xargs`.
- **`apply_reocr.py`** retraite tous les joueurs du cache : pour un seul joueur, réduire temporairement `_reocr/skills.json` à ce joueur, appliquer, puis restaurer le cache fusionné.

---

## 7. Journal des passes (additif)

| Date | Joueur(s) / sujet | Fait | Reste / à surveiller |
|---|---|---|---|
| 2026-12-09 | ZONE Atsushi Murasakibara (C_6) + mise à jour du 9/12 | Fiche, 5 compétences + vidéos, 6 éveils, 5 liens, 3 skins, images ; recapture des liens des 28 autres joueurs (seul changement : 5e lien de ZONE Aomine) ; calendrier : gacha + tirage de skin ZONE Ultime, Trésor Miracle de Pointe, skin de Himuro au Gacha de skin souhaité, Fête de Noël, tâches de match, recharges et tirages cumulés ; ordre du roster corrigé | Skins des autres joueurs non recapturés (« Midorima – Astrologie d'hiver » cité au Memory Chanceux, absent de sa fiche) ; mode « Défi de contre » non relevé ; tier list : classer le joueur ; portrait un peu marqué par le cadre de la carte spéciale |
| 2026-12-02 | Midorima #5 | Texte de talent complet (3 passages ajoutés à la fin) | — |
| 2026-12-02 | Teppei Kiyoshi (C_1) + Parcours Saisonnier de décembre | Fiche, 5 compétences et vidéos, 6 éveils, 3 liens, 3 skins, images ; calendrier (pass, tirage de skin, Trésor Miracle, tâches de match) ; clés C_2 à C_5 décalées ; **recapture des éveils (texte défilé) et des liens (jusqu'à 4) de tous les joueurs** | Midorima #5 (talent) toujours à recapturer ; Winter Cup sans date ; « Pack en chaîne » (retrait le 7/12) et boutiques non saisis ; portrait 288 px |
| 2026-11-30 | Réorganisation | Dossier de captures fusionné dans le dépôt (`datamine/`), scripts unifiés dans `tools/game-capture/` (`paths.py`, `build.sh`), données extraites versionnées (captures, y compris de référence, locales), doc d'ensemble `docs/RELEVE-DONNEES.md` | Les anciens chemins `~/Desktop/kuroko-game-captures` n'existent plus |
| 2026-11-29 | Fautes d'OCR, 27 joueurs | Seconde lecture des 135 compétences (descriptions + talents) et des paliers de liens : lignes perdues retrouvées, crochets de titres, accents ; 64 → 1 mot inconnu du correcteur (« titule », coquille du jeu) ; 63 paliers de liens complétés ; 5 titres corrigés à la main | Midorima #5 : fin du talent jamais capturée (recapture) ; éveils et skins : aucun mot suspect au correcteur |
| 2026-11-25 → 27 | Les 27 joueurs du lancement EU (+ ZONE Daiki Aomine du 25/11) | Détails, compétences (texte de talent complet), éveils, liens, skins, icônes, vignettes, vidéos (135), grands visuels et portraits détourés, Hall des événements et gacha en français, calendrier | Winter Cup sans date ; boutiques non relevées ; textes de talent avec quelques fautes d'OCR ; portraits en 288 px |

---

## 8. Idées / améliorations possibles (additif)

- Capturer les cartes du roster à plus haute résolution (portraits plus nets).
- Automatiser la détection de l'ordre du roster (OCR des noms sur la liste filtrée) pour éviter les clés `<POSTE>_<index>` à la main.
- Vérifier automatiquement (OCR de `01_details.png`) que le nom correspond à la clé.
- Bannières d'événements en image (déjà capturées dans `captures/events_fr/limite/01_0.png`) à afficher dans le calendrier.
- Boutiques (cartes de membre, boutique à durée limitée, Trésor Miracle) : à relever si l'utilisateur le demande.


## Rappels de fin de passe (ajout 2026-11-27)

- **Textes de talent** : l'OCR confond souvent les crochets `[ ]` des titres (lus `T`, `I`, `!`, `l`, `j`, `i`…). `scripts/talent-clean.mjs` corrige les cas réguliers à la génération (testé : `npm test`). Après une nouvelle passe, relire les `talentText` qui ne commencent pas par `[` et ajouter une règle si une erreur revient.
- **Poids du site** : budget indicatif 40 Mo pour `public/` (aujourd'hui ≈ 28 Mo : vidéos 13, héros 7,5, portraits 2,5). Un héros PNG dépasse rarement 600 Ko ; vidéos ≈ 100 Ko chacune. Au-delà de 40 Mo, passer les héros en WebP.
