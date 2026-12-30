#!/usr/bin/env python3
"""One list of every finding of the final review -> docs/final-review/register.tsv and the numbers in docs/FINAL-REVIEW.md.
  python3 scripts/final/register.py            writes both; prints what still has no verdict
Sources: the workers' own lists (docs/final-review/worker-*.tsv, docs/test-evidence-1), the 430 of docs/WORD-CHECK.csv, the 77 suspected endings, and what the final review found itself (own.tsv).
A verdict is never invented here: it comes from docs/final-review/verdicts.tsv (pattern of the id, verdict, proof), from word_check.py (state today) or from listen.py (the recording as it is installed today).
Without a verdict a finding counts as UNVERIFIED. "key" is the underlying problem: two workers who describe the same fault have the same key and it counts once."""
import collections, csv, json, os, re, subprocess, sys, tempfile, unicodedata
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.chdir(R); D = "docs/final-review/"
V = ["VERIFIED FIXED", "FIXED DURING FINAL REVIEW", "PARTIALLY FIXED", "STILL BROKEN", "NOT A DEFECT — WITH EVIDENCE", "OUTSTANDING ASSET", "UNVERIFIED"]
tsv = lambda p: list(csv.DictReader(open(p, encoding="utf8"), delimiter="\t", quoting=csv.QUOTE_NONE))
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").replace(" ", "_").lower()
rows = []
def add(who, id, sev, what, key, verdict="", proof=""): rows.append(dict(source=who, id=id, severity=sev, finding=re.sub(r"\s+", " ", what).strip(), key=key, verdict=verdict, proof=proof))
LOOK = {fold(r[0]): r for r in (l.rstrip("\n").split("\t") for l in open("scripts/pics/looked.tsv", encoding="utf8"))}
MINE = {k for k, r in LOOK.items() if not r[3].startswith(("right beside", "shows its word", "kept:"))}   # painted again in the final review
HEARD = {}   # text -> state of the recording that is installed today
if os.path.exists(D + "recordings.tsv"): HEARD = {r["text"]: r for r in tsv(D + "recordings.tsv")}
def clip(text):   # the verdict on a recording: heard again after it was made again?
    r = HEARD.get(text); return (r["verdict"], r["proof"]) if r else ("", "")
E1 = "docs/test-evidence-1/"
# worker 1
for i, r in enumerate(tsv(E1 + "train-conflicts.tsv"), 1): add("Worker 1", f"W1-T{i:02d}", "High", f'«{r["line"]}»: "{r["word"]}" was taken for "{r["assigned"]}" instead of "{r["needed"]}"', "word-sense")
for i, r in enumerate(tsv(E1 + "gloss-conflicts.tsv"), 1): add("Worker 1", f"W1-G{i:02d}", "High", f'«{r["line"]}»: under "{r["part"]}" stood "{r["gloss"]}" instead of "{r["needed"]}"', "word-sense")
for i, w in enumerate("biblia vaticano moisés buda hércules calvario nochebuena venus napoleón escocia".split(), 1): add("Worker 1", f"W1-N{i:02d}", "Medium", f'The name "{w}" was written with a small letter', "names-small-letter")
for i, w in enumerate(["carro: a car with the word cart", "castaño: a chestnut beside brown hair"], 1): add("Worker 1", f"W1-S{i}", "High", w, "word:" + fold(w.split(":")[0]))
for i, w in enumerate(["A2-28: the exam still taught «Dos opiniones son mejor que una»", "A2-29: the exam sentence did not agree with the lesson", "B1-6: an old example with another meaning", "B2-30: hearing the verb plancha gave credit to the noun"], 1): add("Worker 1", f"W1-X{i}", "High", w, "exam-old-examples")
art = tsv(E1 + "repairs/artwork.tsv"); open_ = {fold(r["id"]) for r in art}
pics = [r for r in tsv(E1 + "pictures.tsv") if r["grade"][:1] in "CD"]; eight = [r for r in pics if not ({fold(x) for x in re.split(r"[;,|] ?", r["ids"])} & (open_ | {"carro", "castano"}))]
for i, r in enumerate(eight, 1): add("Worker 1", f"W1-P{i:03d}", "Medium", f'Picture of "{r["es"]}": taken for "{r["blind"]}"', "pic:" + fold(re.split(r"[;,|] ?", r["ids"])[0]))
for i, r in enumerate(art, len(eight) + 1):
    k = fold(r["id"]); l = LOOK.get(k); mine = k in MINE
    add("Worker 1", f"W1-P{i:03d}", r["severity"], f'Picture of "{r["word"]}": taken for "{r["blind"]}"; wanted: {r["needed"]}', "pic:" + k,
        "FIXED DURING FINAL REVIEW" if mine else "NOT A DEFECT — WITH EVIDENCE" if l and l[3].startswith("kept:") else "OUTSTANDING ASSET" if l and l[3].startswith("shows its word") else "VERIFIED FIXED" if l else "", (l[3] if mine else "Looked at: it shows its word, so nothing false is taught. A clearer painting stays on the wish list." if l and l[3].startswith("shows its word") else l[3] if l else ""))
