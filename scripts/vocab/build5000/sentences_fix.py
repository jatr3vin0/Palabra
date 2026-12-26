#!/usr/bin/env python3
"""Puts first-sense.txt (the meaning the picture shows comes first) and sentences-fix.txt (better example sentences) into the lists of the game. Running it twice changes nothing.
A new sentence goes in only when its recording is there, so nothing written is ever silent; the others are written to the file given as argument, as a list for f5_clips.py."""
import hashlib, json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/../../../src/quest/data/"; load = lambda f: json.load(open(D + f, encoding="utf8"))
rows = lambda f: [l.rstrip("\n").split("|") for l in open(f"{H}/{f}", encoding="utf8") if l.strip() and l[0] != "#"]
V, S5, SB, CU = load("vocab5000.json"), load("sentences5000.json"), load("sentences-best.json"), load("curriculum.json"); by = {w["es"]: w for w in V}; old = {w["es"]: w for w in CU if isinstance(w, dict) and "en" in w}
have = json.load(open(f"{H}/../../../public/voice-clips/manifest.json"))["clips"]["narrator"]; n = 0; wait = []
for es, en in rows("first-sense.txt"):
    for d in (by, old):
        if es in d and d[es]["en"] != en: d[es]["en"] = en; n += 1
    assert es in by, es
for es, x, xe in rows("sentences-fix.txt"):
    if x not in have: wait.append(x); continue
    i = by[es]["id"]; S5[i] = [{"es": x, "en": xe}] + [s for s in S5.get(i, []) if s["es"] != x and s["es"] != SB.get(i, {}).get("es")]; SB[i] = {"es": x, "en": xe}
for f, d in (("vocab5000.json", V), ("sentences5000.json", S5), ("sentences-best.json", SB), ("curriculum.json", CU)):
    t = open(D + f, encoding="utf8").read(); kw = {"separators": (",", ":")} if '":"' in t[:4000] or '":{' in t[:4000] or '":[' in t[:4000] else {}
    new = json.dumps(d, ensure_ascii=False, indent=1 if t.startswith(("[\n {", "{\n ")) else None, **kw) + ("\n" if t.endswith("\n") else "")
    if new != t: open(D + f, "w", encoding="utf8").write(new)
print(n, "meanings put right,", len(wait), "sentences wait for their recording")
if len(sys.argv) > 1: json.dump({"clips": {"narrator": {t: "narrator/" + hashlib.sha1((t + "\0narrator").encode()).hexdigest() + ".mp3" for t in dict.fromkeys(wait)}}}, open(sys.argv[1], "w"), ensure_ascii=False)
