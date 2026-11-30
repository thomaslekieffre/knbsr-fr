#!/usr/bin/env python3
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import build_players as B
done=0
for key,name in B.NAMES.items():
    slug=B.slugify(name); fp=f"{B.OUTD}/{slug}.json"
    if slug in ("mitsuhiro-hayakawa","taiga-kagami","zone-daiki-aomine") or not os.path.exists(fp): continue
    d=f"{B.CAP}/{key}"
    files=[f"{d}/skill{i}_{x}.png" for i in range(1,6) for x in "ab" if os.path.exists(f"{d}/skill{i}_{x}.png")]
    O=B.ocr(files)
    p=json.load(open(fp))
    for sk in p["skills"]:
        a=O.get(f"{d}/skill{sk['slot']}_a.png"); b=O.get(f"{d}/skill{sk['slot']}_b.png")
        if not a or not b: continue
        LA=B.lines_in(a,1430,2130,250,830); LB=B.lines_in(b,1430,2130,250,830)
        ta=[i["text"].strip() for i in LA]; tb=[i["text"].strip() for i in LB]
        A=ta[ta.index("Talent")+1:] if "Talent" in ta else []
        desc_set=set(ta[:ta.index("Talent")] if "Talent" in ta else ta)
        Bl=tb[tb.index("Talent")+1:] if "Talent" in tb else [t for t in tb if t not in desc_set]
        # fusion : recouvrement entre la fin de A et le début de Bl
        import difflib
        best=0
        for n in range(min(len(A),len(Bl)),0,-1):
            if all(difflib.SequenceMatcher(None,A[-n+i],Bl[i]).ratio()>0.75 for i in range(n)): best=n; break
        tl=A+Bl[best:]
        if tl:
            sk["talent_text"]=" ".join(tl)
            last=LB[-1]
            if last["y"]>735 and not tl[-1].endswith((".", "!", "。")): sk["talent_text_partial"]=True
            else: sk.pop("talent_text_partial",None)
    json.dump(p,open(fp,"w"),ensure_ascii=False,indent=1); done+=1
print("ok",done)
