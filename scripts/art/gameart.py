#!/usr/bin/env python3
"""Which paintings and which people each of the 55 games can show → src/quest/data/gameart.json {game: ["art/x", "cast/y"]}. Read from the games' own code: every name in quotes, and `name${...}` = all names that begin so.
engine.ts fetches them quietly as soon as the game has started, so that a boss or a later world never has to wait.   python3 scripts/art/gameart.py   (after new art or a changed game)"""
import json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); G = f"{R}/src/quest/games/"; D = f"{R}/src/quest/data/"; ART, CAST = (json.load(open(D + f)) for f in ("art.json", "cast.json")); out = {}
def names(src):
    src = re.sub(r'\b(?:sound|play|playNote|sfx|fx|preload)\(\s*"[a-z0-9-]+"', '', src)  # the name of a sound is not a picture
    got = set(re.findall(r'"([a-z][a-z0-9-]+)"', src)); r = [f"art/{n}" for n in sorted(got) if n in ART and not n.startswith("icon-")] + [f"cast/{n}" for n in sorted(got) if n in CAST]
    for p in set(re.findall(r'`([a-z][a-z0-9-]*)\$\{', src)): r += [f"art/{n}" for n in ART if n.startswith(p)] + [f"cast/{n}" for n in CAST if n.startswith(p)]
    return r
SRC = {f[:-3]: open(G + f, encoding="utf8").read() for f in os.listdir(G) if f.endswith(".ts")}; uses = lambda s: set(re.findall(r'from "\./([a-zA-Z0-9]+)"', s)); many = {m for m in SRC if sum(m in uses(s) for k, s in SRC.items() if k != "index") > 5} | {"index", "review", "field", "paint"}
def helpers(s, seen=()):  # the modules that belong to this game alone (its drawing often lives there)
    r = ""
    for m in uses(s) - many - set(seen):
        if m in SRC and not re.search(r'^\s+id: "', SRC[m], re.M): r += SRC[m] + helpers(SRC[m], (*seen, m))
    return r
for f in sorted(os.listdir(G)):
    if not f.endswith(".ts"): continue
    s = open(G + f, encoding="utf8").read(); marks = [(m.start(), m.group(1)) for m in re.finditer(r'^\s+id: "([a-z]+)",', s, re.M)]
    for i, (at, g) in enumerate(marks):
        body = s if len(marks) == 1 else s[at:marks[i + 1][0] if i + 1 < len(marks) else len(s)]
        if len(marks) > 1: body = s if len(names(s)) <= 30 else s[:marks[0][0]] + body
        out[g] = list(dict.fromkeys(names(body + helpers(body if len(marks) > 1 else s))))
board_games = re.findall(r'^  ([a-z]+): \[', open(G + 'relief.ts').read(), re.M)
assert len(board_games) == 24, 'Check the board artwork manifest'
for game in board_games:
    if "art/board-cast-v1" not in out[game]: out[game].append("art/board-cast-v1")
json.dump(out, open(D + "gameart.json", "w"), separators=(",", ":")); print(len(out), "games;", sorted(((len(v), k) for k, v in out.items()), reverse=True)[:8], "without:", [k for k, v in out.items() if not v])
