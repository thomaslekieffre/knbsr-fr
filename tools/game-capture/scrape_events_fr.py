#!/usr/bin/env python3
"""Hall des événements (FR) : lecture seule. Ne touche que les onglets de gauche, la liste centrale et fait défiler les pages.
JAMAIS : Aller / Go, Accepter, Réclamer, Obtenir, achats."""
import json, os, re, subprocess, sys, time
import scrape_all as s
OUT = os.path.expanduser("~/Desktop/kuroko-game-captures/captures/events_fr")
TABS = {"limite": (215, 215), "bonus": (217, 370), "actualites": (214, 524)}
def ocr(files):
    r = subprocess.run([os.path.expanduser("~/Desktop/kuroko-game-captures/tools/ocr/ocr"), *files], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)
def entries(path):
    it = ocr([path])[path]
    col = sorted([i for i in it if 325 < i["x"] < 640 and 150 < i["y"] < 1040], key=lambda i: i["y"])
    groups = []
    for i in col:
        if groups and i["y"] - groups[-1][-1]["y"] < 48: groups[-1].append(i)
        else: groups.append([i])
    out = []
    for g in groups:
        out.append({"name": " ".join(x["text"].strip() for x in g), "y": int(sum(x["y"] + x["h"] // 2 for x in g) / len(g))})
    return out
def norm(n): return re.sub(r"\W+", "", n.lower())[:24]
SIGPTS = [(x, y) for x in range(850, 2100, 120) for y in range(300, 1000, 70)]
def main():
    os.makedirs(OUT, exist_ok=True)
    index = {}
    for tab, pos in TABS.items():
        s.tap(pos, 3.0)
        d = f"{OUT}/{tab}"; os.makedirs(d, exist_ok=True)
        seen = {}; n = 0
        for scroll in range(0, 6):
            lp = f"{d}/list_{scroll}.png"; s.shot(lp)
            for e in entries(lp):
                k = norm(e["name"])
                if not k or k in seen: continue
                s.tap((470, e["y"]), 2.6)
                n += 1; base = f"{d}/{n:02d}"
                s.shot(base + "_0.png")
                prev = s.pixels(base + "_0.png", SIGPTS)
                for j in range(1, 7):
                    s.swipe(1400, 900, 1400, 450, 800, 1.1); s.shot(f"{base}_{j}.png")
                    cur = s.pixels(f"{base}_{j}.png", SIGPTS)
                    if cur == prev: break
                    prev = cur
                seen[k] = {"n": n, "name": e["name"]}
                print("OK", tab, n, e["name"], flush=True)
            # défilement de la liste centrale
            before = s.pixels(lp, [(470, y) for y in range(200, 1000, 50)])
            s.swipe(470, 900, 470, 300, 1200, 2.0)
            s.shot(f"{d}/list_probe.png")
            after = s.pixels(f"{d}/list_probe.png", [(470, y) for y in range(200, 1000, 50)])
            if before == after: break
        index[tab] = seen
    json.dump(index, open(f"{OUT}/index.json", "w"), ensure_ascii=False, indent=1)
main()
