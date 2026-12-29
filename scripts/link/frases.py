#!/usr/bin/env python3
"""scripts/link/frases.txt -> src/quest/data/frases-help.json: what a piece of a sentence means IN this sentence (SentenceCard of "Arma la Frase"). Fails when a sentence is no longer in the game or is cut in another way."""
import json, os, re, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); os.chdir(R); out = {}; bad = []
k = lambda t: re.sub(r"[^\w ]", "", t.lower()).strip()
for l in open("scripts/link/frases.txt", encoding="utf8"):
    if l[0] == "#" or not l.strip(): continue
    line, *ps = [x.strip() for x in l.split(" | ")]; out.setdefault(line, {}).update({k(a): ([b.partition("@")[0].strip(), "" if b.partition("@")[2].strip() == "-" else b.partition("@")[2].strip()] if "@" in b else b.strip()) for a, b in (p.split("=", 1) for p in ps)})
json.dump(out, open("src/quest/data/frases-help.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
names = {n for ps in out.values() for v in ps.values() if isinstance(v, list) for n in [v[1]] if n}
js = 'import {pieces} from "./src/quest/gloss"; const L=JSON.parse(await Bun.stdin.text()); console.log(JSON.stringify(L.map((l) => pieces(l).map((p) => p.es))))'
cut = json.loads(subprocess.run(["bun", "-e", js], input=json.dumps(list(out)), capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
for (line, ps), have in zip(out.items(), cut):
    gone = [p for p in ps if p not in [k(h) for h in have]]
    if gone: bad.append(f"{line} has no piece {gone}: {have}")
js2 = 'import {SPELLED} from "./src/quest/words"; console.log(JSON.stringify(JSON.parse(await Bun.stdin.text()).filter((w) => !SPELLED.get(w)?.emoji)))'
bad += ["no picture for " + w for w in json.loads(subprocess.run(["bun", "-e", js2], input=json.dumps(sorted(names)), capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])]
print(len(out), "sentences,", sum(map(len, out.values())), "pieces;", "all there" if not bad else "WRONG:\n" + "\n".join(bad)); sys.exit(bool(bad))
