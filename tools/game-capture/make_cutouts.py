#!/usr/bin/env python3
"""Détourage local (Vision) des 27 joueurs depuis les fiches FR -> /tmp/cut/<slug>_{hero,portrait}.png"""
import json, os, subprocess, sys, re
import paths as P
sys.argv = [sys.argv[0]]
import build_players as B
KEYS = {"PF_0":"Mitsuhiro Hayakawa","PF_1":"Taiga Kagami","PF_2":"Daiki Aomine","PF_3":"Satoshi Tsuchida","PF_4":"ZONE Taiga Kagami","PF_5":"ZONE Daiki Aomine",
 "PG_0":"Yukio Kasamatsu","PG_1":"Kazunari Takao","PG_2":"Koki Furihata","PG_3":"Shun Izuki","PG_4":"Shoichi Imayoshi","PG_5":"Seijuro Akashi",
 "SF_0":"Ryota Kise","SF_1":"Liu Wei","SF_2":"Shinji Koganei","SG_0":"Tatsuya Himuro","SG_1":"Shintaro Midorima","SG_2":"Junpei Hyuga","SG_3":"Yoshitaka Moriyama","SG_4":"Ryo Sakurai",
 "C_0":"Rinnosuke Mitobe","C_1":"Koji Kobori","C_2":"Teppei Kiyoshi","C_3":"Taisuke Otsubo","C_4":"Kosuke Wakamatsu","C_5":"Atsushi Murasakibara","C_6":"ZONE Atsushi Murasakibara","ALL_6":"Tetsuya Kuroko","ALL_11":"Miracle Tetsuya Kuroko"}
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = "/tmp/cut"; os.makedirs(OUT, exist_ok=True)
only = set(os.environ.get("ONLY", "").split(",")) - {""}
SCHOOL = re.compile(r"^(Lycée|Collège|Académie|Université|Tôô|Seirin|Kaijô)", re.I)
for key, name in KEYS.items():
    if only and key not in only: continue
    slug = B.slugify(name)
    f = os.path.join(P.DATAMINE, f"captures/fr/{key}/01_details.png")
    base = os.path.join(P.DATAMINE, f"captures/fr/{key}")
    cands = [f"{base}/skin_{n}.png" for n in range(3) if os.path.exists(f"{base}/skin_{n}.png")]
    O = json.loads(subprocess.run([f"{HERE}/ocr/ocr", *cands], capture_output=True, text=True).stdout)
    def banner(f): return any(110 < i["y"] < 175 and i["x"] > 650 and len(i["text"].strip()) > 5 for i in O.get(f, []))
    clean = [f for f in cands if not banner(f)]
    f = clean[0] if clean else cands[0]
    hard = "1440,600,500,200;1530,0,500,715" + ("" if clean else ";700,105,1000,75")   # bandeau de skins, aperçu vidéo, (bandeau d'annonce si inévitable)
    post = {"taisuke-otsubo": "560,130,330,135;625,262,260,75;530,165,32,100;690,415,170,50;120,540,85,175"}.get(slug, "")   # éclaboussure orange du décor accrochée à la main (repère de l'image rognée)
    r = subprocess.run([f"{HERE}/cutout/cutout2", f, f"{OUT}/{slug}_hero.png", f"{OUT}/{slug}_portrait.png", "100", "0", "1430", "715", "", hard, post], capture_output=True, text=True)
    print(slug, (r.stdout or r.stderr).strip(), flush=True)
