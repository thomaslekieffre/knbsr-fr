#!/usr/bin/env python3
"""Convertit captures/all_players/* (OCR Vision local) en extracted/players/<slug>.json."""
import json, os, re, subprocess, sys
ROOT = os.path.expanduser("~/Desktop/kuroko-game-captures")
CAP = f"{ROOT}/captures/all_players"
OUTD = f"{ROOT}/extracted/players"
OCR = f"{ROOT}/tools/ocr/ocr"
NAMES = {
 "PF_0":"Mitsuhiro Hayakawa","PF_1":"Taiga Kagami","PF_2":"Daiki Aomine","PF_3":"Satoshi Tsuchida","PF_4":"ZONE Taiga Kagami","PF_5":"ZONE Daiki Aomine",
 "PG_0":"Yukio Kasamatsu","PG_1":"Koki Furihata","PG_2":"Shun Izuki","PG_3":"Kazunari Takao","PG_4":"Shoichi Imayoshi","PG_5":"Seijuro Akashi",
 "SF_0":"Liu Wei","SF_1":"Shinji Koganei","SF_2":"Ryota Kise","SG_0":"Tatsuya Himuro","SG_1":"Shintaro Midorima","SG_2":"Junpei Hyuga","SG_3":"Yoshitaka Moriyama","SG_4":"Ryo Sakurai",
 "C_0":"Rinnosuke Mitobe","C_1":"Koji Kobori","C_2":"Taisuke Otsubo","C_3":"Kosuke Wakamatsu","C_4":"Atsushi Murasakibara","ALL4_4":"Tetsuya Kuroko","MIRACLE_0":"Miracle Tetsuya Kuroko"}
POS = {"PF","SF","SG","PG","C"}
TAGS = ["Offense","Block","Steal","Pass","Rebound","Vertical","Pickup","3-Pointer","Guarding","Screen","Box-Out"]
STATS = ["Physical Ability","Special Ability","Spirit","Stamina","Technique"]
STAT_KEYS = ["physical_ability","special_ability","spirit","stamina","technique"]

def slugify(n): return re.sub(r"[^a-z0-9]+","-",n.lower()).strip("-")

def ocr(files):
    r = subprocess.run([OCR,*files],capture_output=True,text=True,check=True)
    return json.loads(r.stdout)

