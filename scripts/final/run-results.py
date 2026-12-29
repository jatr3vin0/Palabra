#!/usr/bin/env python3
"""The result of a complete run on GitHub, one line per check -> docs/final-review/final-run.tsv
  python3 scripts/final/run-results.py <log of part 1> <log of part 2> ...
Only what the runner itself printed: "ok <check> 12 s 24 of 24 cases" or FAIL / INCOMPLETE / REVIEW / BLOCKED / TIMEOUT. A check done twice (a second time alone) keeps its last line."""
import re, sys
out = {}
for p in sys.argv[1:]:
    t = open(p, encoding="utf8", errors="replace").read(); v = re.search(r"Z version (\w+)", t); commit = v.group(1) if v else "?"
    for m in re.finditer(r"Z (ok|FAIL|INCOMPLETE|REVIEW|BLOCKED|TIMEOUT) +(\S+) +(?:(\d+) s|same version, checked (\S+)) *(?:(\d+ (?:of \d+ )?cases))?", t): out[m[2]] = (m[1], m[3] or "same version, " + m[4], m[5] or "", commit)
with open("docs/final-review/final-run.tsv", "w", encoding="utf8") as o:
    o.write("check\tresult\tseconds\tcases\tcommit\n"); [o.write("\t".join((k, *v)) + "\n") for k, v in sorted(out.items())]
n = [v[0] for v in out.values()]; print(len(n), "checks,", n.count("ok"), "ok;", {k: n.count(k) for k in set(n) if k != "ok"})
