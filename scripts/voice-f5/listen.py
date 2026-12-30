#!/usr/bin/env python3
"""EVERY recording is listened to, and what was heard is written down (scripts/voice-f5/heard.jsonl), so that voice-check.py can refuse a clip with a swallowed end without a sound model.
  python listen.py measure [--part 0/3] [--threads 1]   listens to every clip that is not in heard.jsonl with these very bytes; each part writes heard.part-K.jsonl
  python listen.py join                                 puts the parts together and PROVES that nothing was left out: the list of the clips expected against the list of the clips heard
  python listen.py judge [--all]                        names the recordings with a swallowed end or beginning
The list of clips is sorted by name before it is cut into parts. (28 Dec 2026: four parts were cut from a list whose order was different in every process; 1,064 words were never looked at and nobody noticed.)
Needs torch + transformers + soundfile (the F5 venv); `join` and `judge` need nothing."""
import argparse, glob, hashlib, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); CL = os.path.join(H, "../../public/voice-clips"); OUT = os.path.join(H, "heard.jsonl")
from sounds import RULES, VOWEL, doubt, front, faults, silent_u
def expected():
    m = json.load(open(os.path.join(CL, "manifest.json")))["clips"]; o = {}
    for v in sorted(m):
        for t in sorted(m[v]): o.setdefault(m[v][t], t)
    return dict(sorted(o.items()))
def sha(f): return hashlib.sha1(open(os.path.join(CL, f), "rb").read()).hexdigest()[:12]
def known(path=OUT): return {r["file"]: r for r in map(json.loads, open(path))} if os.path.exists(path) else {}
FINE = json.load(open(os.path.join(H, "heard-fine.json"))) if os.path.exists(os.path.join(H, "heard-fine.json")) else {}   # {sha of the clip: why it is right all the same}: only with a second proof
def fault(r):
    """why this recording may not be used, or "" """
    if r["sha"] in FINE: return ""
    if r["end"] is not None and r["end"] < VOWEL and not re.search(r"\d\W*$", r["text"]): return f"the last vowel is not said ({r['end']:.2f}, heard {r['heard']!r})" if len(r["heard"]) < 60 else f"the last vowel is not said ({r['end']:.2f})"
    return "; ".join([f"the {b} of {w!r} is missing" for w, b in r["cut"]] + ([x] if (x := front(r["text"], r["heard"], r.get("hz"))) else []) + [f"{w!r} is lisped, like in Spain" for w in r.get("lisp", [])] + [f"the silent u of {w!r} is said" for w in dict.fromkeys([w for w, _ in silent_u(r["text"], r["heard"])] + r.get("u", []))] + [f"the {l!r} of {w!r} is said like {h!r}" for w, l, h in r.get("odd", [])])
def due(r, f, t):
    """must it be listened to (again)? never heard, other bytes, another text, or heard before a rule was made that finds it doubtful"""
    return not r or r["sha"] != sha(f) or r["text"] != t or (r.get("rules", 1) < RULES and doubt(t, r["heard"]))
def report():
    """(clips never listened to, [(file, text, fault)]) for voice-check.py"""
    E, K = expected(), known(); new = [f for f in E if due(K.get(f), f, E[f])]
    return new, [(f, E[f], fault(K[f])) for f in E if f not in new and fault(K[f])]
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("do", choices=["measure", "join", "judge"]); ap.add_argument("--part", default="0/1"); ap.add_argument("--threads", type=int, default=1); ap.add_argument("--all", action="store_true"); a = ap.parse_args()
    if a.do == "measure":
        k, n = map(int, a.part.split("/")); E, K = expected(), known(); todo = [f for f in E if due(K.get(f), f, E[f])][k::n]
        import torch; torch.set_num_threads(a.threads)
        from sounds import Ear, clipped, second
        ear = Ear(); p = os.path.join(H, f"heard.part-{k}.jsonl"); had = {f: r for f, r in known(p).items() if f in E and not due(r, f, E[f])}
        with open(p, "a") as o:
            for i, f in enumerate(todo):
                if f in had: continue
                x = ear.hear(os.path.join(CL, f)); t = E[f]; plain = not re.search(r"\d|[A-Z]{2,}|…", t)
                r = {"file": f, "text": t, "sha": sha(f), "heard": x, "end": ear.ending(t), "cut": clipped(t, x) if plain else [], "rules": RULES}
                if fault(r): x = ear.hear(os.path.join(CL, f), .4); r.update(heard=x, end=ear.ending(t), cut=clipped(t, x) if plain else [], quiet=1)   # a second hearing, with quiet around it, before anything is called wrong
                if "is not said (heard" in front(t, r["heard"]): r["hz"] = second(os.path.join(CL, f))   # the ear writes i for a short e: the resonance decides
                l = [w for c, w, _ in faults(t, r["heard"]) if c == "s"]
                if l and ear.lisps(os.path.join(CL, f)): r["lisp"] = l   # a real one: the air is as weak as in an f
                if u := ear.says_u(t, x): r["u"] = u
                if q := ear.odd(os.path.join(CL, f), t, x): r["odd"] = q
                o.write(json.dumps(r, ensure_ascii=False) + "\n"); o.flush()
                if i % 200 == 0: print(k, i, len(todo), flush=True)
        print("done", k, len(todo), flush=True)
    elif a.do == "join":
        E, K = expected(), known()
        for p in glob.glob(os.path.join(H, "heard.part-*.jsonl")): K.update({f: r for f, r in known(p).items() if f in E and not due(r, f, E[f])})   # never the row of a take that has been replaced since
        left = [f for f in E if due(K.get(f), f, E[f])]
        if left: print(f"NOT COMPLETE: {len(left)} of {len(E)} clips were never listened to, first {left[:3]}"); sys.exit(1)
        with open(OUT, "w") as o:
            for f in E: o.write(json.dumps(K[f], ensure_ascii=False) + "\n")
        for p in glob.glob(os.path.join(H, "heard.part-*.jsonl")): os.remove(p)
        print(f"{len(E)} of {len(E)} clips listened to")
    else:
        new, bad = report(); print(f"{len(new)} never listened to, {len(bad)} with a swallowed end or beginning")
        for f, t, why in bad if a.all else bad[:40]: print(f"  {t[:60]!r}: {why[:120]}")
