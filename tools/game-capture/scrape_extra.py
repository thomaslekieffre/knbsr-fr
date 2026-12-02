#!/usr/bin/env python3
"""Recapture partielle (lecture seule) dans les dossiers existants : « bonds|awakening|all CLÉ... »."""
import sys
import paths as P
import scrape_all as s
import scrape_fr as F
def main():
    what, keys = sys.argv[1], sys.argv[2:]
    for key in keys:
        f, i = key.split("_"); F.open_card(f, int(i))
        if s.state() != "sheet": print("pas de fiche", key, flush=True); continue
        d = f"{F.OUT}/{key}"
        s.tap(s.TAB_DETAILS, 2.0); s.shot(f"{d}/01_details_check.png")
        if what in ("bonds", "all"): F.bonds(d)
        if what in ("awakening", "all") and key not in ("PF_4", "PF_5", "ALL_11"): F.awakening(d)   # fiches spéciales : pas d'éveil
        print("OK", what, key, flush=True)
    s.to_list()
main()
