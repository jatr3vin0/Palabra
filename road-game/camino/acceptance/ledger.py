"""Validate the original source and initialize an acceptance ledger once."""
import csv
import hashlib
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ORIGINAL = HERE.parents[2] / "shared/downloads/Historical-upgrades.txt"
ARCHIVED = HERE.parent / "history/source.txt"
DEST = HERE / "ledger.csv"
FIELDS = ["ID", "game", "suggestion", "reference", "checklist", "initial result",
          "fix", "final result", "evidence"]
original = ORIGINAL.read_bytes()
assert original == ARCHIVED.read_bytes(), "Original and archived suggestions differ"
source = original.decode("utf-8")
games = list(re.finditer(r"^(\d\d) · (.+)\nReference · (.+)$", source, re.M))
assert [int(m[1]) for m in games] == list(range(1, 41)), "Incorrect game count or IDs"
criteria = {}
for document in sorted(HERE.glob("*-criteria.json")):
    criteria.update(json.loads(document.read_text()))
rows = []
for index, game in enumerate(games):
    stop = games[index + 1].start() if index < 39 else len(source)
    block = source[game.end():stop]
    items = list(re.finditer(r"^([1-9]|10)\. (.+)$", block, re.M))
    assert [int(m[1]) for m in items] == list(range(1, 11)), game[2]
    for i, item in enumerate(items):
        end = items[i + 1].start() if i < 9 else len(block)
        details = block[item.end():end].strip()
        assert details and all(line.startswith("   ") for line in block[item.end():end].splitlines() if line.strip())
        identifier = f"{game[1]}.{int(item[1]):02}"
        checks = criteria.get(identifier, [])
        rows.append(dict(zip(FIELDS, [
            identifier, game[2], f"{item[2]}\n{details}", game[3],
            "\n".join(f"{j}. {check}" for j, check in enumerate(checks, 1)),
            "UNTESTED", "", "OPEN", ""
        ])))
assert len(rows) == len({row["ID"] for row in rows}) == 400
if DEST.exists():
    with DEST.open(newline="") as file:
        existing = list(csv.DictReader(file))
    assert [(r["ID"], r["game"], r["suggestion"]) for r in existing] == [
        (r["ID"], r["game"], r["suggestion"]) for r in rows]
    for row, expected in zip(existing, rows):
        if not row["checklist"]:
            row["checklist"] = expected["checklist"]
        elif expected["checklist"]:
            assert row["checklist"] == expected["checklist"], row["ID"]
    temporary = DEST.with_suffix(".tmp")
    with temporary.open("w", newline="") as file:
        writer = csv.DictWriter(file, FIELDS)
        writer.writeheader()
        writer.writerows(existing)
    temporary.replace(DEST)
else:
    with DEST.open("x", newline="") as file:
        writer = csv.DictWriter(file, FIELDS)
        writer.writeheader()
        writer.writerows(rows)
print(f"Validated {len(rows)} original suggestions across {len(games)} games.")
print(f"SHA-256 {hashlib.sha256(original).hexdigest()}")
