#!/usr/bin/env python3
"""Seconde lecture des paliers des liens (fenêtres « Lien de talent » c<k>_talent.png et « Lien d'éveil » c<k>_awak.png).

parse_fr.py ne gardait que la première ligne de chaque palier : un effet écrit sur deux lignes était coupé
(« Précision de » au lieu de « Précision de tir à 3 pts ouvert+0,75% »). Ici chaque palier reprend ses lignes de suite,
sur une image recadrée, agrandie et contrastée. Seuls les effets coupés (l'ancien est un début du nouveau) sont remplacés
dans extracted/players/<slug>.json (copie de l'ancien fichier dans extracted/_reocr/avant_liens/).
usage : python3 reocr_bonds.py [--dry]
"""
import json, os, re, shutil, subprocess, sys, unicodedata
from parse_fr import KEYS, FR
import build_players as B

HERE = os.path.dirname(os.path.abspath(__file__))
OCR2 = os.path.join(HERE, "ocr", "ocr2")
EXT = os.path.join(os.path.dirname(HERE), "extracted")
WORK = os.environ.get("REOCR_WORK", "/tmp/reocr")
CROP = "crop=1400:440:500:560"  # sans agrandissement ni contraste : le texte gris clair y est mieux lu
DRY = "--dry" in sys.argv

def fold(s): return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()

def tiers(items):
    """[(seuil, effet)] : une entrée commence par « … atteignent N % : » ou « … sont à N : », les lignes suivantes la complètent."""
    out = []
    for i in sorted(items, key=lambda i: (i["y"], i["x"])):
        t = i["text"].strip().rstrip("|").strip()
        m = re.search(r"(?:atteignent|sont à)\s*(\d+)\s*%?\s*:\s*(.*)$", t)
        if m: out.append([int(m.group(1)), m.group(2).strip(), i["y"]])
        elif out and 0 < i["y"] - out[-1][2] < 40 and not re.search(r"Débloqué|Niveau|Lien", t):
            out[-1][1] = (out[-1][1] + " " + t).strip(); out[-1][2] = i["y"]
    clean = lambda e: re.sub(r"\btir a (?=\d)", "tir à ", re.sub(r"\s+(?=[+-]\d)", "", e)).rstrip(". ")
    return [(n, clean(e)) for n, e, _ in out]

def main():
    os.makedirs(WORK, exist_ok=True); os.makedirs(os.path.join(EXT, "_reocr", "avant_liens"), exist_ok=True)
    jobs = []
    for key, name in KEYS.items():
        for k in (0, 1):
            for kind in ("talent", "awak"):
                src = f"{FR}/{key}/c{k}_{kind}.png"
                if os.path.exists(src):
                    dst = f"{WORK}/{key}_c{k}_{kind}.png"
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-vf", CROP, dst], check=True)
                    jobs.append((B.slugify(name), k, kind, dst))
    O = json.loads(subprocess.run([OCR2, "fr-FR,en-US", *[j[3] for j in jobs]], capture_output=True, text=True, check=True).stdout)
    fixes = 0
    for slug in sorted({j[0] for j in jobs}):
        path = os.path.join(EXT, "players", f"{slug}.json")
        if not os.path.exists(path): continue
        p = json.load(open(path)); bonds = p.get("bonds") or []; changed = False
        for _, k, kind, f in [j for j in jobs if j[0] == slug]:
            if k >= len(bonds): continue
            d = bonds[k].get("description") or ""
            label = "niv. {n} : " if kind == "awak" else "{n} % : "
            for n, eff in tiers(O.get(f, [])):
                m = re.search(re.escape(label.format(n=n)) + r"(.*?)(?= · |\.$)", d)
                if not m: continue
                old = m.group(1)
                if old != eff and len(eff) > len(old) and fold(eff).startswith(fold(old).rstrip(" l")):
                    print(f"  {slug} lien {k + 1} {label.format(n=n)}{old!r} → {eff!r}")
                    d = d[:m.start(1)] + eff + d[m.end(1):]; changed = True; fixes += 1
            bonds[k]["description"] = d
        if changed and not DRY:
            shutil.copy(path, os.path.join(EXT, "_reocr", "avant_liens", f"{slug}.json"))
            json.dump(p, open(path, "w"), ensure_ascii=False, indent=1)
    print(("(essai) " if DRY else "") + f"{fixes} paliers complétés")

if __name__ == "__main__":
    main()
