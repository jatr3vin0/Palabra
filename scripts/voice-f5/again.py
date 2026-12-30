#!/usr/bin/env python3
"""Recordings to be made AGAIN (they exist, but something is wrong with them), and the choice between the old take and the new one.
  python3 scripts/voice-f5/again.py list <batch.json> [more.txt]      every clip listen.py finds at fault + the lines of more.txt (one per line: heard wrong by a person) -> a batch for f5_clips.py
  python  scripts/voice-f5/again.py choose <outfolder> [more.txt] [--install]   (F5 venv) listens to the old and the new take of every line and keeps the better one: a new take replaces a good recording only if it is
                                                                      clean and at least as close to the text. Writes <outfolder>/choice.tsv; with --install it puts the new ones in (same name) and marks them for listen.py"""
import glob, json, os, re, shutil, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); CL = os.path.join(H, "../../public/voice-clips"); import listen
lines = lambda p: [l.rstrip("\n") for l in open(p, encoding="utf8") if l.strip() and l[0] != "#"] if p else []
E = listen.expected(); M = json.load(open(os.path.join(CL, "manifest.json")))["clips"]; more = next((a for a in sys.argv[3:] if a.endswith(".txt")), None)
if sys.argv[1] == "list":
    new, bad = listen.report(); want = {t for _, t, _ in bad} | set(lines(more)); out = {}
    for v, d in M.items():
        for t, f in d.items():
            if t in want: out.setdefault(v, {})[t] = f
    lost = want - {t for d in out.values() for t in d}; json.dump({"clips": out}, open(sys.argv[2], "w"), ensure_ascii=False, indent=0); print(len(new), "never listened to;", len(bad), "at fault;", {v: len(d) for v, d in out.items()}, "to record again;", "not in the manifest: " + "; ".join(lost) if lost else "")
else:
    from sounds import Ear, _match, clipped, faults, front, second
    ear = Ear(); D = sys.argv[2]; rows = []
    def judge(p, t):
        x = ear.hear(p); x = x or ""; e = ear.ending(t); f0 = [f"silent u in {w}" for w in ear.says_u(t, x)] + [f"{w}: {l} said as {h}" for w, l, h in ear.odd(p, t, x)]; Ex, words, got = _match(t, x); near = len(got) / max(1, len(Ex)); extra = max(0, len(x.split()) - len(got))
        f = ear.swallowed(t, x) if not re.search(r"\d|…", t) else ("" if e is None or e >= .5 else "last vowel"); f2 = [f"{w} {l}={h}" for l, w, h in faults(t, x) if l != "s" or ear.lisps(p)]; f3 = front(t, x) and front(t, ear.hear(p, .4), second(p)); return x, ("; ".join(([f] if f else []) + f0 + f2 + ([f3] if f3 else []))), round(near, 3), extra
    found = {}
    for p in sorted(glob.glob(os.path.join(D, "results*.jsonl"))): # one per computer that recorded; a good take is never pushed aside by a failed one
        for l in map(json.loads, open(p, encoding="utf8")):
            if l["ok"] or l["file"] not in found: found[l["file"]] = l
    for l in found.values():
        t, f = l["text"], l["file"]; n = os.path.join(D, f); o = os.path.join(CL, f); a = judge(o, t) if os.path.exists(o) else ("", "none", 0, 99)
        if not l["ok"] or not os.path.exists(n): rows.append([t, f, "OLD STAYS", "no good take: " + str(l["heard"])[:120], a[0], "", a[1]]); continue
        b = judge(n, t); take = not b[1] and (bool(a[1]) or (b[2] >= a[2] and b[3] <= a[3])); rows.append([t, f, "NEW" if take else "OLD STAYS", f"matched {a[2]} -> {b[2]}, extra sounds {a[3]} -> {b[3]}; new: {b[1] or 'clean'}", a[0], b[0], a[1]])
        if take and "--install" in sys.argv: shutil.copyfile(n, o)
    with open(os.path.join(D, "choice.tsv"), "w", encoding="utf8") as h: h.write("text\tfile\tchoice\twhy\told heard\tnew heard\told fault\n" + "\n".join("\t".join(map(str, r)) for r in rows) + "\n")
    print(sum(r[2] == "NEW" for r in rows), "new takes are better,", sum(r[2] != "NEW" for r in rows), "old ones stay")
