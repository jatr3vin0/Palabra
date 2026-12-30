#!/usr/bin/env python3
"""Which recordings were made again since the workers' game (path-link cb5114313), and what was REALLY wrong with each old one -> docs/final-review/remade.tsv
  <python with numpy, scipy, soundfile> scripts/final/remade.py
The old recordings come out of git, what the ear heard in them out of the history of heard.jsonl. Judged with today's ear, which knows more than the one that condemned them:
68 lines were called wrong for an "i" that is a right, short e (sounds.second). They were made again all the same; they are not counted as defective."""
import collections, hashlib, json, os, subprocess, sys, tempfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.chdir(R); sys.path.insert(0, "scripts/voice-f5"); import listen; from sounds import Ear, doubt, front, second
git = lambda *a, **k: subprocess.run(["git", *a], capture_output=True, **k).stdout; BASE = "cb5114313"; H = {}
for c in git("log", "--format=%h", "--", "scripts/voice-f5/heard.jsonl", text=True).split():
    for l in git("show", c + ":scripts/voice-f5/heard.jsonl", text=True).splitlines(): r = json.loads(l); H.setdefault((r["file"], r["sha"]), r)
files = [l.split("voice-clips/")[1] for l in git("diff", "--name-only", "--diff-filter=M", BASE, "--", "public/voice-clips", text=True).split("\n") if l.endswith(".mp3")]
T = listen.expected(); rows = []; ear = None
def again(b, t):
    """the two rules of 30 Dec 2026 (a silent u that is said, a letter said as another one) need the old recording itself"""
    global ear
    ear = ear or Ear()
    with tempfile.NamedTemporaryFile(suffix=".mp3") as h: h.write(b); h.flush(); x = ear.hear(h.name) or ""; return "the silent u of que, qui, gue, gui is said" if ear.says_u(t, x) else "one letter said as another" if ear.odd(h.name, t, x) else ""
for f in files:
    b = git("show", f"{BASE}:public/voice-clips/{f}"); r = H.get((f, hashlib.sha1(b).hexdigest()[:12])); t = T.get(f, "")
    if not r or not t: rows.append((t, f, "not known", "")); continue
    w = front(t, r["heard"])
    if "is not said (heard" in w:
        with tempfile.NamedTemporaryFile(suffix=".mp3") as h: h.write(b); h.flush(); hz = second(h.name)
        k = "first vowel wrong" if front(t, r["heard"], hz) else "right after all (a short e, measured)"
    else: k = "wrong or missing sound at the beginning" if w else "the silent u of que, qui, gue, gui is said" if "silent u" in (listen.fault(r) or "") else "one letter said as another" if "is said like" in (listen.fault(r) or "") else "end or part of a word missing, or lisped" if listen.fault(r) else "no fault for the ear (marked by a worker, or a sentence with a gap)"
    if k.startswith(("no fault", "right after")) and doubt(t, r["heard"]): k = again(b, t) or k
    rows.append((t, f, k, r["heard"][:60]))
open("docs/final-review/remade.tsv", "w", encoding="utf8").write("text\tfile\twhat was wrong with the old one\theard in the old one\n" + "".join("\t".join(r) + "\n" for r in sorted(rows, key=lambda r: (r[2], r[0]))))
print(len(rows), "made again:", dict(collections.Counter(r[2] for r in rows)))
# the same numbers in the report
C = collections.Counter(r[2] for r in rows); N = lambda k: sum(n for t, n in C.items() if t.startswith(k)); right = N("right after") + N("no fault") + N("not known"); P = "docs/FINAL-REVIEW.md"; d = open(P, encoding="utf8").read()
i, j = d.index("<!-- remade -->") + 15, d.index("<!-- /remade -->")
d = d[:i] + f"""
**{len(rows)} recordings were made again** since the workers' game. What was wrong with the old ones, measured with today's better ear (`docs/final-review/remade.tsv`, made by `scripts/final/remade.py`):

| | Recordings |
|---|---:|
| The end or a part of a word missing ("derech"), or lisped as in Spain | {N("end or part")} |
| A strange or missing sound at the beginning ("engo" for "tengo", a leftover breath of another sentence) | {N("wrong or missing")} |
| Another first vowel ("ol es" for "Él es") | {N("first vowel")} |
| The silent u of que, qui, gue, gui is said ("cu-ién" for "¿Quién?"; found by the owner) | {N("the silent u")} |
| One letter said as another one ("flonero" for "florero") | {N("one letter")} |
| **Really defective** | **{len(rows) - right}** |
| Marked by a worker or a sentence with a gap; the ear found nothing | {N("no fault") + N("not known")} |
| Called wrong by the ear, but right after all: a short "e", measured afterwards (F-39) | {N("right after")} |
""" + d[j:]
open(P, "w", encoding="utf8").write(d)
