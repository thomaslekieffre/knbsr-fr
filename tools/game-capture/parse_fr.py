#!/usr/bin/env python3
"""captures/fr/* (OCR Vision local, FR) -> extracted/players/<slug>.json (en français)."""
import difflib, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import build_players as B
FR = f"{B.ROOT}/captures/fr"
KEYS = {"PF_0":"Mitsuhiro Hayakawa","PF_1":"Taiga Kagami","PF_2":"Daiki Aomine","PF_3":"Satoshi Tsuchida","PF_4":"ZONE Taiga Kagami","PF_5":"ZONE Daiki Aomine",
 "PG_0":"Yukio Kasamatsu","PG_1":"Kazunari Takao","PG_2":"Koki Furihata","PG_3":"Shun Izuki","PG_4":"Shoichi Imayoshi","PG_5":"Seijuro Akashi",
 "SF_0":"Ryota Kise","SF_1":"Liu Wei","SF_2":"Shinji Koganei","SG_0":"Tatsuya Himuro","SG_1":"Shintaro Midorima","SG_2":"Junpei Hyuga","SG_3":"Yoshitaka Moriyama","SG_4":"Ryo Sakurai",
 "C_0":"Rinnosuke Mitobe","C_1":"Koji Kobori","C_2":"Teppei Kiyoshi","C_3":"Taisuke Otsubo","C_4":"Kosuke Wakamatsu","C_5":"Atsushi Murasakibara","C_6":"ZONE Atsushi Murasakibara","ALL_6":"Tetsuya Kuroko","ALL_11":"Miracle Tetsuya Kuroko"}
STATS = [("Capacité physique","physical_ability"),("Capacité spéciale","special_ability"),("Force mentale","spirit"),("Énergie","stamina"),("Technique","technique")]
SCHOOL = re.compile(r"^(Lycée|Collège|Académie|Université|Institut|École|Ecole)\b", re.I)
NUM = {"deux":2,"trois":3,"quatre":4,"cinq":5,"six":6}
T = lambda i: i["text"].strip()
def sim(a,b): return difflib.SequenceMatcher(None,a,b).ratio()

