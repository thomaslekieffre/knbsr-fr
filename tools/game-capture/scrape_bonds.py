#!/usr/bin/env python3
"""Fenêtres de lien (Bond) de chaque joueur : onglets Talent Bond et Awakening Bond. Lecture seule, fiches uniquement."""
import os, sys, json, time
import paths as P
import scrape_all as s
OUT = os.path.join(P.DATAMINE, "captures/bonds")
PLAN = {"PF":6,"SG":5,"SF":3,"C":5,"PG":6}
CARDS = [(1835,240),(2190,240)]
def main():
    plan=[(f,i) for f,n in PLAN.items() for i in range(n)]+[("ALL",4)]
    for f,i in plan:
        d=f"{OUT}/{f}_{i}"
        if os.path.exists(d+"/meta.json"): continue
        s.to_list()
        s.tap(s.FILTERS[f],2.0)
        row,col=divmod(i,5)
        s.tap((s.COLS[col],s.ROW_Y[row]),3.0)
        if s.state()!="sheet": print("pas de fiche",f,i,flush=True); continue
        os.makedirs(d,exist_ok=True)
        s.tap(s.TAB_BOND,2.5)
        s.shot(f"{d}/bond.png")
        for k,c in enumerate(CARDS):
            s.tap(c,2.5); s.shot(f"{d}/c{k}_talent.png")
            s.tap((375,360),1.8); s.shot(f"{d}/c{k}_awak.png")
            s.tap((60,540),1.8)
        json.dump({"t":time.strftime("%H:%M:%S")},open(d+"/meta.json","w"))
        print("OK",f,i,flush=True)
    s.to_list()
main()
