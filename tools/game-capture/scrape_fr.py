#!/usr/bin/env python3
"""Relevé FR complet des fiches (lecture seule) : détails, compétences (texte défilé), skins, liens, éveil.
JAMAIS : Entraînement, Talent, Entraîner, Équiper, Changer d'attribut, Obtenir, +, gacha, boutique, modes de jeu."""
import os, re, sys, json, time
import paths as P
import scrape_all as s
OUT = os.path.join(P.DATAMINE, "captures/fr")
PLAN = [("PF",i) for i in range(6)]+[("SG",i) for i in range(5)]+[("SF",i) for i in range(3)]+[("C",i) for i in range(7)]+[("PG",i) for i in range(6)]+[("ALL",6),("ALL",11)]
SIGPTS = [(x,y) for x in range(1460,2120,60) for y in range(270,800,50)]
CARDS = [(1835,240),(2190,240),(1835,480),(2190,480),(1835,720),(2190,720)]   # jusqu'à 6 liens (5 depuis ZONE Atsushi Murasakibara)
def sig(path): return s.pixels(path,SIGPTS)
def bonds(d):
    """Onglet Lien : une paire d'images par carte ; une position sans carte n'ouvre rien (trié ensuite à la lecture)."""
    s.tap(s.TAB_BOND,2.5); s.shot(f"{d}/bond.png")
    base=s.pixels(f"{d}/bond.png",SIGPTS)
    for k,c in enumerate(CARDS):
        for f in (f"{d}/c{k}_talent.png",f"{d}/c{k}_awak.png"):
            if os.path.exists(f): os.remove(f)
        s.tap(c,2.5); s.shot(f"{d}/c{k}_talent.png")
        if s.pixels(f"{d}/c{k}_talent.png",[(1000,600),(1500,700)])==[] or not popup_bond(f"{d}/c{k}_talent.png"):
            os.remove(f"{d}/c{k}_talent.png"); continue
        s.tap((375,360),1.8); s.shot(f"{d}/c{k}_awak.png")
        s.tap((60,540),1.8)
def popup_bond(path):
    """Fenêtre de lien ouverte : grand fond blanc au centre."""
    return all(min(p)>225 for p in s.pixels(path,[(480,600),(480,900),(1920,600),(1920,900)]))
# nœuds d'éveil décalés à gauche sur la fiche de ZONE Atsushi Murasakibara (texte en x≈1545 au lieu de 1600)
NODES_LEFT=[(1678,525),(1768,445),(1883,525),(1983,445),(2083,525),(2183,445)]
NODES_BY_KEY={"C_6":NODES_LEFT}
def awakening(d, nodes=None):
    """Onglet Éveil : chaque nœud, puis le texte défilé (awaken_<n>_s<i>.png) tant que l'image bouge."""
    s.tap(s.TAB_AWAKE,2.5); s.shot(f"{d}/awaken_0.png")
    for f in os.listdir(d):
        if re.match(r"awaken_\d_s\d\.png$",f): os.remove(f"{d}/{f}")
    for n,p in enumerate(nodes or NODES_BY_KEY.get(os.path.basename(d),s.NODES),1):
        s.tap(p,1.4)
        for _ in range(3): s.swipe(1950,665,1950,835,250,0.5)   # le défilement du nœud précédent est conservé : revenir en haut
        time.sleep(1.0); s.shot(f"{d}/awaken_{n}.png")
        prev=s.pixels(f"{d}/awaken_{n}.png",TEXTPTS)
        for i in range(1,6):
            s.swipe(1950,820,1950,660,700,1.0); s.shot(f"{d}/awaken_{n}_s{i}.png")
            cur=s.pixels(f"{d}/awaken_{n}_s{i}.png",TEXTPTS)
            if cur==prev: os.remove(f"{d}/awaken_{n}_s{i}.png"); break
            prev=cur
TEXTPTS=[(x,y) for x in range(1660,2350,9) for y in range(630,850,7)]
def open_card(f,i):
    s.to_list(); s.tap(s.FILTERS[f],2.0)
    if f=="ALL" and i>=10:   # Miracle Kuroko : 3e rangée après 2 défilements
        for _ in range(3): s.swipe(1100,800,1100,310,1500,2)   # jusqu'en bas de la liste
        s.tap((435,460),3.0); return   # position au 2026-12-09 (après ZONE Atsushi Murasakibara) : 1re carte entière en haut après défilement complet
    row,col=divmod(i,5); s.tap((s.COLS[col],s.ROW_Y[row]),3.0)
def main():
    only=set(sys.argv[1:])
    for f,i in PLAN:
        key=f"{f}_{i}"
        if only and key not in only: continue
        d=f"{OUT}/{key}"
        if os.path.exists(d+"/meta.json"): continue
        open_card(f,i)
        if s.state()!="sheet": print("pas de fiche",key,flush=True); continue
        os.makedirs(d,exist_ok=True)
        s.tap(s.TAB_DETAILS,2.0); s.shot(f"{d}/01_details.png")
        for k,p in enumerate(s.SKILLS,1):
            s.tap(p,2.2); st=s.state()
            if st!="popup": time.sleep(1.5); st=s.state()
            s.shot(f"{d}/skill{k}_0.png")
            if st=="popup":
                prev=sig(f"{d}/skill{k}_0.png")
                for n in range(1,16):   # Midorima #5 demande 8 défilements
                    s.swipe(1770,760,1770,560,700,0.9); s.shot(f"{d}/skill{k}_{n}.png")
                    cur=sig(f"{d}/skill{k}_{n}.png")
                    if cur==prev: break
                    prev=cur
                s.key_back(1.6)
            else: print("  ! pas de fenêtre compétence",k,flush=True)
            if s.state()!="sheet": s.to_list(); print("sorti de la fiche",key,flush=True); break
        else:
            s.tap((602,990),2.5); s.shot(f"{d}/skin_0.png")
            s.swipe(2200,760,1600,760,600,1.2); s.shot(f"{d}/skin_1.png")
            s.swipe(2200,760,1600,760,600,1.2); s.shot(f"{d}/skin_2.png")
            bonds(d); awakening(d)
        json.dump({"t":time.strftime("%H:%M:%S")},open(d+"/meta.json","w")); print("OK",key,flush=True)
    s.to_list()
if __name__ == "__main__": main()
