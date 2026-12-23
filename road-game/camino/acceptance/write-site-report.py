"""Render the verified release summary for the existing El Camino Site."""
import csv
import html
import json
import sys
from collections import Counter
from pathlib import Path

authority = Path(__file__).resolve().parent
catalog = Path(sys.argv[1])
destination = Path(sys.argv[2])
batch = json.loads(catalog.read_text())
assert batch["totals"]["passed"] == 40 and batch["totals"]["words"] == 976
with (authority / "ledger.csv").open(newline="") as stream:
    rows = list(csv.DictReader(stream))
passed = [row for row in rows if row["final result"].startswith("PASS")]
assert len(rows) == len(passed) == 400
counts = Counter(int(row["ID"].split(".")[0]) for row in passed)
escape = html.escape
table = []
for game in batch["summary"]:
    i = game["game"]
    title = escape(game["name"])
    table.append(
        f'<tr><td><a href="Camino.html?nivel={i-1}">{i:02} · {title}</a></td>'
        f'<td>{counts[i]}/10</td><td>{game["words"]}</td><td>Passed</td></tr>'
    )
build = batch["build"][:8]
head = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>El Camino · Browser verification</title>
<style>
*{box-sizing:border-box}
body{margin:auto;padding:clamp(20px,4vw,64px);max-width:1020px;background:#11272d;color:#f4efe4;font:16px/1.5 system-ui,sans-serif}
a{color:#ffd68a;text-underline-offset:.2em}a:focus-visible{outline:2px solid #f4efe4;outline-offset:4px}
h1{font:clamp(36px,7vw,65px)/1.05 Georgia,serif;margin:1rem 0}
h2{font:31px Georgia,serif;margin-top:1.9rem}
p{max-width:66ch}code{color:#aedbd0}.counts{display:flex;gap:.5em 1.25em;flex-wrap:wrap;padding:0;list-style:none}
.counts strong{color:#c7f0d6}.table{overflow:auto;margin-top:1.1em}
table{width:100%;border-collapse:collapse;text-align:left;min-width:420px}
th,td{padding:.62em .8em;border-bottom:1px solid #456369}
thead{background:#24434a}td:first-child{width:62%}
aside{border:1px solid #698485;background:#17353d;padding:0 .9em;border-radius:10px}
</style></head><body>
<nav aria-label="El Camino"><a href="index.html">All 40 games</a></nav>
<main><h1>Browser verification</h1>
<ul class="counts"><li><strong>400/400</strong> historical changes</li><li><strong>40/40</strong> games</li><li><strong>976</strong> Spanish words</li></ul>
<p>The browser audit exercised the individual mechanics, then verified the catalog playthroughs and fresh touch and equipment checks.</p>
<aside><p><strong>Pending iPhone device test.</strong> Speaker playback and physical touch still need to be checked on an iPhone in Safari.</p></aside>
<p><a href="upgrades.csv">Download all 400 checks</a></p>
'''
foot = '</tbody></table></div></main></body></html>\n'
destination.write_text(head+f'<h2>Games</h2><p>Release <code>{build}</code></p>'
    '<div class="table"><table><thead><tr><th>Game</th><th>Upgrades</th><th>Words</th><th>Regression</th></tr></thead><tbody>'
    +"\n".join(table)+foot)