for i, r in enumerate(tsv(E1 + "repairs/audio.tsv"), 1): add("Worker 1", f"W1-R{i:02d}", r["severity"], f'Recording «{r["text"][:90]}»: {r["concern"]}', "clip:" + r["text"], *clip(r["text"]))
for f, who in (("worker-1.tsv", "Worker 1"), ("workers-2-3-4b.tsv", None), ("worker-4.tsv", "Worker 4")):
    for r in tsv(D + f): add(who or {"W2": "Worker 2", "W3": "Worker 3", "W4": "Worker 4B"}[r["id"][:2]], r["id"], r["severity"], r["finding"], r["key"], "", r["fix"])
for r in tsv(D + "codex.tsv") if os.path.exists(D + "codex.tsv") else []: add({"CA": "Codex A", "CB": "Codex B"}[r["id"][:2]], r["id"], r["severity"], r["finding"], r["key"], "", r["fix"])
# the 430 word faults of worker 5
with tempfile.NamedTemporaryFile(suffix=".tsv") as t:
    subprocess.run([sys.executable, "scripts/vocab/build5000/word_check.py", "--tsv", t.name], check=True, stdout=subprocess.DEVNULL); words = tsv(t.name)
for i, r in enumerate(words, 1):
    k = fold(r["id"] or r["word"]); pic = r["kind"] in ("Picture", "Artwork"); mine = pic and k in MINE
    v = {"OPEN": "STILL BROKEN", "waits": "PARTIALLY FIXED"}.get(r["state"]) or ("FIXED DURING FINAL REVIEW" if mine else "VERIFIED FIXED")
    p = "The recording of the better sentence is missing" if r["state"] == "waits" else LOOK[k][3] if pic and k in LOOK else {"Look-alike": "The game's own rule was asked: the two never stand side by side", "Sentence": "Today's sentence read again and changed", "Word or meaning": "Today's meaning read again and changed"}.get(r["kind"], "The picture is gone or was replaced")
    add("Worker 5", f"W5-{i:03d}", {"3": "High", "2": "Medium", "1": "Low"}.get(r["severity"], r["severity"]), f'{r["word"]} ({r["kind"].lower()}): {r["fault"]}', ("pic:" if pic else r["kind"].split()[0].lower() + ":") + k, v, p)
for i, w in enumerate(json.load(open(D + "endings-suspected.json")) if os.path.exists(D + "endings-suspected.json") else [], 1): add("Claude, 28 Dec", f"C-V{i:02d}", "High", f'Recording "{w}": is the last vowel there?', "clip:" + w, *clip(w))
for r in tsv(D + "own.tsv") if os.path.exists(D + "own.tsv") else []: add("Final review", r["id"], r["severity"], r["finding"], r["key"], r["verdict"], r["proof"])
seen = {r["key"] for r in rows if r["key"].startswith("clip:")}; n = 0
for t, r in HEARD.items():   # recordings nobody had named, found because every one was listened to
    if "clip:" + t in seen or r["verdict"] == "": continue
    n += 1; add("Final review", f"F-R{n:03d}", "High", f'Recording «{t[:90]}»: {r["fault"]}', "clip:" + t, r["verdict"], r["proof"])
ver = [l.rstrip("\n").split("\t") for l in open(D + "verdicts.tsv", encoding="utf8") if l.strip() and not l.startswith("#")] if os.path.exists(D + "verdicts.tsv") else []
for r in rows:
    for pat, v, proof in ver:
        if re.fullmatch(pat, r["id"]): r["verdict"], r["proof"] = v, proof; break
    if r["verdict"] not in V: r["verdict"] = "UNVERIFIED"
