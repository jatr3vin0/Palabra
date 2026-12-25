#!/usr/bin/env python3
"""One painting for every form of the same word: "la cabeza" gets the picture of "cabeza", "leer" the one of "lee".  python3 scripts/pics/alias.py     (run after install.sh, before build_atlas.py)
By itself: with and without article (same meaning in English). By hand: same.txt, one line per picture: word with the picture|other words."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); B = f"{H}/../vocab/build5000/pic_overrides.json"; V = json.load(open(f"{H}/../../src/quest/data/vocab5000.json")); OV = json.load(open(B)); by = {}
for w in V: by.setdefault(w["es"].lower(), w)
bare = lambda s: re.sub(r"^(el|la|los|las) ", "", s.lower()); own = lambda w: str(OV.get(w["id"], "")).startswith("own_"); n = 0
EN = lambda w: {re.sub(r"^(the|a|an|to) ", "", x.strip().lower()) for x in re.split(r"[;,/(]", w["en"])}
for w in V:
    if own(w): continue
    for o in V:
        if o is not w and own(o) and bare(o["es"]) == bare(w["es"]) and EN(o) & EN(w): OV[w["id"]] = OV[o["id"]]; n += 1; break
for l in open(f"{H}/same.txt", encoding="utf8"):
    if not l.strip() or l[0] == "#": continue
    a, b = l.strip().split("|"); a = by[a.lower()]
    if not own(a): print("no painting yet:", a["es"]); continue
    for x in b.split(","):
        if x.lower() not in by: print("not a word:", x)
        elif not own(by[x.lower()]) : OV[by[x.lower()]["id"]] = OV[a["id"]]; n += 1
json.dump(OV, open(B, "w"), ensure_ascii=False, indent=0); print(n, "words share the painting of another form")
