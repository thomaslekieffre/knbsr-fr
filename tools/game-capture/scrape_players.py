#!/usr/bin/env python3
"""Capture automatique des fiches persos (lecture seule) depuis l'émulateur via adb.

Gestes AUTORISÉS uniquement : carte du roster, onglets Details/Bond/Awakening,
icônes de compétences (fenêtre d'info), nœuds d'éveil, flèche retour, touche BACK
quand une fenêtre d'info est ouverte.
JAMAIS : Training, Talent, Train, Start Training, Reset All, boutons "+", gacha, boutique.

Usage : python scrape_players.py [--only "Taiga Kagami"] [--limit N]
Sortie : ../captures/players/<NN>_<slug>/*.png  (+ meta.json)
"""
import argparse, json, os, re, subprocess, sys, time
import paths as P
from PIL import Image, ImageChops

SERIAL = "emulator-5554"
ROOT = P.DATAMINE
OUT = f"{ROOT}/captures/players_v2"
ROSTER = f"{ROOT}/extracted/roster_eu_101.109.21.json"
REF = f"{ROOT}/captures/04_player_list.png"  # écran roster de référence
REF_MAIN = f"{ROOT}/captures/03_main.png"      # menu principal
REF_QUIT = f"{ROOT}/captures/ref_quit_dialog.png"  # fenêtre « quitter le jeu ? »
PLAYER_TAB = (1638, 1020)
QUIT_CANCEL = (1000, 722)   # bouton Cancel de la fenêtre « quitter le jeu ? »
EMPTY_AREA = (60, 540)      # zone vide à gauche, ferme les fenêtres d'info

# --- coordonnées (écran 2400x1080 paysage) ---
BACK_ARROW = (225, 83)
COLS = [435, 766, 1098, 1430, 1762]
ROW_Y = {0: 410, 1: 850, 2: 850}      # la rangée 2 s'obtient après un défilement de ~490 px
TAB_DETAILS, TAB_BOND, TAB_AWAKE = (315, 990), (889, 990), (1178, 990)
SKILLS = [(1653, 780), (1811, 780), (1969, 780), (2128, 780), (2286, 780)]
NODES = [(1775, 520), (1865, 447), (1963, 525), (2055, 447), (2150, 520), (2245, 445)]


def adb(*a, check=True):
    return subprocess.run(["adb", "-s", SERIAL, *a], capture_output=True, check=check)


def tap(p, wait=1.6):
    adb("shell", "input", "tap", str(p[0]), str(p[1])); time.sleep(wait)


def swipe(x1, y1, x2, y2, ms=500, wait=0.7):
    adb("shell", "input", "swipe", str(x1), str(y1), str(x2), str(y2), str(ms)); time.sleep(wait)


def key_back(wait=1.4):
    adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(wait)


