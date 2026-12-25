#!/usr/bin/env python3
"""Packs the ARASAAC pictograms into one small sprite sheet per station (public/pictos/s<station>.webp, 12 columns of 96 px cells)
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
C, CELL = 12, 96
by = {}
for w in words:
    if (w.get("emoji") and w["id"] not in OV) or w["id"] not in pmap or (w["es"] in DENY and w["id"] not in OV): continue
    if not os.path.exists(f"{RAW}/{pmap[w['id']]}.webp"): continue
    by.setdefault(w["station"], []).append(w["id"])
atlas = {}
def pack(sheet, ids, cell, pad, q):
    img = Image.new("RGBA", (C * cell, (len(ids) + C - 1) // C * cell), (0, 0, 0, 0))
    for i, wid in enumerate(ids):
        im = Image.open(f"{RAW}/{pmap[wid]}.webp").convert("RGBA"); im.thumbnail((cell - pad, cell - pad), Image.LANCZOS)
        img.paste(im, ((i % C) * cell + (cell - im.width) // 2, (i // C) * cell + (cell - im.height) // 2), im); atlas[wid] = [sheet, i]
    img.save(f"{OUT}/s{sheet}.webp", "WEBP", quality=q, method=4)
for f in os.listdir(OUT):
    if f.startswith("s") and f.endswith(".webp"): os.remove(f"{OUT}/{f}")  # every sheet is made again below
OWN = lambda wid: str(pmap[wid]).startswith("own_")  # our own paintings (scripts/pics): sheet 100 + station, 192 px cells, sharp on a phone
for st, ids in by.items():
    old, own = [w for w in ids if not OWN(w)], [w for w in ids if OWN(w)]
    if old: pack(st, old, CELL, 4, 82)
    if own: pack(100 + st, own, 192, 4, 88)
json.dump(atlas, open(f"{ROOT}/src/quest/data/pictos-atlas.json", "w"), separators=(",", ":"))
print(len(atlas), "pictures,", sum(v[0] >= 100 for v in atlas.values()), "of them our own paintings")
