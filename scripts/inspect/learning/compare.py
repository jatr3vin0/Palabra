"""Summarize paired traces. All times in seconds, all scores are observations."""
import csv
import json
import sys
from itertools import groupby
from pathlib import Path
from statistics import mean

for label in sys.argv[1:] or ["base", "one", "final"]:
    root = Path("docs/learning-evidence") / label
    def read(name):
        return json.loads((root / f"{name}.json").read_text())
    print(label)
    if (root / "schedule.tsv").exists():
        cols = "who newIDs learned strong delayed late30 oldestDays ungraded ungraded30 maxReps mostAsked wins".split()
        print(*cols)
        for r in csv.DictReader((root / "schedule.tsv").open(), delimiter="\t"):
            if r["day"] == "365":
                print(*(r[k] for k in cols))
    if (root / "motor.json").exists():
        print("game level knows skill trials wins auto corrections errors correct coins elapsed q/min gapMean repeats recovery lostToCorrection")
        for key, trials in groupby(read("motor"), lambda r: (r["id"], r["level"], r["knows"], r["skill"])):
            rows = list(trials)
            def total(field):
                return sum(r[field] for r in rows)
            contacts = total("correct") + total("wrong")
            elapsed = total("sec") + total("correctionSeconds")
            print(*key, len(rows), *(total(k) for k in ("win","untouched","wrong","errors","correct","coins")),
                  round(elapsed/len(rows),1),round(60*contacts/max(elapsed,1),2),round(mean(r["longestPlay"] for r in rows),2),
                  contacts-total("uniqueTargets"), total("recovery"), round(total("correctionSeconds"),2))
    for name in ["green", "retake"]:
        if (root / f"{name}.json").exists():
            print(name,[(r["band"],r["total"],r["passed"]) for r in read(name) if r["attempt"]==2])

