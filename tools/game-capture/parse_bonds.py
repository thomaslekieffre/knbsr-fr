#!/usr/bin/env python3
import json, os, re, glob, sys
sys.path.insert(0, os.path.dirname(__file__))
import build_players as B
BD = f"{B.ROOT}/captures/bonds"
DIRMAP = {k:v for k,v in B.NAMES.items()}; DIRMAP["ALL_4"] = DIRMAP.pop("ALL4_4")
def header(items):
    L=[i for i in items if i["y"]<190 and 480<i["x"]<1300 and "Bond Group" not in i["text"]]
    L=sorted(L,key=lambda i:i["x"])
    name=L[0]["text"].strip() if L else None
    g=[i["text"] for i in items if "Bond Group" in i["text"]]
    m=re.search(r"(\d)\s*Player",g[0]) if g else None; size=int(m.group(1)) if m else None
    return name,size
def members(items):
    return [i["text"].strip() for i in sorted(items,key=lambda i:i["x"]) if 440<i["y"]<500 and 700<i["x"]+0<1750 and not i["text"].strip() in B.POS and len(i["text"])>3 and "Progress" not in i["text"] and "Level" not in i["text"]]
def parse_pop(tal, awk):
    name,size=header(tal)
    ms=members(tal)
    tl=[]
    for i in sorted(tal,key=lambda i:i["y"]):
        m=re.search(r"reach\s+(\d+)\s*%\s*Talent:?\s*(.+)$",i["text"])
        if m and 540<i["y"]<990: tl.append({"at":int(m.group(1)),"effect":m.group(2).strip().rstrip("|").strip()})
    al=[]
    for i in sorted(awk,key=lambda i:i["y"]):
        m=re.search(r"Awakening Level\s*(\d+):?\s*(.+)$",i["text"])
        if m and 540<i["y"]<990 and "Unlocking" in i["text"]: al.append({"level":int(m.group(1)),"effect":m.group(2).strip().rstrip("|").strip()})
    return {"name":name,"group_size":size,"members":ms,"talent_unlocks":tl,"awakening_unlocks":al}
def main():
    allb={}
    per={}
    for d in sorted(glob.glob(f"{BD}/*_*/")):
        key=os.path.basename(d.rstrip("/"))
        if key not in DIRMAP: continue
        files=[f"{d}c{k}_{t}.png" for k in (0,1) for t in ("talent","awak") if os.path.exists(f"{d}c{k}_{t}.png")]
        O=B.ocr(files+[f"{d}bond.png"])
        lst=[]
        for k in (0,1):
            a,b=O.get(f"{d}c{k}_talent.png"),O.get(f"{d}c{k}_awak.png")
            if not a or not b: continue
            p=parse_pop(a,b)
            if p["name"]: lst.append(p); allb.setdefault(p["name"],p)
        per[key]=lst
        print(key,[ (p["name"],p["group_size"],len(p["talent_unlocks"]),len(p["awakening_unlocks"]),p["members"]) for p in lst],flush=True)
    json.dump({"bonds":allb,"per":per},open(f"{BD}/parsed.json","w"),ensure_ascii=False,indent=1)
main()
