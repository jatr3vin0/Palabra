#!/usr/bin/env python3
"""docs/FINAL-ASSETS.md from the register (python3 scripts/final/register.py first): what is still open in pictures and recordings, first the words a beginner meets first."""
import collections, csv, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")); D = "docs/final-review/"
tsv = lambda p: list(csv.DictReader(open(p, encoding="utf8"), delimiter="\t", quoting=csv.QUOTE_NONE))
R = tsv(D + "register.tsv"); W = {w["id"].replace(" ", "_"): w for w in json.load(open("src/quest/data/vocab5000.json"))}; A = {}
import unicodedata; fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").replace(" ", "_").lower()
W = {fold(k): w for k, w in W.items()}; order = {l: i for i, l in enumerate(["A0", "A1", "A2", "B1", "B2", "C1", "C2"])}
open_ = [r for r in R if r["verdict"] == "OUTSTANDING ASSET"]; bad = [r for r in R if r["verdict"] in ("STILL BROKEN", "PARTIALLY FIXED", "UNVERIFIED") and r["underlying problem"].split(":")[0] in ("pic", "clip")]
mine = [r for r in R if r["underlying problem"].startswith("pic:") and r["verdict"] == "FIXED DURING FINAL REVIEW"]
rec = tsv(D + "recordings.tsv") if os.path.exists(D + "recordings.tsv") else []; c = collections.Counter(r["verdict"] for r in rec)
lv = lambda r: (W.get(r["underlying problem"][4:]) or {}).get("band", "")
MADE = tsv(D + "remade.tsv"); k = "what was wrong with the old one"
o = ["# OPEN PICTURES AND RECORDINGS", "", "Made by `python3 scripts/final/assets.py` from `docs/final-review/register.tsv`. Do not edit by hand.", "",
     f"- False pictures still in the game: **{len([r for r in bad if r['underlying problem'].startswith('pic:')])}**", f"- Pictures that show their word but could be clearer (a wish list, no child learns anything false from them): **{len(open_)}**",
     f"- Recordings with a fault still in the game: **{len([r for r in bad if r['underlying problem'].startswith('clip:')])}**", f"- Recordings with a real fault, repaired in this review: **{c['FIXED DURING FINAL REVIEW']}** (each heard again after the repair). Counting everything that was made again since the workers' game: {len(MADE)}, of which {sum(not m[k].startswith(('right after', 'no fault', 'not known')) for m in MADE)} were really defective (`docs/FINAL-REVIEW.md`, section 4)", "",
     "## The docena", "", "The owner's own painting (`docs/pictures-waiting/docena.png` on `palabra-rebuild`) is the source picture now: `data-src/pictos-raw/own_docena.webp`. Worker 1's drawn replacement in `src/quest/pictureLayouts.ts` was taken out, or it would have covered it. Checked on the finished card: two rows of six, twelve eggs counted; the neighbours in the same picture sheet are unchanged; a phone with the old game gets the new sheet (`scripts/pwa/sw.js`).", "",
     "## Pictures painted again or exchanged in this review", ""] + [f"- {re.sub(r'^Picture of ', '', r['finding'])}: {r['proof']}" if r["id"].startswith("W1") else f"- {r['finding']}: {r['proof']}" for r in mine]
if bad: o += ["", "## Still at fault", ""] + [f"- {r['id']} {r['finding']} ({r['verdict']}): {r['proof']}" for r in bad]
o += ["", "## How to install a new picture", "", "1. Put it as `data-src/pictos-raw/own_<word>.webp` (512 x 512, white or clear ground).", "2. `python3 scripts/vocab/build5000/build_atlas.py`, then `lookalikes.py`, then `python3 scripts/inspect/road-fingerprints.py`.",
      "3. Look at the finished card and write the word into `scripts/pics/looked.tsv` (`python3 scripts/pics/looked.py`). Without that line the check counts it as not done: a changed picture is not yet a right one.", "",
      "## Wish list: could be clearer", "", "| Word | Level | A child without the word could take it for | Clearer would be |", "|---|---|---|---|"]
for r in sorted(open_, key=lambda r: (order.get(lv(r), 9), r["id"])):
    m = re.match(r'Picture of "(.*?)": taken for "(.*?)"; wanted: (.*)', r["finding"]); o.append(f"| {m[1]} | {lv(r)} | {m[2]} | {m[3]} |")
open("docs/FINAL-ASSETS.md", "w", encoding="utf8").write("\n".join(o) + "\n"); print("\n".join(o[4:9])); print(collections.Counter(lv(r) for r in open_))