_bmp = {}
def pix(path, pts):
    bmp="/tmp/_b.bmp"; subprocess.run(["sips","-s","format","bmp",path,"--out",bmp],capture_output=True)
    import struct
    d=open(bmp,"rb").read(); off=struct.unpack("<I",d[10:14])[0]; w,h=struct.unpack("<ii",d[18:26]); bpp=struct.unpack("<H",d[28:30])[0]
    row=((w*bpp+31)//32)*4; out=[]
    for x,y in pts:
        yy=(h-1-y) if h>0 else y; i=off+yy*row+x*(bpp//8); out.append((d[i+2],d[i+1],d[i]))
    return out

def count_bar(path, y):
    xs = list(range(2100, 2350, 2))
    cols = pix(path, [(x,y) for x in xs])
    blue = [(c[2]>200 and c[0]<110 and c[1]>140) for c in cols]
    runs=0; n=0
    for b in blue:
        if b: n+=1
        else:
            if n>=8: runs+=1
            n=0
    if n>=8: runs+=1
    return runs

def lines_in(items, x0,x1,y0,y1):
    L=[i for i in items if x0<=i["x"]<=x1 and y0<=i["y"]<=y1]
    return sorted(L,key=lambda i:(i["y"],i["x"]))

def parse_details(path, items):
    p={}
    left=[i for i in items if i["x"]<1000 and 150<i["y"]<700]
    txt=lambda i:i["text"].strip()
    for i in left:
        t=txt(i)
        if re.search(r"(School|Academy|University|Gakuen)\b",t) and "school" not in p and i["x"]<600 and not t.startswith("CV"): p["school"]=re.sub(r"^\W+","",t)
    cv=[i for i in left if txt(i).startswith("CV ")]
    if cv:
        p["cv"]=txt(cv[0])[3:].strip()
        cy=cv[0]["y"]
        tl=[txt(i) for i in left if cy+25<i["y"]<cy+120 and i["x"]<1000 and not re.search(r"^(SEIRI|KAIJ|SHUT|YOSE|RAKU|TEIKO|GAKU|To-o)",txt(i),re.I)]
        tl=[t for t in tl if len(t)>3][:2]
        if tl: p["title"]=" ".join(tl)
        tagline=" ".join(txt(i) for i in left if cy-70<i["y"]<cy-20)
        p["tags"]=[t for t in TAGS if t.lower() in tagline.lower()]
    pos=[txt(i) for i in items if i["x"]>2150 and 290<i["y"]<380 and txt(i) in POS]
    if pos: p["position"]=pos[0]
    for i in items:
        m=re.match(r"Lv\.?\s*(\d+)",txt(i))
        if m and i["x"]>1800: p["level"]=int(m.group(1))
        m=re.match(r"Score\s*(\d+)",txt(i))
        if m: p["score"]=int(m.group(1))
        m=re.search(r"Talent Progress:?\s*(\d+)%",txt(i))
        if m: p["talent_progress_pct"]=int(m.group(1))
        if "Max level" in txt(i): p["level_max"]=True
    rk=[txt(i) for i in items if 1700<i["x"]<1800 and 180<i["y"]<260 and txt(i) in {"S","A","B","C","D"}]
    if rk: p["rank"]=rk[0]
    bars={}
    for lab,key in zip(STATS,STAT_KEYS):
        it=[i for i in items if i["x"]>1850 and txt(i).lower().startswith(lab.lower()[:6])]
        if it: bars[key]=count_bar(path, it[0]["y"]+it[0]["h"]//2)
    if bars: p["stats_bars"]=bars; p["stats_bars_max"]=5
    return p

def popup_lines(items):
    L=lines_in(items,1430,2130,250,830)
    return [i["text"].strip() for i in L]

def parse_skill(a_items, b_items):
    la=popup_lines(a_items); lb=popup_lines(b_items) if b_items is not None else []
    seen=set(la); lines=list(la)
    for t in lb:
        if t not in seen: lines.append(t); seen.add(t)
    if not lines: return None
    name=lines[0]; rest=lines[1:]
    if "Talent" in rest:
        k=rest.index("Talent"); desc=rest[:k]; tal=rest[k+1:]
    else: desc=rest; tal=[]
    return name," ".join(desc)," ".join(tal)

def parse_bond(items):
    L=lines_in(items,1650,2400,240,360)
    bonds=[]; prog=[i for i in L if re.search(r"\d+\s*/\s*\d+",i["text"])]
    names=[i for i in L if i["y"]>300 and not re.search(r"\d+\s*/\s*\d+",i["text"]) and "Activated" not in i["text"]]
    for n in sorted(names,key=lambda i:i["x"]):
        b={"name":n["text"].strip(),"members":[]}
        for q in prog:
            if abs(q["x"]-n["x"])<400 and (q["x"]<2020)==(n["x"]<2020): b["progress"]=re.search(r"\d+\s*/\s*\d+",q["text"]).group(0).replace(" ","")
        bonds.append(b)
    nact=[i for i in L if "Activated" in i["text"]]
    for b,n in zip(sorted(bonds,key=lambda b:0),[]): pass
    return bonds

def parse_node(items):
    L=lines_in(items,1600,2400,585,850)
    L=[i for i in L if "Video" not in i["text"] and "Awaken" not in i["text"]]
    if not L: return None
    name=L[0]["text"].strip(); body=" ".join(i["text"].strip() for i in L[1:])
    eff=re.search(r"Attributes? Up[】\]]\s*(.*?)\s*[【\[]\s*Explanation",body)
    exp=re.search(r"Explanation[】\]]\s*(.*)$",body)
    return {"name":name,"effect":eff.group(1).strip() if eff else None,"description":exp.group(1).strip() if exp else body}

def main():
    only=set(sys.argv[1:])
    os.makedirs(OUTD,exist_ok=True)
    for key,name in NAMES.items():
        if only and key not in only: continue
        slug=slugify(name)
        d=f"{CAP}/{key}"
        if not os.path.isdir(d): print("absent",key); continue
        files=sorted(f for f in os.listdir(d) if f.endswith(".png"))
        O=ocr([f"{d}/{f}" for f in files]); G=lambda f:O.get(f"{d}/{f}")
        p={"_source":"captures ecran emulateur (OCR local), version EU 101.109.21, compte test, 2026-11-25","slug":slug,"name":name}
        det=parse_details(f"{d}/01_details.png",G("01_details.png")); p.update(det)
        if "ZONE" in name or name.startswith("Miracle"): p["special"]=True
        p["owned"]="level" in det
        skills=[]
        for i in range(1,6):
            a=G(f"skill{i}_a.png")
            if a is None: continue
            s=parse_skill(a,G(f"skill{i}_b.png"))
            if not s: continue
            sk={"slot":i,"name":s[0],"description":s[1],"is_ultimate":i==5}
            skills.append(sk)
        p["skills"]=skills
        if G("bond.png"): p["bonds"]=parse_bond(G("bond.png"))
        nodes=[]
        for i in range(1,7):
            it=G(f"awaken_{i}.png")
            if it:
                n=parse_node(it)
                if n: n["index"]=["I","II","III","IV","V","VI"][i-1]; nodes.append(n)
        if nodes: p["awakening"]={"nodes":nodes}
        fp=f"{OUTD}/{slug}.json"
        json.dump(p,open(fp+".new","w"),ensure_ascii=False,indent=1)
        print("ok",key,slug,len(skills),"skills",len(nodes),"nodes",det.get("stats_bars"))
if __name__=="__main__": main()
