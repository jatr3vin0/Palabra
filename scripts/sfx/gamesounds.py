#!/usr/bin/env python3
"""Which recordings each of the 55 games can play → src/quest/data/gamesounds.json {game: ["gong", ...]}. Read from the games' own code, like gameart.py.
engine.ts opens them when the game begins, so that a boom, a gong or a gate that sounds only once is heard the very first time too (the night worker found it silent in 30 games).
   python3 scripts/sfx/gamesounds.py   (after new sounds or a changed game)      --check: fails when the file is old"""
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); G = f"{R}/src/quest/games/"; D = f"{R}/src/quest/data/"; ALL = json.load(open(D + "sfx.json"))
ALIAS = {"crash": ["thud"], "celebrate": ["sparkle"], "forge": ["anvil"], "roar": ["ogre", "growl"]}  # engine.ts, BIG
def names(src):  # every name of a recording in quotes: the games call them through many small helpers of their own (cue, ring, hit), and a picture with the same name only opens one sound too many
    got = set(re.findall(r'["\']([a-z][a-z0-9]+)["\']', src))
    return sorted({n for g in got for n in ALIAS.get(g, [g]) if n in ALL})
SRC = {f[:-3]: open(G + f, encoding="utf8").read() for f in os.listdir(G) if f.endswith(".ts")}; uses = lambda s: set(re.findall(r'from "\./([a-zA-Z0-9]+)"', s))
def helpers(s, seen):
    r = ""
    for m in sorted(uses(s) - seen - {"index"}):
        seen.add(m)
        if m in SRC and not re.search(r'^\s+id: "', SRC[m], re.M): r += SRC[m] + helpers(SRC[m], seen)
    return r
out = {}
for f in sorted(SRC):
    s = SRC[f]
    for g in re.findall(r'^\s+id: "([a-z]+)",', s, re.M): out[g] = names(s + helpers(s, set()))
text = json.dumps(out, separators=(",", ":")); P = D + "gamesounds.json"
if "--check" in sys.argv: sys.exit(0 if os.path.exists(P) and open(P).read() == text else "gamesounds.json is old: python3 scripts/sfx/gamesounds.py")
open(P, "w").write(text); n = [len(v) for v in out.values()]
pre = set(re.findall(r'"([a-z0-9]+)"', re.search(r'preload\(\[\.\.\.Object\.values\(kit\)(.*?)\] as', open(f"{R}/src/quest/engine.ts").read()).group(1))); kits = open(G + "soundkits.ts").read()
cold = {g: [x for x in v if x not in pre] for g, v in out.items()}
print(len(out), "games", min(n), "to", max(n), "sounds; not in the general list:", {g: len(v) for g, v in cold.items()})
