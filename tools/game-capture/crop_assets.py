#!/usr/bin/env python3
"""Recadre depuis les captures FR : icônes de compétences, icônes d'éveil, vignettes de skins -> public/."""
import json, os, re, subprocess, sys
import paths as P
sys.path.insert(0, os.path.dirname(__file__))
import build_players as B, parse_fr as F
PUB = P.PUBLIC
def crop(src, out, x, y, w, h):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = out + ".tmp.png"
    subprocess.run(["sips", "-c", str(h), str(w), "--cropOffset", str(max(0, y)), str(max(0, x)), src, "--out", tmp], capture_output=True, check=True)
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "86", tmp, "--out", out], capture_output=True, check=True)
    os.remove(tmp)
import unicodedata
def slugify(n): return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFD", n).encode("ascii", "ignore").decode().lower()).strip("-")
OWNED_ICONS = [(1653 + 158 * k, 780) for k in range(5)]
OTHER_ICONS = [(1626 + 158 * k, 820) for k in range(5)]
NODES = [(1775, 525), (1865, 447), (1963, 525), (2055, 447), (2150, 520), (2245, 445)]
NODES_BY_KEY = {"C_6": [(1678, 525), (1768, 445), (1883, 525), (1983, 445), (2083, 525), (2183, 445)]}
for key, name in F.KEYS.items():
    if sys.argv[1:] and key not in sys.argv[1:]: continue
    d = f"{F.FR}/{key}"; slug = B.slugify(name)
    if not os.path.isdir(d): continue
    fp = f"{B.OUTD}/{slug}.json"; pl = json.load(open(fp)); special = bool(pl.get("special"))   # fiches « spéciales » (ZONE, Miracle) : rangée d'icônes plus basse ; toutes les autres (possédées ou non) : même rangée
    for k, (cx, cy) in enumerate(OTHER_ICONS if special else OWNED_ICONS, 1):
        crop(f"{d}/01_details.png", f"{PUB}/skills/{slug}/{k}.jpg", cx - 78, cy - 78, 156, 156)
    if key not in F.NO_AWAKEN:   # ZONE Atsushi Murasakibara a un éveil, nœuds décalés à gauche
        for k, (cx, cy) in enumerate(NODES_BY_KEY.get(key, NODES), 1):
            crop(f"{d}/awaken_0.png", f"{PUB}/awakening/{slug}/{k}.jpg", cx - 62, cy - 62, 124, 124)
    O = B.ocr([f"{d}/{f}" for f in ("skin_0.png", "skin_1.png", "skin_2.png") if os.path.exists(f"{d}/{f}")])
    done = {}
    for f in ("skin_0.png", "skin_1.png", "skin_2.png"):
        it = O.get(f"{d}/{f}")
        if not it: continue
        for a in [i for i in it if 825 < i["y"] < 860 and i["x"] > 1380 and re.search(r"\+\d|attribut", F.T(i))]:
            cx = a["x"] + a["w"] + 8 - 144   # le texte du bonus est aligné à droite de la carte
            nm = " ".join(F.T(i) for i in sorted([i for i in it if 860 < i["y"] < 935 and abs(i["x"] + i["w"] // 2 - cx) < 150 and not re.search(r"Équip|Changer|Skin|Lien|Éveil|Détails", F.T(i))], key=lambda i: (i["y"] // 25, i["x"])))
            nm = re.sub(r"(\s+[A-Z]{3,})+$", "", nm).strip()
            if len(nm) < 4: continue
            if cx - 145 < 1430 or cx + 145 > 2400: continue   # carte coupée par le bord
            if nm in done: continue
            done[nm] = (f, cx)
    pl_skins = {s["name"]: s for s in pl.get("skins", [])}
    for nm, (f, cx) in done.items():
        sk = slugify(nm)
        crop(f"{d}/{f}", f"{PUB}/skins/{slug}/{sk}.jpg", cx - 145, 612, 290, 262)
        if nm in pl_skins: pl_skins[nm]["image"] = f"/skins/{slug}/{sk}.jpg"
    json.dump(pl, open(fp, "w"), ensure_ascii=False, indent=1)
    print("ok", slug, len(done), "skins")
