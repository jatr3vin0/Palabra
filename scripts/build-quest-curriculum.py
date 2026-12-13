#!/usr/bin/env python3
"""Normalise the team-authored content packs into src/quest/data/curriculum.json.

usage: build-quest-curriculum.py <dir-with-content-packs> <unit-01.json>
Nothing is invented here: es/en/say/verse text are copied verbatim from the packs
(only a trailing "(...)" gloss is trimmed from `en`, and only verified Scripture is kept).
"""
import json, re, sys, os

packs, unit01 = sys.argv[1], sys.argv[2]
ORDER = [("a0-u02", "A0"), ("a0-u06", "A0"), ("a0-verbs", "A0"),
         ("a1-u01", "A1"), ("a1-u02", "A1"), ("a1-u03", "A1"), ("a1-u04", "A1"),
         ("a1-u05", "A1"), ("a1-u06", "A1"), ("a1-u07", "A1"), ("a1-u08", "A1")]

def clean_en(s): return re.sub(r"\s*\([^)]*\)\s*$", "", s).strip() or s

def verse_of(sc):
    if not isinstance(sc, dict): return None
    ok = sc.get("status") == "verified" or "VERIFIED" in str(sc.get("verify", ""))
    if not (ok and sc.get("reference") and sc.get("verse")): return None
    return {"ref": sc["reference"], "text": sc["verse"]}

units, words, seen = [], [], set()
def add(uid, cefr, title, ws, verse, draft=False):
    n = 0
    for w in ws:
        es = w["es"].strip()
        key = es.lower()
        if key in seen or not w.get("en"): continue
        seen.add(key); n += 1
        words.append({"id": w.get("id") or es, "es": es, "en": clean_en(w["en"]), "say": w.get("say") or es, "u": uid})
    units.append({"id": uid, "cefr": cefr, "title": title, "n": n, "verse": verse, **({"draft": True} if draft else {})})

u1 = json.load(open(unit01))
add("a0-u01", "A0", u1["title"], [{"es": v["es"], "en": v["en"]} for v in u1["vocab"]], None)
for pid, cefr in ORDER:
    d = json.load(open(os.path.join(packs, pid + ".json")))
    add(pid, cefr, d["theme"].split(" — ")[0].split(" / ")[0].split(";")[0].strip(), d["words"], verse_of(d.get("scripture")))
# A2–C2 drafts (plain text, one unit per "## id | CEFR | title"), flagged draft until the curriculum designer signs off.
draft = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "quest", "data", "draft", "a2-c2.txt")
if os.path.exists(draft):
    cur = None
    for line in open(draft, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#") and not line.startswith("##"): continue
        if line.startswith("##"):
            if cur: add(*cur[:3], cur[3], None, True)
            uid, cefr, title = [x.strip() for x in line[2:].split("|")]
            cur = (uid, cefr, title, [])
        elif cur:
            es, en = [x.strip() for x in line.split("|", 1)]
            cur[3].append({"es": es, "en": en})
    if cur: add(*cur[:3], cur[3], None, True)
json.dump({"units": units, "words": words}, open("src/quest/data/curriculum.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(units), "units", len(words), "words")
for u in units: print(u["id"], u["n"], u["title"][:50], "verse" if u["verse"] else "-")

# ---- CTO's authored level exams (A0, A1): copied verbatim into a compact file the exam game reads ----
exams = {}
for eid in ("exam-a0", "exam-a1"):
    path = os.path.join(packs, eid + ".json")
    if not os.path.exists(path): continue
    d = json.load(open(path, encoding="utf-8"))
    keep = ("type", "es", "en", "say", "options", "choices", "sentence", "passage", "question", "answer", "missing", "captionSplit", "verse", "reference", "gapCount", "unit")
    exams[d["cefr"]] = {
        "title": d["title"], "pass": d["scoring"]["pass"]["total"], "of": d["scoring"]["pass"]["of"], "floors": d["scoring"]["floors"],
        "xp": d["onPass"].get("xp", 0),
        "items": [{k: it[k] for k in keep if k in it} for it in d["items"]],
    }
json.dump(exams, open("src/quest/data/exams.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("exams:", {k: len(v["items"]) for k, v in exams.items()})
