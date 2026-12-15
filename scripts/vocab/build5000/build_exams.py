#!/usr/bin/env python3
"""Step 6c: one generated VOCABULARY EXAM per band (A2, B1, B2) -> src/quest/data/exams-bands.json (merged into exams.json by the last step below; every spoken line goes through the F5 voice). 40 "hear the sentence, choose the word" items, spread evenly over the band's stations;
pass = 32/40 (80%). Sentences: Tatoeba (CC BY 2.0 FR), words: vocab5000.json."""
import json, random, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
V = json.load(open(f"{ROOT}/src/quest/data/vocab5000.json")); S = json.load(open(f"{ROOT}/src/quest/data/sentences-best.json"))  # one sense-checked sentence per word
rnd = random.Random(11); out = {}
for band in ("A2", "B1", "B2"):
    ws = [w for w in V if w["band"] == band and w["id"] in S and not w.get("draft") and " " not in w["es"]] or [w for w in V if w["band"] == band and w["id"] in S and " " not in w["es"]]
    allw = [w for w in V if w["band"] == band and " " not in w["es"]]
    sts = sorted({w["station"] for w in ws}); per = {s: [w for w in ws if w["station"] == s] for s in sts}
    pick = []; k = 0
    while len(pick) < 40 and any(per.values()):
        s = sts[k % len(sts)]; k += 1
        if per[s]: pick.append(per[s].pop(rnd.randrange(len(per[s]))))
    items = []
    for w in pick:
        sent = S[w["id"]]; d = [x["es"] for x in rnd.sample(allw, 12) if x["id"] != w["id"] and x["es"].lower() != w["es"].lower()][:2]
        opts = [w["es"], *d]; rnd.shuffle(opts)
        items.append({"type": "hear-choose", "es": w["es"], "en": w["en"], "say": sent["es"], "sentenceEn": sent["en"], "options": opts, "unit": f"s{w['station']}"})
    rnd.shuffle(items)
    out[band] = {"title": f"Examen de nivel {band}", "pass": 32, "of": len(items), "floors": {"hear-choose": 32}, "xp": 150, "generated": True, "items": items}
json.dump(out, open(f"{ROOT}/src/quest/data/exams-bands.json", "w"), ensure_ascii=False, indent=1)
print({b: len(e["items"]) for b, e in out.items()})

ex = json.load(open(f"{ROOT}/src/quest/data/exams.json"))
ex.update(out)
json.dump(ex, open(f"{ROOT}/src/quest/data/exams.json", "w"), ensure_ascii=False, indent=1)
print("exams.json bands:", list(ex))
