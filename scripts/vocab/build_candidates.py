#!/usr/bin/env python3
"""Step 1 of the 5,000-word plan (docs/PLAN-5000.md): a frequency-ranked, lemmatised candidate list with the ARASAAC pictogram match.

  python3 -m venv .venv-vocab && .venv-vocab/bin/pip install wordfreq simplemma
  cd scripts/vocab && mkdir -p cache && cd cache
  curl -O https://api.arasaac.org/v1/pictograms/all/es   # save as arasaac_es.json
  curl -o arasaac_en.json https://api.arasaac.org/v1/pictograms/all/en
  curl -o badwords_es.txt https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/es
  ../../../.venv-vocab/bin/python ../build_candidates.py        # writes ../candidates.json

Sources: wordfreq (frequencies; MIT code, CC-BY-SA data), simplemma (lemmas; MIT), ARASAAC (pictograms CC BY-NC-SA 4.0, author Sergio Palao, Government of Aragón).
"""
import json, re, collections, unicodedata
from wordfreq import top_n_list, word_frequency
import simplemma
bad = {l.strip().lower() for l in open("badwords_es.txt", encoding="utf-8") if l.strip()}
es = json.load(open("arasaac_es.json")); en = {p["_id"]: p for p in json.load(open("arasaac_en.json"))}
kw = collections.defaultdict(list)           # spanish keyword -> pictogram ids (colour pictograms first)
for p in es:
    for k in p.get("keywords", []):
        kw[k["keyword"].strip().lower()].append((p.get("schematic", False), p["_id"]))
for k in kw: kw[k].sort()
tot = collections.Counter(); forms = collections.defaultdict(set)
ok = re.compile(r"^[a-záéíóúüñ]+$")
for w in top_n_list("es", 60000):
    if not ok.fullmatch(w): continue
    lem = simplemma.lemmatize(w, lang="es").lower()
    if not ok.fullmatch(lem): lem = w
    tot[lem] += word_frequency(w, "es"); forms[lem].add(w)
ranked = [l for l, _ in tot.most_common() if l not in bad and not (len(l) == 1 and l not in "aeoyu")]
cand = []
for i, l in enumerate(ranked[:6500]):
    pics = [pid for _, pid in kw.get(l, [])]
    gl = []
    if pics:
        for k in en.get(pics[0], {}).get("keywords", [])[:3]: gl.append(k["keyword"])
    cand.append({"rank": i + 1, "es": l, "freq": round(tot[l] * 1e6, 2), "picture": pics[:3], "en_hint": gl, "forms": sorted(forms[l])[:4]})
json.dump(cand, open("candidates.json", "w"), ensure_ascii=False)
bands = [("A1", 1, 700), ("A2", 701, 1500), ("B1", 1501, 3000), ("B2", 3001, 5000)]
print("lemmas ranked:", len(ranked))
for n, a, b in bands:
    seg = cand[a - 1:b]; print(f"{n} ranks {a}-{b}: {len(seg)} lemmas · with an ARASAAC pictogram: {sum(bool(c['picture']) for c in seg)} ({100*sum(bool(c['picture']) for c in seg)//len(seg)}%)")
seg = cand[:5000]
print("top 5000 total with a pictogram:", sum(bool(c["picture"]) for c in seg))
print("sample ranks 1-40:", [c["es"] for c in cand[:40]])
print("sample ranks 800-830:", [c["es"] for c in cand[800:830]])
print("sample ranks 3000-3030:", [c["es"] for c in cand[3000:3030]])
