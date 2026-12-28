"""Run from the repository root after building the word, emoji and sign sheets."""
import base64
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

DATA = Path("src/quest/data")
def read(name):
    return json.loads((DATA / (name + ".json")).read_text())

words = {w["id"]: w["es"] for w in read("vocab5000")}
labels = {}
for wid, (sheet, index) in read("pictos-atlas").items():
    labels.setdefault(str(sheet), {})[index] = words[wid]
orders = [line.split("|")[0] for line in Path("scripts/pics/orders.txt").read_text().splitlines()
          if line.strip() and not line.startswith("#")]
for i, word in enumerate(orders):
    labels.setdefault(str(5200 + i // 12), {})[i % 12] = word
for key in ("emo", "signs"):
    labels[key] = {i if i >= 0 else -1-i: k for k, i in read(key).items()}

out = {}
for key, names in labels.items():
    path = Path("public") / {"emo": "hero/emo.webp", "signs": "hero/road/signs.webp"}.get(key, f"pictos/s{key}.webp")
    image = Image.open(path).convert("RGBa")  # premultiplied, invisible colors have no weight
    size = {"emo": 128, "signs": 96}.get(key, 192)
    cols = 20 if key == "emo" else 12
    count = len(names)
    assert image.size == (cols * size, ((count + cols - 1) // cols) * size)
    small = image.resize((cols * 8, image.height // size * 8), Image.Resampling.BOX)

    def cell(im, n, side):
        x, y = n % cols * side, n // cols * side
        return im.crop((x, y, x + side, y + side))

    grids, probes = [], {}
    for i in range(count):
        grid = cell(small, i, 8).tobytes()
        for j, other in enumerate(grids):
            if any(abs(a-b) > 12 for a, b in zip(grid, other)):
                continue
            # Some synonyms share a painting. Distinguish even these encodings
            # by the most different channel of the final, compressed cells.
            left, right = cell(image, i, size), cell(image, j, size)
            delta = ImageChops.difference(left, right).tobytes()
            offset = delta.index(max(delta))
            assert delta[offset] >= 10, (key, i, j)
            for n, im in ((i, left), (j, right)):
                probes.setdefault(n, []).extend([offset, im.tobytes()[offset]])
        grids.append(grid)
    out[key] = dict(hash=hashlib.sha256(path.read_bytes()).hexdigest()[:16],
                    labels=[names[n] for n in range(count)],
                    grid=base64.b64encode(b"".join(grids)).decode(), probes=probes)

(DATA / "picture-checks.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(out), "sheets,", sum(len(v["labels"]) for v in out.values()), "cells")
