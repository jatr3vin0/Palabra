#!/usr/bin/env python3
"""Puts more183.txt into the finished lists: 183 new words for the 183 places of words that stood in the list twice ("la llave" and "llave" are one word: words.ts TWINS). So the game really teaches 5,000 different words.
Run it after mexico.py; running it twice changes nothing. The words are spread evenly, in the order of the file, over the stops 8-41 (17 and 39 teach nothing new). It also hands the painting of a renamed word over (mexico.txt)."""
import json, os, re, unicodedata
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/../../../src/quest/data/"; L = lambda f: json.load(open(D + f, encoding="utf8"))
V, S5, SB = L("vocab5000.json"), L("sentences5000.json"), L("sentences-best.json"); V = [w for w in V if w["src"] != "more183"]; ids = {w["id"] for w in V}; have = {re.sub(r"^(el|la|los|las) ", "", w["es"].lower()) for w in V}
slug = lambda s: re.sub(r"[^a-z0-9]+", "_", "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")).strip("_")
rows = [l.rstrip("\n").split("|") for l in open(f"{H}/more183.txt", encoding="utf8") if l.strip() and l[0] != "#"]; stops = [s for s in range(8, 42) if s not in (17, 39)]; assert len(rows) == 183, len(rows)
for k, (es, en, _, x, xe) in enumerate(rows):
    assert es.lower() not in have, es; i = slug(es); i = i if i not in ids else i + "_2"; ids.add(i); have.add(es.lower()); st = stops[k * len(stops) // len(rows)]; b = 1 + (st > 13) + (st > 23) + (st > 33)
    V.append({"id": i, "es": es, "en": en, "topic": "", "src": "more183", "rank": 20000 + k, "station": st, "band": ["A1", "A2", "B1", "B2"][b - 1], "lvl": b, "pic": True}); S5[i] = [{"es": x, "en": xe}]; SB[i] = {"es": x, "en": xe}
for f, d in (("vocab5000.json", V), ("sentences5000.json", S5), ("sentences-best.json", SB)): json.dump(d, open(D + f, "w", encoding="utf8"), ensure_ascii=False, **({} if f != "sentences-best.json" else {"separators": (",", ":")}))
M = f"{H}/../../../data-src/pictos-raw/map.json"; m = json.load(open(M))
for old, new in (("bandeja", "charola"), ("ciervo", "venado"), ("escorpion", "alacran"), ("hoguera", "fogata")):
    if old in m: m.setdefault(new, m[old])
json.dump(m, open(M, "w"), ensure_ascii=False); print(len(V), "rows")
