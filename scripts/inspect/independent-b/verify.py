"""Check the deposited results, including cross-run equivalence. Run from repo root.
These are investigation receipts. They are not constraints on future releases.
"""
import csv
import json
from collections import defaultdict
from pathlib import Path
from itertools import combinations
from math import comb, isclose
from statistics import mean

ROOT = Path("docs/independent-b-evidence")


def read(name):
    return json.loads((ROOT / f"{name}.json").read_text())


def table(name):
    with (ROOT / f"{name}.tsv").open() as fp:
        return list(csv.DictReader(fp, delimiter="\t"))


def show(*args):
    print(*[round(x, 2) if isinstance(x, float) else x for x in args])


def totals(group, *cols):
    return [sum(r[k] for r in group) for k in cols]


def group(rows, *keys):
    d = defaultdict(list)
    for row in rows:
        d[tuple(row[k] for k in keys)].append(row)
    return d


print("policy, single host, 8-day, review %, game %, wins, stars, coins, open profiles, met, learned, strong, album 4+")
players = read("players")["out"]
assert len(players) == 75
for k, rr in group(players, "type", "single", "spacing").items():
    clean, recap, right, asked = totals(rr, "clean", "recap", "right", "asked")
    assert len(rr) == 5
    show(*k, 100*clean/max(1, recap), 100*right/asked,
         *[mean(r[x] for r in rr) for x in ("wins", "stars", "coins")],
         sum(r["firstOpen"] > 0 for r in rr),
         *[mean(r[x] for r in rr) for x in ("met", "learned", "strong", "peak4")])
seats = read("seats")["rows"]
assert len(seats) == 12
for early, late in zip(seats, seats[6:]):
    assert late["seat"] == (early["seat"] if early["right"] else early["correction"])
    assert late["right"] and late["ear"] and late["challenge"]
for row in read("recall")["queue"]:
    assert row["first"] == row["n"]*row["size"]
    if not row["rotate"]:
        assert row["late"] == row["blindLate"]
print("gap, persistent, warm hits, cold hits, cold checks, game hits, game checks, visit 5 learned after demonstrations only, final learned, final album 4+")
for k, rr in group(read("recall")["rows"], "days", "permanent").items():
    show(*k, *totals(rr, "shownCredit", "coldCorrect", "checks", "hits", "game"),
         sum(r["log"][3]["shownOnly"] for r in rr),
         *[sum(r["log"][-1][x] for r in rr) for x in ("learned", "peak4")])

tr = read("transfer")
a = tr["panel"]
assert len(a) == 39 and sum(v["games"] for v in a) == 960
assert all(v["learned"] and v["box"] >= 5 for v in a)
for k in ("hosts", "pictures", "positions", "foils", "paths", "sentences", "example", "exam"):
    n = [len(v[k] or []) for v in a]
    show(k, sum(i > 0 for i in n), "present, range", min(n), max(n))
show("p2w shown", sum("p2w" in r["modes"] for r in a))
for r in tr["backpack"]:
    show("recap only", r["single"], r["blind"], r["correct"], r["stats"][-1])
for r in read("credit")["warm"]:
    show("all shown before review", r["days"], r["history"][-1])
for x in read("hour"):
    rr = x["result"]
    show("hour", x["roadMinutes"], len(rr), rr[-1]["distinct"], *totals(rr, "find", "recap", "cold", "slots"))
assert read("opening")[-1][1]["path"] and read("comparison")["log"][-1][1]["path"]
assert read("wagons")["win"] and read("wagons")["wrong"] == 0
assert all(w["challenge"] for w in read("wagons")["grades"])

annual = table("schedule")
assert len(annual) == 32 and len(table("sensitivity")) == 84
for r in annual:
    assert int(r["hardAsks"]) + int(r["easyAsks"]) == int(r["asks"])
    assert int(r["hardLearned"]) + int(r["easyLearned"]) == int(r["learned"])
    assert int(r["late30"]) <= int(r["late7"]) <= int(r["due"])
    assert int(r["cold"]) >= int(r["delayed"])
detail = table("follow")
for r in detail:
    if r["policy"] == "base":
        ref = next(x for x in annual if x["who"] == r["who"] and x["day"] == r["day"])
        assert all(v == r[k] for k, v in ref.items())
    if r["day"] == "365":
        show(*[r[k] for k in "who policy seed newIDs learned delayed due late30 oldestDays ungraded ungraded30".split()])

for file in ("motor", "jitter"):
    rows = read(file)
    assert len(rows) == (216 if file == "motor" else 24)
    print("host level knows skill, wins, ended, correct, wrong, card errors, box 0, hurts, untouched misses, coins, mean seconds")
    for k, rr in group(rows, "id", "level", "knows", "skill").items():
        show(*k, *totals(rr, "win", "over", "correct", "wrong", "errors", "lostBox",
                         "hurts", "untouchedWrong", "coins"), mean(x["sec"] for x in rr))
for file in ("green", "retake"):
    for r in read(file):
        assert r["passed"] == (r["attempt"] == 2)
        show(file, r["band"], r["attempt"], r["total"])
for k, r in read("exams").items():
    if k in ("A2", "B1", "B2"):
        # Independent binomial check against item convolution.
        for field, p in (("random", 1/3), ("partialRetake", .8), ("balanced", 1/3)):
            prob = sum(comb(40, x)*p**x*(1-p)**(40-x) for x in range(32, 41))
            assert isclose(prob, r[field][1], rel_tol=.00005)


# Counterbalancing itself can carry information. Exact equivalent of the
# three-left, three-right draw in paths/link.ts, with feedback after each choice.
# This is a channel bound, not a prediction for a completed path.
blocks = [tuple(int(i in right) for i in range(6)) for right in combinations(range(6), 3)]


def play(block):
    previous = []
    hits = 0
    for correct in block:
        choice = int(previous.count(1) < previous.count(0))
        hits += int(choice == correct)
        previous.append(correct)
    return hits


show("Road binary blocks, aligned", mean(map(play, blocks)), "/6")
show("One draw out of phase", mean(play(a[1:]+b[:1]) for a in blocks for b in blocks), "/6")

print("Evidence checks passed.")
