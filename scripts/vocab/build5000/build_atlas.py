#!/usr/bin/env python3
"""Packs the word pictures into small sprite sheets in the order in which a stop teaches its words: a game that shows three words then fetches 100 kB, not a megabyte
(public/pictos/s<sheet>.webp, 3 columns: our own paintings 12 to a sheet of 192 px cells, sheet 1000 + 100 * station + part; ARASAAC pictograms 24 to a sheet of 96 px cells, sheet 10 * station + part)
and writes src/quest/data/pictos-atlas.json {wordId: [station, index]}. Raw 160 px files live in data-src/pictos-raw (not shipped: the host caps file counts).
Credit: ARASAAC (CC BY-NC-SA 4.0), see public/pictos/LICENSE.txt."""
import json, os, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
RAW = f"{ROOT}/data-src/pictos-raw"; OUT = f"{ROOT}/public/pictos"
words = json.load(open(f"{ROOT}/src/quest/data/vocab5000.json"))
pmap = json.load(open(f"{RAW}/map.json"))
OV = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pic_overrides.json")))  # hand-picked fixes: word id -> pictogram id (beat the emoji)
pmap.update(OV)
DENY = {l.strip() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pic_deny.txt"), encoding="utf8") if l.strip()}  # pictures judged wrong on review: the word shows no picture rather than a misleading one
CELL = 96
by = {}
for w in words:
    if (w.get("emoji") and w["id"] not in OV) or w["id"] not in pmap or (w["es"] in DENY and w["id"] not in OV): continue
    if not os.path.exists(f"{RAW}/{pmap[w['id']]}.webp"): continue
    by.setdefault(w["station"], []).append(w["id"])
atlas = {}
def pack(sheet, ids, cell, pad, q):
    # Keep sheet numbers and row-major cell indices stable, including partial sheets.
    C = 576 // cell
    img = Image.new("RGBA", (576, 4 * cell))
    for i, wid in enumerate(ids):
        im = Image.open(f"{RAW}/{pmap[wid]}.webp").convert("RGBA"); im.thumbnail((cell - pad, cell - pad), Image.LANCZOS)
        img.paste(im, ((i % C) * cell + (cell - im.width) // 2, (i // C) * cell + (cell - im.height) // 2), im); atlas[wid] = [sheet, i]
    img.save(f"{OUT}/s{sheet}.webp", "WEBP", quality=q, method=4)
for f in os.listdir(OUT):
    if f.startswith("s") and f.endswith(".webp") and int(f[1:-5]) < 5200: os.remove(f"{OUT}/{f}")  # preserve the separate order sheets
OWN = lambda wid: str(pmap[wid]).startswith("own_")  # our own paintings (scripts/pics), sharp on a phone
for st, ids in by.items():
    old, own = [w for w in ids if not OWN(w)], [w for w in ids if OWN(w)]
    assert len(old) <= 240 and len(own) <= 1200
    for k in range(0, len(old), 24): pack(10 * st + k // 24, old[k:k + 24], CELL, 4, 82)
    for k in range(0, len(own), 12): pack(1000 + 100 * st + k // 12, own[k:k + 12], 192, 4, 88)
json.dump(atlas, open(f"{ROOT}/src/quest/data/pictos-atlas.json", "w"), separators=(",", ":"))
print(len(atlas), "pictures,", sum(v[0] >= 1000 for v in atlas.values()), "of them our own paintings")
