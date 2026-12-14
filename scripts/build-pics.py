#!/usr/bin/env python3
"""src/quest/data/pics.txt + pics2.txt (es|emoji per line) -> pics.json. Run after editing the txt files."""
import json, os
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "quest", "data")
out = {}
for fn in ("pics.txt", "pics2.txt"):  # pics2 = the symbolic second pass; it never overrides the first
    for line in open(os.path.join(d, fn), encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"): continue
        es, em = line.split("|", 1)
        out.setdefault(es.strip().lower(), em.strip())
json.dump(out, open(os.path.join(d, "pics.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out), "pictures")
