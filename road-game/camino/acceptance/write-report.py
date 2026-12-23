"""Write the catalog report from recorded acceptance results."""
import csv
import html
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent
with (ROOT / "ledger.csv").open(newline="") as stream:
    rows = list(csv.DictReader(stream))
groups = defaultdict(list)
for row in rows:
    groups[row["ID"].split(".")[0]].append(row)

summaries = sorted((ROOT / "evidence").glob("final-*/summary.json"), key=lambda f: f.stat().st_mtime)
regression = json.loads(summaries[-1].read_text()) if summaries else {}
totals = regression.get("totals", {"passed": 0, "playback": 0, "touch": 0, "words": 0})
regression_games = {r["game"]:r for r in regression.get("summary",[])}
build = regression.get("build", "unrecorded")
passes = sum(row["final result"].startswith("PASS") for row in rows)
opens = len(rows) - passes

def pipe(value):
    return value.replace("|", "\\|").replace("\n", "<br>")

def evidence(value):
    def link(match):
        ref = match[0]
        return f"[{Path(ref).name}]({ref})" if (ROOT / ref).is_file() else ref
    return re.sub(r"evidence/[A-Za-z0-9_.-]+\.(?:json|png|txt)", link, value)

lines = [
    "# El Camino browser acceptance report",
    "",
    f"Build `{build}`",
    "",
    f"{passes} of {len(rows)} historical suggestions passed. {opens} remain open.",
    "",
    f"The final catalog regression passed for {totals['passed']} of 40 games. "
    f"Full browser replay verified {totals['words']} of 976 Spanish word interactions across {totals['playback']} games. "
    f"Touch input and equipment loading were confirmed in {totals['touch']} games.",
    "",
    "The feature checks used ordinary browser gameplay. The catalog regression paired the built-in browser playthrough with fresh touch and equipment checks. "
    "The initial column preserves the browser observations from the original build. An unverified original behavior is recorded as such.",
    "",
    "[Full tracking ledger](ledger.csv) · [Resume notes](RESUME.md)",
    ""
]
if summaries:
    folder=summaries[-1].parent.relative_to(ROOT)
    lines.extend([f"[Per-game final regression evidence]({folder}/summary.json)", ""])
    if (ROOT/folder/"recording-equivalence.json").is_file():
        lines.extend([
            "The catalog run found that Game 1’s recorded inputs predated the corrected laundry route. "
            "The refreshed recording passed in the browser. The application and the Game 2–40 recordings are byte-identical across that release change.",
            "",
            f"[Recording change comparison]({folder}/recording-equivalence.json)",
            "",
        ])
    if (ROOT/folder/"controller-armor-catalog.txt").is_file():
        lines.extend([f"[Supplemental equipped controller checks]({folder}/controller-armor-catalog.txt)", ""])
for number, entries in groups.items():
    title=entries[0]["game"]
    final=regression_games.get(int(number), {})
    status="PASS" if final.get("passed") else "PENDING"
    lines.extend([f"## {number} · {title}", "", f"Final-build regression **{status}**.", ""])
    if summaries and final.get("file"):
        path=summaries[-1].parent.relative_to(ROOT)/final["file"]
        lines.extend([f"[Final browser record]({path})", ""])
    lines.extend(["| ID and suggestion | Initial observation | Change | Browser result and evidence |", "|---|---|---|---|"])
    for row in entries:
        title=row["suggestion"].splitlines()[0]
        result=pipe(row["final result"])
        lines.append(f"| {row['ID']} · {pipe(title)} | {pipe(row['initial result'])} | {pipe(row['fix'])} | {result} {pipe(evidence(row['evidence']))} |")
    lines.append("")
lines.extend([
    "## iPhone status",
    "",
    "**PENDING DEVICE TEST** for physical speaker playback and physical touch.",
    "",
    "1. Open the release in Safari on an iPhone. Turn up media volume, leave ♪ enabled, and tap a Spanish prompt. Listen for the complete cue. Toggle ♪ off and on and repeat.",
    "2. In Game 1, hold Run with one thumb and slide left and right. Tap Jump and Slide with the other thumb. Lift both thumbs to confirm movement stops.",
    "3. Pause and resume, rotate the screen, and leave Safari and return. Confirm the controls are reachable and no input stays held.",
    "4. In Game 2, follow a spoken direction and try the feeding action. In Game 40, steer into a spoken staircase fork by touch. Note the iPhone model, iOS version, game, and cue or action for any issue.",
    "",
    f"**Totals** · {passes} passed · {opens} open · {totals['passed']}/40 catalog regressions passed · 2 pending device verification areas.",
    ""
])
(ROOT / "REPORT.md").write_text("\n".join(lines))
