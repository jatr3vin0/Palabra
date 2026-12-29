#!/usr/bin/env python3
"""Is every one of the 430 findings of docs/WORD-CHECK.csv answered in the game's data of today?   python3 scripts/vocab/build5000/word_check.py   prints what is still open.
A picture is done when somebody has LOOKED at the painting that is there now (scripts/pics/looked.py); a look-alike pair when the rule of the game keeps the two apart (pairs.ts). "It was changed" is no answer (docena, 29 Dec 2026)."""
import csv, json, os, re, collections, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); R = f"{H}/../../.."; D = f"{R}/src/quest/data/"; J = lambda f: json.load(open(D + f))
rows = list(csv.DictReader(open(f"{R}/docs/WORD-CHECK.csv"))); vocab = {w["id"]: w for w in J("vocab5000.json")}; byes = {w["es"]: w for w in vocab.values()}; best = J("sentences-best.json"); more = J("sentences5000.json")
lines = lambda f: [l.rstrip("\n").split("|") for l in open(f) if l.strip() and not l.startswith("#")]
fix = {l[0]: l for l in lines(f"{H}/sentences-fix.txt")}; deny = {l[0] for l in lines(f"{H}/pic_deny.txt")}
scene = collections.defaultdict(set)
for l in lines(f"{R}/scripts/pics/scenes.txt"): scene[l[1]].add(l[0])
have = set(json.load(open(f"{R}/public/voice-clips/manifest.json"))["clips"]["narrator"]); batch = set(json.load(open(f"{R}/colab/batch.json"))["clips"]["narrator"])
SAID = {l[0]: l[1:] for l in lines(f"{H}/word-check-answers.txt")} if os.path.exists(f"{H}/word-check-answers.txt") else {}
sys.path.insert(0, f"{R}/scripts/pics"); import looked; LOOKED = looked.table()
MEET = {x for p in json.loads(subprocess.run(["bun", f"{H}/pairs.ts"], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])["meet"] for x in p.split("/")}
done, wait, left = collections.Counter(), [], []; state = {}
for r in rows:
    w = vocab.get(r["id"]) or byes.get(r["word"]); k = r["kind"]; key = f'{r["word"]}/{k}'; ok = False
    if key in SAID: done["answered by hand"] += 1; state[key] = "ok"; continue
    if k == "Sentence":
        now = {s["es"] for s in more.get(r["word"], [])} | ({best[r["word"]]["es"]} if r["word"] in best else set()); eng = {s["en"] for s in more.get(r["word"], [])} | ({best[r["word"]]["en"]} if r["word"] in best else set())
        f = fix.get(r["word"])
        if r["example_es"] not in now or r["example_en"] not in eng: ok = True
        elif f and (f[1] in have or f[1] == r["example_es"]): left.append((key, "sentences_fix.py not run?", f[1])); continue
        elif f: wait.append((key, f[1], f[1] in batch)); continue
    elif k == "Word or meaning": ok = not w or re.split(r"[;,(]", w["en"])[0].strip().removeprefix("the ").removeprefix("a ") != r["short_label"].strip().removeprefix("the ").removeprefix("a ")
    elif k in ("Picture", "Artwork"): ok = r["word"] in deny or not (w and w.get("pic")) or looked.looked(w["id"], LOOKED)
    elif k == "Look-alike": ok = r["word"] not in MEET
    if ok: done[k] += 1
    else: left.append((key, r["fault"][:150], r["fix"][:150]))
print("done", dict(done), "=", sum(done.values()), "of", len(rows)); print("waiting for a recording", len(wait), "of these in the batch", sum(x[2] for x in wait)); print("OPEN", len(left))
for x in left: print("  ", " | ".join(x))
if "--strict" in sys.argv and (left or wait): sys.exit(1)
if "--tsv" in sys.argv:   # for docs/FINAL-REVIEW.md: every finding with its state today
    w_, l_ = {x[0] for x in wait}, {x[0] for x in left}
    with open(sys.argv[sys.argv.index("--tsv") + 1], "w", encoding="utf8") as o:
        o.write("word\tkind\tid\tseverity\tfault\tstate\n")
        for r in rows: k = f'{r["word"]}/{r["kind"]}'; o.write("\t".join([r["word"], r["kind"], r["id"], r["severity"], r["fault"].replace("\t", " "), "waits" if k in w_ else "OPEN" if k in l_ else "ok"]) + "\n")
