#!/usr/bin/env python3
"""Puts first-sense.txt (the meaning the picture shows comes first) and sentences-fix.txt (better example sentences) into the lists of the game. Running it twice changes nothing.
A new sentence goes in only when its recording is there, so nothing written is ever silent; the others are written to the file given as argument, as a list for f5_clips.py."""
import hashlib, json, os, shutil, sys
H = os.path.dirname(os.path.abspath(__file__)); D = f"{H}/../../../src/quest/data/"; load = lambda f: json.load(open(D + f, encoding="utf8"))
rows = lambda f: [l.rstrip("\n").split("|") for l in open(f"{H}/{f}", encoding="utf8") if l.strip() and l[0] != "#"]
V, S5, SB, CU = load("vocab5000.json"), load("sentences5000.json"), load("sentences-best.json"), load("curriculum.json"); by = {w["es"]: w for w in V}; old = {w["es"]: w for w in CU if isinstance(w, dict) and "en" in w}
have = json.load(open(f"{H}/../../../public/voice-clips/manifest.json"))["clips"]["narrator"]; n = 0; wait = []
M = f"{H}/../../../public/voice-clips/"; man = json.load(open(M + "manifest.json", encoding="utf8")); f5 = json.load(open(M + "f5-state.json", encoding="utf8")); has = man["clips"]["narrator"]
def same_sound(old_text, new_text):  # only a capital letter changed: the recording is the same, under the name of the new spelling
    if new_text in has or old_text not in has: return
    a, b = has[old_text], "narrator/" + hashlib.sha1((new_text + "\0narrator").encode()).hexdigest() + ".mp3"; shutil.copyfile(M + a, M + b); has[new_text] = b
    if a in f5["clips"]: f5["clips"][b] = {**f5["clips"][a], **({"text": new_text} if "text" in f5["clips"][a] else {})}
    json.dump(man, open(M + "manifest.json", "w", encoding="utf8"), ensure_ascii=False, indent=1); open(M + "manifest.json", "a").write("\n"); json.dump(f5, open(M + "f5-state.json", "w", encoding="utf8"), ensure_ascii=False, indent=0); open(M + "f5-state.json", "a").write("\n")
for es, new, en in rows("renames.txt"):
    w = by.get(es)
    if not w: continue  # done
    if es.lower() == new.lower():
        same_sound(es, new)
        for s in S5.get(w["id"], []) + ([SB[w["id"]]] if w["id"] in SB else []): x = s["es"].replace(es, new); same_sound(s["es"], x); s["es"] = x if x in has else s["es"]
    if new not in has: wait.append(new); continue
    if new in by:  # the better word is in the list already, later: it moves up to this place
        b = by.pop(new); V.remove(b); b.update({k: w[k] for k in ("rank", "station", "band", "lvl")}); V[V.index(w)] = b; S5.pop(w["id"], None); SB.pop(w["id"], None); by[new] = b
    else: w["es"] = new; w["en"] = en; by[new] = w
    del by[es]; n += 1
for es, en in rows("first-sense.txt"):
    for d in (by, old):
        if es in d and d[es]["en"] != en: d[es]["en"] = en; n += 1
    assert es in by or es in {r[0] for r in rows('renames.txt')}, es
ALONE = {"cisterna", "nacionalidad"}   # their other sentences are words of Spain too (la cisterna = the toilet; el cámara), they go
for es, x, xe in rows("sentences-fix.txt"):
    if es not in by: es = {r[0]: r[1] for r in rows('renames.txt')}[es]
    if x not in have: wait.append(x); continue
    i = by[es]["id"]; S5[i] = [{"es": x, "en": xe}] + [s for s in S5.get(i, []) if es not in ALONE and s["es"] != x and s["es"] != SB.get(i, {}).get("es")]; SB[i] = {"es": x, "en": xe}
for f, d in (("vocab5000.json", V), ("sentences5000.json", S5), ("sentences-best.json", SB), ("curriculum.json", CU)):
    t = open(D + f, encoding="utf8").read(); kw = {"separators": (",", ":")} if '":"' in t[:4000] or '":{' in t[:4000] or '":[' in t[:4000] else {}
    new = json.dumps(d, ensure_ascii=False, indent=1 if t.startswith(("[\n {", "{\n ")) else None, **kw) + ("\n" if t.endswith("\n") else "")
    if new != t: open(D + f, "w", encoding="utf8").write(new)
print(n, "meanings put right,", len(wait), "sentences wait for their recording")
if len(sys.argv) > 1: json.dump({"clips": {"narrator": {t: "narrator/" + hashlib.sha1((t + "\0narrator").encode()).hexdigest() + ".mp3" for t in dict.fromkeys(wait)}}}, open(sys.argv[1], "w"), ensure_ascii=False)
