#!/usr/bin/env python3
"""Enregistre la démonstration vidéo de chaque compétence (fenêtre d'info) : screenrecord + recadrage ffmpeg. Lecture seule."""
import os, subprocess, sys, time
import paths as P
import scrape_all as s
import scrape_fr as F
PUB = os.path.join(P.PUBLIC, "videos")
RAW = os.path.join(P.DATAMINE, "captures/videos_raw")
KEYS = {"PF_0":"mitsuhiro-hayakawa","PF_1":"taiga-kagami","PF_2":"daiki-aomine","PF_3":"satoshi-tsuchida","PF_4":"zone-taiga-kagami","PF_5":"zone-daiki-aomine",
 "PG_0":"yukio-kasamatsu","PG_1":"kazunari-takao","PG_2":"koki-furihata","PG_3":"shun-izuki","PG_4":"shoichi-imayoshi","PG_5":"seijuro-akashi",
 "SF_0":"ryota-kise","SF_1":"liu-wei","SF_2":"shinji-koganei","SG_0":"tatsuya-himuro","SG_1":"shintaro-midorima","SG_2":"junpei-hyuga","SG_3":"yoshitaka-moriyama","SG_4":"ryo-sakurai",
 "C_0":"rinnosuke-mitobe","C_1":"koji-kobori","C_2":"teppei-kiyoshi","C_3":"taisuke-otsubo","C_4":"kosuke-wakamatsu","C_5":"atsushi-murasakibara","C_6":"zone-atsushi-murasakibara","ALL_6":"tetsuya-kuroko","ALL_11":"miracle-tetsuya-kuroko"}
def record(slug, k):
    out = f"{PUB}/{slug}/{k}.mp4"
    if os.path.exists(out): return True
    os.makedirs(os.path.dirname(out), exist_ok=True); os.makedirs(RAW, exist_ok=True)
    s.guard()
    p = subprocess.Popen([s.ADB, "-s", "emulator-5554", "shell", "screenrecord", "--time-limit", "6", "--bit-rate", "6000000", "/sdcard/sk.mp4"])
    time.sleep(7.6); p.wait(timeout=10)
    raw = f"{RAW}/{slug}_{k}.mp4"
    subprocess.run([s.ADB, "-s", "emulator-5554", "pull", "/sdcard/sk.mp4", raw], capture_output=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-vf", "crop=1118:642:262:237,scale=640:-2,fps=24", "-an", "-c:v", "libx264", "-crf", "32", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], check=True)
    os.remove(raw)
    return True
def main():
    only = set(sys.argv[1:])
    for key, slug in KEYS.items():
        if only and key not in only: continue
        f, i = key.split("_"); i = int(i)
        if all(os.path.exists(f"{PUB}/{slug}/{k}.mp4") for k in range(1, 6)): continue
        F.open_card(f, i)
        if s.state() != "sheet": print("pas de fiche", key, flush=True); continue
        s.tap(s.TAB_DETAILS, 2.0)
        for k, pt in enumerate(s.SKILLS, 1):
            if os.path.exists(f"{PUB}/{slug}/{k}.mp4"): continue
            s.tap(pt, 2.4)
            st = s.state()
            if st != "popup": time.sleep(1.5); st = s.state()
            if st != "popup": print("  ! pas de fenêtre", key, k, flush=True); continue
            record(slug, k)
            s.key_back(1.6)
            if s.state() != "sheet": s.to_list(); print("sorti de la fiche", key, flush=True); break
        print("OK", key, slug, flush=True)
    s.to_list()
main()
