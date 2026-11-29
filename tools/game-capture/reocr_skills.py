#!/usr/bin/env python3
"""Seconde lecture des fenêtres de compétence (nom, description, texte de talent), plus fiable que parse_fr.py.

- recadre la zone de texte de la fenêtre, l'agrandit x2 et renforce le contraste (le texte de talent est gris clair) ;
- lit chaque image deux fois : en français (accents justes) et en japonais + français (crochets 「」 des titres justes),
  puis reporte les titres de la lecture japonaise sur la lecture française ;
- recolle les captures défilées par recouvrement de lignes consécutives (au lieu d'un dédoublonnage par ressemblance,
  qui perdait des lignes voisines) ; les lignes coupées par le bord du cadre sont ignorées.

usage : python3 reocr_skills.py [CLÉ ...]  → écrit extracted/_reocr/skills.json ({slug: [{slot,name,description,talent_text}]})
L'outil OCR doit accepter les langues en 1er argument : ocr/ocr2 (voir ocr/ocr2.swift).
"""
import difflib, json, os, re, subprocess, sys, unicodedata
from parse_fr import KEYS, FR  # noqa: E402  (KEYS = clé de dossier → nom du joueur)
import build_players as B

HERE = os.path.dirname(os.path.abspath(__file__))
OCR2 = os.path.join(HERE, "ocr", "ocr2")
WORK = os.environ.get("REOCR_WORK", "/tmp/reocr")
OUT = os.path.join(os.path.dirname(HERE), "extracted", "_reocr", "skills.json")
CROP = "crop=720:540:1420:250,scale=iw*2:ih*2:flags=lanczos,format=gray,eq=contrast=2.2:brightness=-0.25"
H = 1080

def fold(s): return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
def sim(a, b): return difflib.SequenceMatcher(None, fold(a), fold(b)).ratio()

def ocr(langs, files):
    out = {}
    for i in range(0, len(files), 40):
        r = subprocess.run([OCR2, langs, *files[i:i + 40]], capture_output=True, text=True, check=True)
        out.update(json.loads(r.stdout))
    return out

