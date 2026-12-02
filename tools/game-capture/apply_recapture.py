#!/usr/bin/env python3
"""Reporte la recapture des éveils (texte défilé) et des liens (jusqu'à 4) dans extracted/players/<slug>.json.
Seuls ces champs changent ; le reste de la fiche relue est conservé. Affiche les écarts à contrôler.
usage : python3 apply_recapture.py [--dry] [CLÉ ...]"""
import difflib, json, os, re, sys, unicodedata
import paths as P
import build_players as B
import parse_fr as F
def fold(s): return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower())
def main():
    dry = "--dry" in sys.argv; only = set(a for a in sys.argv[1:] if a != "--dry")
    for key, name in F.KEYS.items():
        if only and key not in only: continue
        d = f"{F.FR}/{key}"; slug = F.B.slugify(name) if hasattr(F.B, "slugify") else B.slugify(name)
        path = f"{P.EXTRACTED}/players/{slug}.json"
        p = json.load(open(path))
        files = [f for f in os.listdir(d) if re.match(r"(awaken_\d(_s\d)?|bond|c\d_(talent|awak))\.png$", f)]
        O = B.ocr([f"{d}/{f}" for f in files]); G = lambda f: O.get(f"{d}/{f}")
        det = B.ocr([f"{d}/01_details_check.png"]) if os.path.exists(f"{d}/01_details_check.png") else {}
        if det and fold(name.split()[-1])[:5] not in fold(" ".join(i["text"] for v in det.values() for i in v)): print("!! NOM INATTENDU", key, name)
        bonds = F.parse_bonds(G); old = p.get("bonds", [])
        for b in bonds:   # un lien déjà relu (nom proche, mêmes membres) garde son texte relu
            o = next((o for o in old if difflib.SequenceMatcher(None, fold(o["name"]), fold(b["name"])).ratio() > 0.8), None)
            if o:
                b["name"] = o["name"]
                if o["members"] == b["members"]: b["description"] = o["description"]
                else: print(f"  {slug} membres « {o['name']} » : {o['members']} → {b['members']}")
            else: print(f"  {slug} NOUVEAU lien « {b['name']} » : {b['members']}")
        for o in old:
            if o["name"] not in [b["name"] for b in bonds]: print(f"  !! {slug} lien disparu « {o['name']} »")
        p["bonds"] = bonds
        for i, node in enumerate((p.get("awakening") or {}).get("nodes", []), 1):
            if not G(f"awaken_{i}.png"): continue
            new = F.parse_node(F.node_steps(G, i))
            if not new or difflib.SequenceMatcher(None, fold(new["name"]), fold(node["name"])).ratio() < 0.7:
                print(f"  !! {slug} éveil {i} : nom {node['name']!r} / {new and new['name']!r}"); continue
            a, b = fold(node.get("description")), fold(new["description"])
            head = a[:60]
            if len(b) < len(a) - 5 or difflib.SequenceMatcher(None, head, b[:len(head)]).ratio() < 0.8:
                print(f"  ?? {slug} éveil {i}\n     avant : {node.get('description')}\n     après : {new['description']}")
            node["description"] = new["description"]
            if new["effect"] and not node.get("effect"): node["effect"] = new["effect"]
            if not re.search(r"[.!?»)]$", new["description"].strip()): print(f"  fin ? {slug} {i} : …{new['description'][-70:]}")
            if not node.get("effect"): print(f"  sans effet {slug} {i}")
        if not dry: json.dump(p, open(path, "w"), ensure_ascii=False, indent=1)
if __name__ == "__main__": main()
