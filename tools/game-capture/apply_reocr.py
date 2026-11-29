#!/usr/bin/env python3
"""Reporte la seconde lecture (extracted/_reocr/skills.json, voir reocr_skills.py) dans extracted/players/<slug>.json.

- nom de compétence : inchangé (la première lecture est juste ; la seconde coupe les noms sur deux lignes) ;
- description et texte de talent : seconde lecture, avec les accents de la première quand la seconde les a perdus
  (« a » → « à », « penche » → « penché ») et sans la fin du nom quand il a débordé sur la description ;
- une copie de chaque fichier modifié est gardée dans extracted/_reocr/avant/.
Affiche les textes qui ne finissent pas par une ponctuation (probablement coupés à la capture).
usage : python3 apply_reocr.py [--dry]
"""
import difflib, json, os, shutil, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(ROOT, "extracted")
NEW = json.load(open(os.path.join(EXT, "_reocr", "skills.json")))
DRY = "--dry" in sys.argv

def fold(s): return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()

def keep_accents(old, new):
    """Mot à mot : si la nouvelle lecture a le même mot sans ses accents, reprendre l'ancien."""
    A, B = old.split(), new.split()
    out = list(B)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [fold(x) for x in A], [fold(x) for x in B], autojunk=False).get_opcodes():
        if op == "equal":
            for a, b in zip(range(i1, i2), range(j1, j2)):
                if A[a] != B[b] and sum(c != fold(c) for c in A[a]) > sum(c != fold(c) for c in B[b]): out[b] = A[a]
    return " ".join(out)

def main():
    cut = []
    os.makedirs(os.path.join(EXT, "_reocr", "avant"), exist_ok=True)
    for slug, skills in NEW.items():
        path = os.path.join(EXT, "players", f"{slug}.json")
        if not os.path.exists(path): print("absent", slug); continue
        p = json.load(open(path))
        changed = False
        for s in skills:
            o = next((x for x in p.get("skills", []) if x.get("slot") == s["slot"]), None)
            if not o: continue
            desc = s["description"]
            name = o.get("name") or ""
            if fold(name).startswith(fold(s["name"])) and len(name) > len(s["name"]):  # nom sur deux lignes
                rest = name[len(s["name"]):].strip()
                if fold(desc).startswith(fold(rest)): desc = desc[len(rest):].strip()
            desc = keep_accents(o.get("description") or "", desc)
            tal = keep_accents(o.get("talent_text") or "", s["talent_text"]) if s.get("talent_text") else o.get("talent_text")
            for k, v in (("description", desc), ("talent_text", tal)):
                if v and v != o.get(k): o[k] = v; changed = True
            for k in ("description", "talent_text"):
                v = (o.get(k) or "").rstrip()
                if v and v[-1] not in ".!?»)]…": cut.append(f"{slug} #{s['slot']} {k} : …{v[-60:]}")
        if changed and not DRY:
            shutil.copy(path, os.path.join(EXT, "_reocr", "avant", f"{slug}.json"))
            json.dump(p, open(path, "w"), ensure_ascii=False, indent=1)
    print(("(essai) " if DRY else "") + f"{len(NEW)} joueurs traités")
    if cut: print("Textes probablement coupés à la capture :\n  " + "\n  ".join(cut))

if __name__ == "__main__":
    main()
