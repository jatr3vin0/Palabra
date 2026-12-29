#!/usr/bin/env python3
"""The recordings with a fault in the final review -> docs/final-review/recordings.tsv (text, fault, verdict, proof).
  python3 scripts/final/recordings.py freeze      once, before the repair: every clip listen.py finds at fault, with the very bytes that were at fault -> docs/final-review/defective.tsv
  python3 scripts/final/recordings.py             after the repair (listen.py measure + join): compares the recording that is installed today with that list and writes the verdicts
A verdict comes only from what is heard today; a line that still has the bytes that were at fault is STILL BROKEN."""
import csv, json, os, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.chdir(R); sys.path.insert(0, "scripts/voice-f5"); import listen
D = "docs/final-review/"; P = D + "defective.tsv"; tsv = lambda p: list(csv.DictReader(open(p, encoding="utf8"), delimiter="\t", quoting=csv.QUOTE_NONE))
if sys.argv[1:] == ["freeze"]:
    K = listen.known(); rows = [(f, r["text"], r["sha"], listen.fault(r)) for f, r in K.items() if listen.fault(r)]
    open(P, "w", encoding="utf8").write("file\ttext\tsha\tfault\n" + "".join("\t".join(r) + "\n" for r in rows)); print(len(rows), "written down"); sys.exit()
E, K = listen.expected(), listen.known(); byt = {}
for f, t in E.items(): byt.setdefault(t, []).append(f)
out = []; seen = set()
def today(f):
    r = K.get(f); return ("", "") if not r or r["sha"] != listen.sha(f) or r["text"] != E.get(f) else (listen.fault(r) or "fine", r["heard"])
for r in tsv(P):
    f, t = r["file"], r["text"]; seen.add(t)
    if f not in E: out.append((t, r["fault"], "FIXED DURING FINAL REVIEW", "The game does not say this line any more")); continue
    if listen.sha(f) == r["sha"]: out.append((t, r["fault"], "NOT A DEFECT — WITH EVIDENCE" if r["sha"] in listen.FINE else "STILL BROKEN", listen.FINE.get(r["sha"], "The old recording is still installed"))); continue
    s, h = today(f); out.append((t, r["fault"], "FIXED DURING FINAL REVIEW" if s == "fine" else "UNVERIFIED" if not s else "STILL BROKEN", f"New recording, listened to again: complete ({h[:60]})" if s == "fine" else s or "The new recording was not listened to yet"))
hand = {l.rstrip("\n").split("\t")[0]: (l.rstrip("\n").split("\t") + [""])[1] for l in open(D + "recordings-by-ear.txt", encoding="utf8") if l.strip() and l[0] != "#"}
for t in list(hand) + [x for x in json.load(open(D + "endings-suspected.json")) if x not in hand]:   # heard wrong by a worker, or suspected on 28 Dec, and not on the list of the ear
    if t in seen: continue
    seen.add(t); S = [today(f) for f in byt.get(t, [])]; again = subprocess.run(["git", "diff", "--quiet", "cb5114313", "--", *["public/voice-clips/" + f for f in byt.get(t, [])]]).returncode if byt.get(t) else 0
    if not S: out.append((t, "suspected", "FIXED DURING FINAL REVIEW", "The game does not say this line any more")); continue
    bad = [s for s, _ in S if s != "fine"]
    out.append((t, "marked by a worker or on 28 Dec", "UNVERIFIED" if "" in bad else "STILL BROKEN" if bad else "FIXED DURING FINAL REVIEW" if again else "NOT A DEFECT — WITH EVIDENCE", bad[0] if bad else ("New recording, listened to: complete" if again else "The same recording, listened to twice, the second time with quiet around it: every sound is there") + f" ({S[0][1][:60]})"))
open(D + "recordings.tsv", "w", encoding="utf8").write("text\tfault\tverdict\tproof\n" + "".join("\t".join(r) + "\n" for r in out))
import collections; print(len(out), dict(collections.Counter(r[2] for r in out)))
