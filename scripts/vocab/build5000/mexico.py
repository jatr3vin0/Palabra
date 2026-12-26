#!/usr/bin/env python3
"""Puts mexico.txt into the finished lists (vocab5000, sentences5000, sentences-best). Run it after assemble / select_sentences; running it twice changes nothing."""
import json, os, re, unicodedata
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/../../../src/quest/data/"; L = lambda f: json.load(open(D + f, encoding="utf8"))
V, S5, SB = L("vocab5000.json"), L("sentences5000.json"), L("sentences-best.json"); by = {w["es"]: w for w in V}; ids = {w["id"] for w in V}; n = 0
slug = lambda s: re.sub(r"[^a-z0-9]+", "_", "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")).strip("_")
for l in open(f"{H}/mexico.txt", encoding="utf8"):
    if not l.strip() or l[0] == "#": continue
    old, es, en, x, xe = (l.rstrip("\n").split("|") + [""] * 5)[:5]; w = by.get(old) or by.get(es)
    if not w: print("not in the list:", old); continue
    now = {x["es"] for x in V}
    if w["es"] != es and es in now: continue  # done in an earlier run ("futbol" gave its second place to "marimba")
    if w["es"] != es and slug(w["es"]) == slug(es): w["es"] = es; n += 1  # only the spelling: fútbol → futbol keeps its place, picture and sentence
    if w["es"] != es:
        i = slug(es); j = 2
        while i in ids: i = f"{slug(es)}_{j}"; j += 1
        S5.pop(w["id"], None); SB.pop(w["id"], None); ids.discard(w["id"]); ids.add(i); w.update(id=i, es=es, src="mexico"); w.pop("emoji", None); n += 1
    if en: w["en"] = en
    if x: S5[w["id"]] = [{"es": x, "en": xe}]; SB[w["id"]] = {"es": x, "en": xe}
for f, d in (("vocab5000.json", V), ("sentences5000.json", S5), ("sentences-best.json", SB)): json.dump(d, open(D + f, "w", encoding="utf8"), ensure_ascii=False, **({} if f != "sentences-best.json" else {"separators": (",", ":")}))
assert len({w["es"].lower() for w in V}) == len(V) == 5000; print(n, "words replaced")