# Codex A and B: every finding has permanent checks (quality/bugs.tsv). Its verdict is what those checks said in the last complete run (final-run.tsv, written by run-results.py from the logs of GitHub)
RUN = {r["check"]: r for r in tsv(D + "final-run.tsv")} if os.path.exists(D + "final-run.tsv") else {}; import fnmatch
BUG = [l.rstrip("\n").split("\t") for l in open("quality/bugs.tsv", encoding="utf8") if l.strip() and l[0] != "#"][1:]
for r in rows:
    if r["verdict"] != "UNVERIFIED" or not r["source"].startswith("Codex"): continue
    names = sorted({c for b in BUG if {r["id"], r["key"]} & set(b[1].split()) for n in b[3].split() for c in (fnmatch.filter(RUN, n) or [n])}); checks = [n for n in names if not re.fullmatch(r"H\d+", n)]
    if checks and all(RUN.get(n, {}).get("result") == "ok" for n in checks): r["verdict"], r["proof"] = "VERIFIED FIXED", f'{r["proof"]}. Green in the complete run of {RUN[checks[0]]["commit"]}: ' + ", ".join(f'{n} ({RUN[n]["cases"]})' for n in checks[:4])
    elif any(RUN.get(n, {}).get("result") not in (None, "ok") for n in checks): r["verdict"] = "STILL BROKEN"
ids = [r["id"] for r in rows]; assert len(ids) == len(set(ids)), [k for k, c in collections.Counter(ids).items() if c > 1]
with open(D + "register.tsv", "w", encoding="utf8") as o:
    o.write("id\tfound by\tseverity\tverdict\tunderlying problem\tfinding\tproof\n")
    for r in rows: o.write("\t".join(re.sub(r"[\t\n]", " ", r[k]) for k in ("id", "source", "severity", "verdict", "key", "finding", "proof")) + "\n")
c = collections.Counter(r["verdict"] for r in rows); src = collections.Counter(r["source"] for r in rows); keys = collections.defaultdict(list)
for r in rows: keys[r["key"]].append(r)
order = {v: i for i, v in enumerate(["STILL BROKEN", "UNVERIFIED", "PARTIALLY FIXED", "OUTSTANDING ASSET", "FIXED DURING FINAL REVIEW", "VERIFIED FIXED", "NOT A DEFECT — WITH EVIDENCE"])}
k_ = collections.Counter(min((r["verdict"] for r in g), key=order.get) for g in keys.values())   # a problem is only as good as its worst finding
workers = [s for s in src if s.startswith(("Worker", "Codex"))]
t = ["| Verdict | Findings | Underlying problems |", "|---|---:|---:|"] + [f"| {v} | {c[v]} | {k_[v]} |" for v in V] + [f"| **All** | **{len(rows)}** | **{len(keys)}** |", "", "| Found by | Findings | " + " | ".join(v.capitalize() for v in V) + " |", "|---|---:|" + "---:|" * len(V)]
for s in src: g = collections.Counter(r["verdict"] for r in rows if r["source"] == s); t.append(f"| {s} | {src[s]} | " + " | ".join(str(g[v]) for v in V) + " |")
t += ["", f"Findings the workers reported: **{sum(src[s] for s in workers)}**. Found before or during this review by Claude: **{len(rows) - sum(src[s] for s in workers)}**. The same fault described twice counts once under \"underlying problems\"; every original number stays in the list."]
P = "docs/FINAL-REVIEW.md"
if os.path.exists(P): s = open(P, encoding="utf8").read(); a, b = "<!-- numbers -->", "<!-- /numbers -->"; s = s[: s.index(a) + len(a)] + "\n" + "\n".join(t) + "\n" + s[s.index(b):]; open(P, "w", encoding="utf8").write(s)
if os.path.exists(P):
    s = open(P, encoding="utf8").read(); a, b = "<!-- missed -->", "<!-- /missed -->"   # section 3: what nobody had seen, from own.tsv
    if a in s: own = [l.rstrip("\n").split("\t") for l in open("docs/final-review/own.tsv", encoding="utf8")][1:]; m = ["| No. | Weight | What was wrong | Repaired |", "|---|---|---|---|"] + [f"| {r[0]} | {r[1]} | {r[2]} | {r[5]} |" for r in own]; s = s[: s.index(a) + len(a)] + "\n" + "\n".join(m) + "\n" + s[s.index(b):]; open(P, "w", encoding="utf8").write(s)
print("\n".join(t)); un = [r["id"] for r in rows if r["verdict"] in ("UNVERIFIED", "STILL BROKEN")]; print(len(un), "without a good verdict:", " ".join(un[:60]), "…" if len(un) > 60 else "")
