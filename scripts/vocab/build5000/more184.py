#!/usr/bin/env python3
"""One more word (29 Dec 2026) for the place of "florar", which is not Spanish ("florecer" is, and stands in the list): 5,000 different words again. Running it twice changes nothing."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + "/../../../src/quest/data/"; L = lambda f: json.load(open(D + f, encoding="utf8"))
V, S5, SB = L("vocab5000.json"), L("sentences5000.json"), L("sentences-best.json"); i, x, xe = "estornudar", "El polvo me hace estornudar.", "The dust makes me sneeze."
V = [w for w in V if w["id"] != i] + [{"id": i, "es": i, "en": "to sneeze", "topic": "", "src": "more184", "rank": 20183, "station": 22, "band": "A2", "lvl": 2, "pic": True}]; S5[i] = [{"es": x, "en": xe}]; SB[i] = {"es": x, "en": xe}
for f, d in (("vocab5000.json", V), ("sentences5000.json", S5), ("sentences-best.json", SB)): json.dump(d, open(D + f, "w", encoding="utf8"), ensure_ascii=False, **({} if f != "sentences-best.json" else {"separators": (",", ":")}))
print(len(V), "rows")
