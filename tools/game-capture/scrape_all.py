#!/usr/bin/env python3
"""Capture lecture seule de toutes les fiches joueurs via les filtres de poste (sans PIL).
Gestes autorisés : filtre de poste, carte, onglets Details/Bond/Awakening, icônes de compétences,
nœuds d'éveil, flèche retour, BACK uniquement si une fenêtre d'info est ouverte.
JAMAIS : Training, Talent, Train, Obtain, +, gacha, boutique.
Usage : python3 scrape_all.py [filtres...]   (défaut : PF SG SF C PG ALL4)
"""
import os, struct, subprocess, sys, time, json

ADB = os.path.expanduser("~/Library/Android/sdk/platform-tools/adb")
OUT = os.path.expanduser("~/Desktop/kuroko-game-captures/captures/all_players")
COLS = [435, 766, 1098, 1430, 1762]
ROW_Y = [410, 850]
BACK_ARROW = (225, 83)
TAB_DETAILS, TAB_BOND, TAB_AWAKE = (315, 990), (889, 990), (1178, 990)
SKILLS = [(1626, 820), (1784, 820), (1942, 820), (2101, 820), (2259, 820)]
NODES = [(1775, 520), (1865, 447), (1963, 525), (2055, 447), (2150, 520), (2245, 445)]
FILTERS = {"ALL": (2060, 246), "C": (2060, 352), "PF": (2060, 457), "SF": (2060, 561), "SG": (2060, 666), "PG": (2060, 771)}


def adb(*a):
    return subprocess.run([ADB, "-s", "emulator-5554", *a], capture_output=True)


def alive():
    r = adb("shell", "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'").stdout.decode(errors="ignore")
    return "com.quickmagic.kuroko.eu" in r


def guard():
    if not alive():
        sys.exit("le jeu n'est plus au premier plan (fermé ou planté) : arrêt de sécurité")


def key_back(wait=1.6):
    guard(); adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(wait)


def tap(p, wait=1.6):
    guard(); adb("shell", "input", "tap", str(p[0]), str(p[1])); time.sleep(wait)


def swipe(x1, y1, x2, y2, ms=700, wait=0.8):
    guard(); adb("shell", "input", "swipe", str(x1), str(y1), str(x2), str(y2), str(ms)); time.sleep(wait)


def shot(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(adb("exec-out", "screencap", "-p").stdout)
    return path


def pixels(path, pts):
    bmp = "/tmp/_scr.bmp"
    subprocess.run(["sips", "-s", "format", "bmp", path, "--out", bmp], capture_output=True)
    d = open(bmp, "rb").read()
    off = struct.unpack("<I", d[10:14])[0]; w, h = struct.unpack("<ii", d[18:26]); bpp = struct.unpack("<H", d[28:30])[0]
    row = ((w * bpp + 31) // 32) * 4
    out = []
    for x, y in pts:
        yy = (h - 1 - y) if h > 0 else y
        i = off + yy * row + x * (bpp // 8)
        out.append((d[i + 2], d[i + 1], d[i]))
    return out


TMP = os.path.expanduser("~/Desktop/kuroko-game-captures/captures/_tmp_all.png")


def state():
    """'popup' | 'list' | 'sheet'"""
    shot(TMP)
    p_pop, p_all = pixels(TMP, [(296, 162), (2100, 700)])
    if p_all[0] < 150 and p_all[2] > 220:
        return "list"
    if p_pop[0] < 100 and p_pop[2] > 200:
        return "popup"
    return "sheet"


REF_MAIN = os.path.expanduser("~/Desktop/kuroko-game-captures/captures/ref_main_fr.png")
_MAIN_PTS = [(x, y) for x in range(80, 2340, 90) for y in (1000, 1040)]


def is_main():
    """Menu principal : barre du bas identique à la capture de référence."""
    a = pixels(TMP, _MAIN_PTS)
    b = pixels(REF_MAIN, _MAIN_PTS)
    ok = sum(1 for p, q in zip(a, b) if all(abs(p[i] - q[i]) < 40 for i in range(3)))
    return ok >= 0.85 * len(a)


def to_list():
    for _ in range(8):
        s = state()
        if s == "sheet" and is_main():
            tap((1638, 1015), 3.5)   # onglet « Joueur » (liste des joueurs)
            continue
        if s == "list":
            return
        if s == "popup":
            key_back(1.5)
        else:
            tap(BACK_ARROW, 2.5)
    sys.exit("impossible de revenir à la liste : arrêt")


def capture(d):
    os.makedirs(d, exist_ok=True)
    tap(TAB_DETAILS, 2.0)
    shot(f"{d}/01_details.png")
    for i, p in enumerate(SKILLS, 1):
        tap(p, 2.2)
        s = state()
        if s != "popup":
            time.sleep(1.5); s = state()
        shot(f"{d}/skill{i}_a.png")
        if s == "popup":
            swipe(1770, 740, 1770, 480, 700, 0.8)
            shot(f"{d}/skill{i}_b.png")
            key_back(1.6)
        else:
            print("  ! pas de fenêtre pour la compétence", i, flush=True)
        if state() != "sheet":
            to_list(); return False
    tap(TAB_BOND, 2.2); shot(f"{d}/bond.png")
    tap(TAB_AWAKE, 2.5); shot(f"{d}/awaken_0.png")
    for i, p in enumerate(NODES, 1):
        tap(p, 1.4); shot(f"{d}/awaken_{i}.png")
    return True


def main():
    plan = sys.argv[1:] or ["PF", "SG", "SF", "C", "PG"]
    for f in plan:
        for idx in range(10):
            to_list()
            tap(FILTERS["ALL" if f.startswith("ALL") else f], 2.0)
            row, col = divmod(idx, 5)
            if f.startswith("ALL"):
                idx_only = int(f[3:] or 4)
                if idx != idx_only:
                    continue
            d = f"{OUT}/{f}_{idx}"
            if os.path.exists(f"{d}/meta.json"):
                continue
            tap((COLS[col], ROW_Y[row]), 3.0)
            if state() == "list":
                print("fin du filtre", f, "à l'index", idx, flush=True)
                break
            ok = capture(d)
            json.dump({"filter": f, "index": idx, "ok": ok, "t": time.strftime("%H:%M:%S")}, open(f"{d}/meta.json", "w"))
            print("OK", f, idx, ok, flush=True)
    to_list()


if __name__ == "__main__":
    main()