def lines(items, last=False):
    """Lignes entières, de haut en bas (les lignes coupées par le haut ou le bas du cadre sont retirées)."""
    L = [i for i in items if i["h"] >= 30]
    L.sort(key=lambda i: (i["y"], i["x"]))
    rows = []
    for i in L:  # fusionne les morceaux d'une même ligne
        if rows and abs(rows[-1]["y"] - i["y"]) < 25: rows[-1]["text"] += " " + i["text"]
        else: rows.append(dict(i))
    if rows:  # ligne coupée par le haut ou le bas du cadre : nettement moins haute que les autres
        med = sorted(r["h"] for r in rows)[len(rows) // 2]
        # (la dernière capture montre la fin du texte en entier : on n'y retire pas la ligne du bas)
        rows = [r for r in rows if not ((r["y"] < 8 or (r["y"] + r["h"] > H - 8 and not last)) and r["h"] < 0.8 * med)]
    return rows

def with_titles(fr, ja):
    """Reporte les 「titres」 lus en japonais sur la ligne française (lignes appariées par position)."""
    out = []
    for r in fr:
        j = min(ja, key=lambda x: abs(x["y"] - r["y"]), default=None)
        t = r["text"].strip()
        if j and abs(j["y"] - r["y"]) < 30 and "「" in j["text"]:
            m = re.search(r"「([^」]*)」?", j["text"])
            title = m.group(1).strip() if m else ""
            if title:
                # début et longueur du titre dans la ligne française : le passage qui ressemble le plus au titre lu en
                # japonais (le crochet ouvrant est souvent lu « T », « [ », « r », « ' », « • »… : 0 à 3 caractères à sauter)
                ft = fold(title)
                a, n = max(((a, n) for a in range(0, min(4, len(t))) for n in range(1, len(t) - a + 1)),
                           key=lambda an: (difflib.SequenceMatcher(None, fold(t[an[0]:an[0] + an[1]]), ft).ratio(), -an[0], -an[1]))
                if a > 0 and t[a - 1].isupper() and t[a:a + 1].islower(): a -= 1; n += 1  # « [eu » pour « [Jeu »
                head, tail = t[a:a + n].strip(" ]」|•†"), t[a + n:].lstrip(" ]」|")
                head = head[:1].upper() + head[1:]
                t = f"[{head}] {tail}".strip()
        out.append((t, r["y"]))
    return out

def merge(steps):
    """Recolle des captures défilées par la géométrie : le décalage entre deux captures est mesuré sur les lignes
    communes, chaque ligne reçoit une position absolue, et les lectures d'une même position sont regroupées.
    Renvoie une liste de groupes (toutes les lectures d'une même ligne), de haut en bas."""
    groups, off, prev = [], 0, None  # groups : [y_absolu, [lectures]]
    for st in steps:
        if prev is not None:
            ds = [yp - yc for tp, yp in prev for tc, yc in st if len(tp) > 8 and sim(tp, tc) > 0.9 and yp - yc >= 0]
            if ds:
                ds = [round(d / 10) * 10 for d in ds]; off += max(set(ds), key=ds.count)
            else: off += 400  # pas de ligne commune : un pas de défilement (200 px écran, x2)
        for t, y in st:
            g = next((g for g in groups if abs(g[0] - (y + off)) < 28), None)
            if g: g[1].append(t)
            else: groups.append([y + off, [t]])
        prev = st
    groups.sort(key=lambda g: g[0])
    out = []
    for _, g in groups:  # même ligne rangée deux fois (décalage mal mesuré) : fusionner avec une voisine très proche
        hit = next((o for o in out[-3:] if max(sim(a, b) for a in o for b in g) > 0.92), None)
        if hit is not None: hit += g
        else: out.append(list(g))
    return out

SPELL = os.path.join(HERE, "ocr", "spell")
def misspelled(texts):
    """Nombre de mots inconnus du dictionnaire français (correcteur macOS), noms propres du jeu exclus."""
    texts = list(texts)
    r = subprocess.run([SPELL], input="\n".join(t.replace("\n", " ") for t in texts) + "\n", capture_output=True, text=True, check=True)
    known = {w for n in KEYS.values() for w in n.split()}
    out = {}
    for t, l in zip(texts, r.stdout.split("\n")):
        out[t] = sum(1 for w in l.split("\t") if w and w not in known)
    return out

def best(cands, bad):
    """Meilleure lecture d'une ligne : le moins de mots inconnus, puis la plus fréquente, puis la plus longue."""
    return min(cands, key=lambda c: (bad.get(c, 0), -cands.count(c), -len(c)))

def tidy(s):
    s = s.replace("ı", "i")
    s = re.sub(r"\[[TI]i(?=[mn])", "[I", s)                 # « [Timparable », « [Iinstinct » : crochet + I lus « Ti »/« Ii »
    s = re.sub(r"(?<=\])\s+[lIiur1jJ|†•](?=\s)", "", s)   # 」 final lu comme une lettre isolée
    s = re.sub(r"(?<!\S)[|ı†•](?!\S)", "", s)
    s = re.sub(r"(?<=\w)\|(?=\s|$)", "", s)                # « et| »
    s = re.sub(r"(?<!\S)[li](?!\S)", "", s)                 # « l » ou « i » isolés : n'existent pas en français
    return re.sub(r"\s{2,}", " ", s).strip()

def join(ls):
    s = ""
    for l in ls:
        s = s + l if s.endswith("-") and not s.endswith(" -") else (s + " " + l if s else l)
    s = re.sub(r"\s+([»,.])", r"\1", s); s = re.sub(r"«(?=\S)", "« ", s); s = re.sub(r"(?<=\S)»", " »", s)
    return tidy(re.sub(r"\s{2,}", " ", s).strip())

def main():
    only = set(sys.argv[1:])
    os.makedirs(WORK, exist_ok=True)
    jobs = []  # (slug, slot, [images recadrées])
    for key, name in KEYS.items():
        if only and key not in only: continue
        d = f"{FR}/{key}"
        if not os.path.exists(d + "/meta.json"): continue
        for k in range(1, 6):
            imgs = []
            for n in range(0, 8):
                src = f"{d}/skill{k}_{n}.png"
                if not os.path.exists(src): break
                dst = f"{WORK}/{key}_s{k}_{n}.png"
                if not os.path.exists(dst):
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-vf", CROP, dst], check=True)
                imgs.append(dst)
            if imgs: jobs.append((B.slugify(name), k, imgs))
    files = [f for _, _, im in jobs for f in im]
    cache = os.path.join(WORK, "ocr_cache.json")  # la lecture prend plusieurs minutes : gardée entre deux essais
    C = json.load(open(cache)) if os.path.exists(cache) else {}
    if not all(f in C.get("fr", {}) and f in C.get("ja", {}) for f in files):
        C = {"fr": ocr("fr-FR,en-US", files), "ja": ocr("ja-JP,fr-FR", files)}
        json.dump(C, open(cache, "w"))
    FRo, JAo = C["fr"], C["ja"]
    res, merged = {}, []
    for slug, k, imgs in jobs:
        merged.append((slug, k, merge([with_titles(lines(FRo[f], f == imgs[-1]), lines(JAo[f], f == imgs[-1])) for f in imgs])))
    bad = misspelled({c for _, _, G in merged for g in G for c in g})
    for slug, k, G in merged:
        L = [best(g, bad) for g in G]
        if not L: continue
        name, rest = L[0], L[1:]
        t = next((i for i, x in enumerate(rest) if fold(x).strip() == "talent"), None)
        desc, tal = (rest, []) if t is None else (rest[:t], rest[t + 1:])
        e = {"slot": k, "name": name, "description": join(desc)}
        if tal: e["talent_text"] = join(tal)
        res.setdefault(slug, []).append(e)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(res, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"{sum(len(v) for v in res.values())} compétences relues → {OUT}")

if __name__ == "__main__":
    main()