def shot(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(adb("exec-out", "screencap", "-p").stdout)
    return path


def _diff(a, b, box):
    x = Image.open(a).convert("L").crop(box)
    y = Image.open(b).convert("L").crop(box)
    return sum(ImageChops.difference(x, y).getdata()) / (x.width * x.height)


def at_roster():
    """Vrai seulement si le texte « PLAYERS » de l'en-tête ET l'onglet « All » (filtres de
    postes, à droite) sont présents : deux zones qui n'existent que sur la liste des persos."""
    tmp = f"{ROOT}/captures/_tmp.png"
    shot(tmp)
    return _diff(tmp, REF, (330, 40, 560, 80)) < 6 and _diff(tmp, REF, (1950, 200, 2160, 290)) < 6


REF_POPUP = f"{ROOT}/captures/ref_popup_open.png"


def popup_open():
    tmp = f"{ROOT}/captures/_tmp.png"; shot(tmp)
    return _diff(tmp, REF_POPUP, (950, 990, 1450, 1050)) < 14


NAME_BOX = (160, 280, 760, 380)   # nom du perso sur la fiche


def same_name_as(path_a, path_b):
    return _diff(path_a, path_b, NAME_BOX) < 4


def on_main_menu():
    tmp = f"{ROOT}/captures/_tmp.png"; shot(tmp)
    return _diff(tmp, REF_MAIN, (40, 985, 2360, 1060)) < 8


def on_quit_dialog():
    tmp = f"{ROOT}/captures/_tmp.png"; shot(tmp)
    return _diff(tmp, REF_QUIT, (900, 310, 1230, 360)) < 6 and _diff(tmp, REF_QUIT, (860, 690, 1150, 760)) < 6


def ensure_roster():
    """Retour à la liste des persos SANS la touche BACK. Ne confirme jamais « quitter »."""
    for _ in range(10):
        if at_roster():
            return
        if on_quit_dialog():
            tap(QUIT_CANCEL, 1.5)
        elif on_main_menu():
            tap(PLAYER_TAB, 3.0)
        elif popup_open():
            key_back(1.5)
        else:
            tap(BACK_ARROW, 2.2)
    sys.exit("Impossible de revenir à la liste des persos : arrêt par sécurité.")


def goto_roster_top():
    ensure_roster()
    for _ in range(6):
        swipe(1100, 350, 1100, 950, 500, 0.5)
    time.sleep(1.0)


def open_card(k):
    row, col = divmod(k, 5)
    goto_roster_top()
    if row >= 2:
        swipe(1100, 800, 1100, 310, 1500, 1.5)
    tap((COLS[col], ROW_Y[row]), 3.0)


PREV_NAME_SHOT = None


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def scrape(k, name):
    d = f"{OUT}/{k:02d}_{slug(name)}"
    os.makedirs(d, exist_ok=True)
    open_card(k)
    if at_roster():
        sys.exit(f"{name} : la carte ne s'est pas ouverte, on est toujours sur la liste. Arrêt.")
    tap(TAB_DETAILS, 2.0)
    shot(f"{d}/01_details.png")
    # garde-fou : le nom affiché doit être différent de celui du perso précédent
    global PREV_NAME_SHOT
    if PREV_NAME_SHOT and same_name_as(f"{d}/01_details.png", PREV_NAME_SHOT):
        sys.exit(f"{name} : la fiche affichée est la même que celle du perso précédent. Arrêt.")
    PREV_NAME_SHOT = f"{d}/01_details.png"
    # compétences : fenêtre d'info (texte parfois défilant -> 2 captures)
    for i, p in enumerate(SKILLS, 1):
        tap(p, 2.2)
        if not popup_open():
            time.sleep(1.5)
        opened = popup_open()
        shot(f"{d}/skill{i}_a.png")
        if opened:
            swipe(1770, 740, 1770, 480, 700, 0.8)
            shot(f"{d}/skill{i}_b.png")
            key_back(1.5)        # BACK uniquement parce qu'une fenêtre est ouverte
        else:
            print(f"  ! {name} : pas de fenêtre pour la compétence {i}", flush=True)
        tmp = f"{ROOT}/captures/_tmp.png"; shot(tmp)
        if not same_name_as(tmp, f"{d}/01_details.png"):
            sys.exit(f"{name} : on a quitté la fiche après la compétence {i}. Arrêt.")
    tap(TAB_BOND, 2.2)
    shot(f"{d}/bond.png")
    tap(TAB_AWAKE, 2.5)
    shot(f"{d}/awaken_0.png")
    for i, p in enumerate(NODES, 1):
        tap(p, 1.4)
        shot(f"{d}/awaken_{i}.png")
    json.dump({"index": k, "name": name, "captured": time.strftime("%Y-%m-%d %H:%M:%S")},
              open(f"{d}/meta.json", "w"))
    print("OK", k, name, flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only")
    ap.add_argument("--limit", type=int, default=99)
    ap.add_argument("--start", type=int, default=0)
    a = ap.parse_args()
    owned = [p["name"] for p in json.load(open(ROSTER))["players"] if p.get("owned")]
    # ordre d'affichage du roster (tri par progression du talent), cf. extracted/roster_*.json
    for k, name in enumerate(owned[: a.limit]):
        if k < a.start or (a.only and name != a.only):
            continue
        scrape(k, name)
    goto_roster_top()


if __name__ == "__main__":
    main()
