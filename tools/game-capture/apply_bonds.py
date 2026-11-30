#!/usr/bin/env python3
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import build_players as B
FIX={"Triple D-2Aupgrade":"Triple Defense","Don't M":"Don't Mind, Rookie","Rebouna":"Rebound Instinct","Tall and Stuorades zayer Bond Groumilto":"Tall and Strong","Brotherh":"Brotherhood","Zodiac A":"Zodiac Advantage","Perfect":"Perfect Bond"}
NFIX={"Seljuro Akashi":"Seijuro Akashi"}
P=json.load(open(f"{B.ROOT}/captures/bonds/parsed.json"))["per"]
DIRMAP={k:v for k,v in B.NAMES.items()}; DIRMAP["ALL_4"]=DIRMAP.pop("ALL4_4")
def desc(b):
    t=" · ".join(f"{u['at']} % : {u['effect']}" for u in b["talent_unlocks"])
    a=" · ".join(f"niv. {u['level']} : {u['effect']}" for u in b["awakening_unlocks"])
    return f"Lien à {b['group_size']} joueurs ({', '.join(b['members'])}). Talent — {t}. Éveil — {a}."
for key,lst in P.items():
    name=DIRMAP[key]; slug=B.slugify(name); fp=f"{B.OUTD}/{slug}.json"
    if not os.path.exists(fp): continue
    p=json.load(open(fp)); old={x["name"]:x for x in p.get("bonds",[])}
    new=[]
    for b in lst:
        b["name"]=FIX.get(b["name"],b["name"]); b["members"]=[NFIX.get(m,m) for m in b["members"]]
        o=old.pop(b["name"],{})
        e={"name":b["name"],"members":b["members"],"description":desc(b)}
        if o.get("progress"): e["progress"]=o["progress"]
        e["talent_unlocks"]=b["talent_unlocks"]; e["awakening_unlocks"]=b["awakening_unlocks"]
        new.append(e)
    new+=list(old.values())
    p["bonds"]=new
    json.dump(p,open(fp,"w"),ensure_ascii=False,indent=1)
    print(slug,[x["name"] for x in new])
