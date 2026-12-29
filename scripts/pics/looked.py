#!/usr/bin/env python3
"""WHO HAS LOOKED AT THIS PICTURE?  scripts/pics/looked.tsv: word id, fingerprint of the very painting that was looked at, day, what is to be seen.
  python3 scripts/pics/looked.py add <id> [<id> ...] --seen "12 eggs, two rows of six"     after looking at it, large, next to its word
  python3 scripts/pics/looked.py open <id> [<id> ...]                                       which of these nobody has looked at since they were painted
A picture that is painted again loses its line by itself: the fingerprint no longer fits. (Dec 2026: "docena" was painted again with 8 eggs and counted as repaired, because the check only asked whether it had been
changed. The owner found it. So: "changed" is never "right"; somebody has to look. And a picture that shows an amount is built by copying, never by asking the painter to count.)"""
import hashlib, json, os, sys, time
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, "../.."); RAW = os.path.join(R, "data-src/pictos-raw"); T = os.path.join(H, "looked.tsv")
_m = json.load(open(f"{RAW}/map.json")); _m.update(json.load(open(f"{R}/scripts/vocab/build5000/pic_overrides.json")))
def print_of(i):
    p = f"{RAW}/{_m.get(i, 'own_' + i)}.webp"; return hashlib.sha1(open(p, "rb").read()).hexdigest()[:12] if os.path.exists(p) else ""
def table(): return {l.split("\t")[0]: l.rstrip("\n").split("\t") for l in open(T, encoding="utf8")} if os.path.exists(T) else {}
def looked(i, t=None): r = (table() if t is None else t).get(i); return bool(r) and r[1] == print_of(i)
if __name__ == "__main__":
    a = sys.argv[1:]; seen = a[a.index("--seen") + 1] if "--seen" in a else ""; ids = a[1:a.index("--seen")] if "--seen" in a else a[1:]; t = table()
    if a[0] == "add":
        assert seen, "say what is to be seen"
        for i in ids: assert print_of(i), f"no painting: {i}"; t[i] = [i, print_of(i), time.strftime("%Y-%m-%d"), seen]
        open(T, "w", encoding="utf8").write("".join("\t".join(t[k]) + "\n" for k in sorted(t))); print(len(ids), "written,", len(t), "in the list")
    else:
        o = [i for i in ids if not looked(i, t)]; print(len(o), "nobody has looked at:", " ".join(o))