def parse_details(path, items):
    p={}
    left=[i for i in items if i["x"]<1000 and 190<i["y"]<700]
    sch=[i for i in left if SCHOOL.match(T(i))] or [i for i in left if 205<i["y"]<240 and 280<i["x"]<330 and len(T(i))>4]
    if sch: p["school"]=re.sub(r"^(Lycée)-","Lycée ",T(sch[0]))
    cv=[i for i in left if T(i).startswith("CV ")]
    namec=[i for i in left if 240<i["y"]<340 and not T(i).startswith("CV") and not SCHOOL.match(T(i)) and i["w"]>150]
    if namec: p["name_fr"]=T(max(namec,key=lambda i:i["w"]))
    if cv:
        c=cv[0]; p["cv"]=T(c)[3:].strip()
        line=" ".join(T(i) for i in sorted(left,key=lambda i:i["x"]) if c["y"]-70<i["y"]<c["y"]-25 and i["x"]<900)
        tags=re.findall(r"Vol de passe|Interception|Attaque|Contre|Passe|Rebond|Détente|Ramassage|3 points|Marquage|Écran|Box-Out|Défense|Tir",line)
        if tags: p["tags"]=tags
        else: p["tags_raw"]=line
        tl=[T(i) for i in sorted(left,key=lambda i:i["y"]) if c["y"]+25<i["y"]<c["y"]+110 and i["x"]<700 and not T(i).isupper() and len(T(i))>3]
        if tl: p["title"]=" ".join(tl[:2])
    pos=[T(i) for i in items if i["x"]>2150 and 290<i["y"]<380 and T(i) in B.POS]
    if pos: p["position"]=pos[0]
    for i in items:
        m=re.match(r"(?:Lv|Niv)\.?\s*(\d+)",T(i))
        if m and i["x"]>1800: p["level"]=int(m.group(1))
        m=re.match(r"Note\s*(\d+)",T(i))
        if m: p["score"]=int(m.group(1))
        m=re.search(r"Progression des talents\s*:?\s*(\d+)\s*%",T(i))
        if m: p["talent_progress_pct"]=int(m.group(1))
        if "Niveau maximum" in T(i): p["level_max"]=True
    rk=[T(i) for i in items if 1700<i["x"]<1800 and 180<i["y"]<260 and T(i) in {"S","A","B","C","D"}]
    if rk: p["rank"]=rk[0]
    bars={}
    for lab,key in STATS:
        it=[i for i in items if i["x"]>1850 and T(i).lower().startswith(lab.lower()[:8])]
        if it: bars[key]=B.count_bar(path,it[0]["y"]+it[0]["h"]//2)
    if bars: p["stats_bars"]=bars; p["stats_bars_max"]=5
    return p

def popup_lines(items): return [(T(i),i["y"]) for i in B.lines_in(items,1430,2130,262,778)]
def merge_steps(steps):
    L=[]   # [(texte, y)] ; un doublon (similaire) remplace l'ancien s'il est plus proche du centre de la fenêtre
    for st in steps:
        for t,y in st:
            hit=next((k for k,(u,_) in enumerate(L) if sim(u,t)>0.82),None)
            if hit is None: L.append((t,y))
            elif abs(y-520)<abs(L[hit][1]-520): L[hit]=(t,y)
    return [t for t,_ in L]
def parse_skill(steps):
    if not steps or not steps[0]: return None
    name=steps[0][0][0]
    rest=merge_steps([st for st in ([steps[0][1:]]+list(steps[1:]))])
    k=next((i for i,t in enumerate(rest) if sim(t,"Talent")>0.9 and len(t)<9),None)
    desc=rest if k is None else rest[:k]; tal=[] if k is None else rest[k+1:]
    return name," ".join(desc)," ".join(tal)

BONUS=["Détente +3","Rebond +3","Contre +3","Interception +3","Contrôle du ballon +3","Tir à 3 pts +3","Tir à mi-distance +3","Lay-up +3","Dunk +3","Passe +3","Aucun attribut"]
def fix_bonus(t):
    m=difflib.get_close_matches(t.strip("-•· "),BONUS,n=1,cutoff=0.5)
    return m[0] if m else t
def parse_skins(O,d):
    cards={}
    for f in ("skin_0.png","skin_1.png","skin_2.png"):
        it=O.get(f"{d}/{f}")
        if not it: continue
        anchors=[i for i in it if 825<i["y"]<860 and i["x"]>1380 and re.search(r"\+\d|attribut",T(i))]
        for a in anchors:
            cx=a["x"]+a["w"]//2
            near=lambda y0,y1,tol=150:[i for i in it if y0<i["y"]<y1 and abs(i["x"]+i["w"]//2-cx)<tol]
            nm=" ".join(T(i) for i in sorted(near(860,935),key=lambda i:(i["y"]//25,i["x"])) if not re.search(r"Équip|Changer|Skin|Lien|Éveil|Détails",T(i)))
            if not nm: continue
            e={"name":nm,"bonus":fix_bonus(T(a))}
            r=[T(i).strip("®©-.• ") for i in near(755,815) if re.match(r"^(Epique|Épique|Rare|Légendaire|Commun|Spécial|Premium|Mythique)",T(i),re.I)]
            if r: e["rarity"]=r[0].replace("Epique","Épique")
            st=[T(i) for i in near(605,655) if T(i) in ("Équipé","NEW","Déjà","possédé","Verrouillé")]
            if st: e["status"]=" ".join(x for x in st if x!="NEW") or "NEW"
            cards[nm]=e
    clean={}
    for n,e in cards.items():
        n2=re.sub(r"(\s+[A-Z]{3,})+$","",n).strip()
        e["name"]=n2
        if len(n2)<4: continue
        clean[n2]=e
    names=list(clean); out=[]
    for n in names:
        if any(m!=n and (m.startswith(n) or (n[0].islower() and m.endswith(n))) for m in names): continue   # nom coupé par le bord de l'écran
        out.append(clean[n])
    return out

def num(w): return NUM.get(w.lower())
import unicodedata
def fold(x): return re.sub(r"[^a-z ]","",unicodedata.normalize("NFD",x).encode("ascii","ignore").decode().lower())
KNOWN=list(KEYS.values())
NO_AWAKEN={"PF_4","PF_5","ALL_11"}   # ZONE Taiga Kagami, ZONE Daiki Aomine, Miracle Tetsuya Kuroko
def canon(n):
    f=fold(n); best=max(KNOWN,key=lambda k:sim(fold(k),f))
    return best if sim(fold(best),f)>0.72 else n
def parse_bond_pop(tal,awk):
    h=sorted([i for i in tal if i["y"]<190 and 480<i["x"]<1400 and "Lien" not in T(i)[:20]],key=lambda i:i["x"])
    name=T(h[0]) if h else None
    sz=None
    for i in tal:
        m=re.search(r"(\w+?)\s*joueurs?\s+en\s+Lie",T(i),re.I)
        if m: sz=num(m.group(1))
    cand=[i for i in sorted(tal,key=lambda i:(i["y"],i["x"])) if 440<i["y"]<500 and 450<i["x"]<1950 and len(T(i))>3]
    cols=[]   # nom écrit sur deux lignes (« Zone Atsushi » / « Murasakibara ») : recoller les morceaux empilés
    for i in cand:
        c=next((c for c in cols if abs(c[0]["x"]-i["x"])<60 and 0<i["y"]-c[-1]["y"]<40),None)
        if c: c.append(i)
        else: cols.append([i])
    mem=[canon(" ".join(T(i) for i in c)) for c in sorted(cols,key=lambda c:c[0]["x"])]
    act=not any("non act" in T(i).lower() for i in tal if i["x"]<1990)
    def th(items):
        r=[]
        for i in sorted(items,key=lambda i:i["y"]):
            if 540<i["y"]<990:
                m=re.search(r"(?:atteignent|sont à)\s*(\d+)\s*%?\s*:\s*(.+)$",T(i))
                if m: r.append((int(m.group(1)),m.group(2).strip().rstrip("|").strip()))
        return r
    return {"name":name,"group_size":sz,"members":mem,"talent":th(tal),"awakening":th(awk),"activated":act}
def bond_desc(b):
    t=" · ".join(f"{a} % : {e}" for a,e in b["talent"]); a=" · ".join(f"niv. {n} : {e}" for n,e in b["awakening"])
    s=f"Lien à {b['group_size']} joueurs ({', '.join(b['members'])})." if b["group_size"] else f"Joueurs : {', '.join(b['members'])}."
    return f"{s} Talent — {t}. Éveil — {a}."

def node_body(items, last):
    """Lignes du texte défilant d'un nœud (sous le titre fixe) ; les lignes coupées par un bord du cadre sont ignorées."""
    L=sorted((i for i in B.lines_in(items,1530,2400,643,850) if not T(i).startswith(("Débloquez",))),key=lambda i:(i["y"],i["x"]))
    rows=[]
    for i in L:
        if rows and abs(rows[-1]["y"]-i["y"])<18: rows[-1]["text"]+=" "+T(i)
        else: rows.append(dict(i))
    if rows:
        med=sorted(r["h"] for r in rows)[len(rows)//2]
        rows=[r for r in rows if not ((r["y"]<655 or (r["y"]+r["h"]>835 and not last)) and r["h"]<0.85*med)]
    return [(T(r),r["y"]) for r in rows]
def stitch(steps):
    """Recolle des captures défilées : décalage mesuré sur les lignes communes, une ligne par position."""
    out,off,prev=[],0,None
    for st in steps:
        if prev is not None:
            ds=[round((yp-yc)/6)*6 for tp,yp in prev for tc,yc in st if len(tp)>8 and sim(tp,tc)>0.9 and yp-yc>=0]
            off+=max(set(ds),key=ds.count) if ds else 160
        for t,y in st:
            hit=next((o for o in out if abs(o[0]-(y+off))<16),None)
            if hit is None: out.append([y+off,t,y])
            elif abs(y-740)<abs(hit[2]-740): hit[1],hit[2]=t,y   # lecture la plus loin des bords
        prev=st
    return [t for _,t,_ in sorted(out)]
def parse_node(steps):
    """steps : OCR de awaken_<n>.png puis des captures défilées awaken_<n>_s<i>.png."""
    head=[i for i in B.lines_in(steps[0],1530,2400,585,642)]
    name=" ".join(T(i) for i in sorted(head,key=lambda i:i["x"]))
    name=re.sub(r"\s*Tutoriel vidéo\s*","",name).strip()
    if not name: return None
    lines=stitch([node_body(it,n==len(steps)-1) for n,it in enumerate(steps)])
    body=re.sub(r"\s{2,}"," "," ".join(lines)).strip()
    eff=re.search(r"Amélioration d'attributs?\s*[\]】\)]\s*(.*?)\s*[\[【\(]\s*Explication",body)
    exp=re.search(r"Explication\s*[\]】\)]\s*(.*)$",body)
    return {"name":name,"effect":eff.group(1).strip() if eff else None,"description":exp.group(1).strip() if exp else body}
def node_steps(G,n):
    steps=[G(f"awaken_{n}.png")]
    for i in range(1,6):
        it=G(f"awaken_{n}_s{i}.png")
        if it is None: break
        steps.append(it)
    return steps

def parse_bonds(G):
    """Jusqu'à 6 cartes (2 colonnes × 3 rangées) ; le nom vient de l'étiquette de la carte sur bond.png."""
    labels={}
    for i in sorted(G("bond.png") or [],key=lambda i:i["y"]):
        if i["x"]>1650 and (295<i["y"]<368 or 540<i["y"]<615 or 785<i["y"]<860) and not re.search(r"\d+\s*/\s*\d+|non activ",T(i),re.I):
            k=(0 if i["y"]<450 else 2 if i["y"]<700 else 4)+(0 if i["x"]+i["w"]//2<2010 else 1)
            labels.setdefault(k,[]).append(T(i))
    bonds=[]
    for k in range(6):
        a,b=G(f"c{k}_talent.png"),G(f"c{k}_awak.png")
        if not (a and b): continue
        bp=parse_bond_pop(a,b)
        nm=" ".join(labels.get(k,[])) or bp["name"]
        if nm: bonds.append({"name":nm,"members":bp["members"],"description":bond_desc(bp),**({} if bp["activated"] else {"activated":False})})
    return bonds

def main():
    only=set(sys.argv[1:])
    for key,name in KEYS.items():
        if only and key not in only: continue
        d=f"{FR}/{key}"
        if not os.path.exists(d+"/meta.json"): print("absent",key); continue
        files=sorted(f for f in os.listdir(d) if f.endswith(".png"))
        O=B.ocr([f"{d}/{f}" for f in files]); G=lambda f:O.get(f"{d}/{f}")
        slug=B.slugify(name)
        p={"_source":"captures écran émulateur (OCR local), jeu en français, version EU 101.109.21, compte test, 2026-11-25","slug":slug,"name":name}
        p.update(parse_details(f"{d}/01_details.png",G("01_details.png")))
        p.pop("name_fr",None)
        p.setdefault("school",{"satoshi-tsuchida":"Lycée Seirin","miracle-tetsuya-kuroko":"Lycée Seirin","zone-taiga-kagami":"Lycée Seirin","zone-daiki-aomine":"Tôô Gakuen"}.get(slug))
        if not p.get("school"): p.pop("school",None)
        if "ZONE" in name or name.startswith("Miracle"): p["special"]=True
        p["owned"]="level" in p
        sk=[]
        for k in range(1,6):
            steps=[popup_lines(G(f"skill{k}_{n}.png")) for n in range(0,6) if G(f"skill{k}_{n}.png")]
            r=parse_skill(steps) if steps else None
            if r:
                e={"slot":k,"name":r[0],"description":r[1],"is_ultimate":k==5}
                if r[2]: e["talent_text"]=r[2]
                sk.append(e)
        p["skills"]=sk
        skins=parse_skins(O,d)
        if skins: p["skins"]=skins
        bonds=parse_bonds(G)
        if bonds: p["bonds"]=bonds
        nodes=[]
        for n in (range(1,7) if key not in NO_AWAKEN else []):   # ZONE Atsushi Murasakibara (09/12) a un éveil, contrairement aux premiers ZONE
            if G(f"awaken_{n}.png"):
                nd=parse_node(node_steps(G,n))
                if nd: nd["index"]=["I","II","III","IV","V","VI"][n-1]; nodes.append(nd)
        if nodes: p["awakening"]={"nodes":nodes}
        json.dump(p,open(f"{B.OUTD}/{slug}.json.fr","w"),ensure_ascii=False,indent=1)
        print("ok",key,slug,len(sk),"comp.",len(skins),"skins",len(bonds),"liens",len(nodes),"éveils")
if __name__ == "__main__": main()
