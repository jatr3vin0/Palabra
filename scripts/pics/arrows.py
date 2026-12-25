#!/usr/bin/env python3
"""The painter often puts the yellow arrow on the wrong person. This takes the arrow of a picture away and sets it where the word is.   python3 scripts/pics/arrows.py <folder> [word]
MOVE: word: (x, y) = where the tip belongs, as a part of the figure without its arrow (0..1); None = no arrow. Works on the sheet itself, before cut_sheet.py; the untouched sheet is kept as <sheet>.orig.png."""
import sys, os, shutil, numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); D = sys.argv[1]
MOVE = {"nieto": (.22, 0), "papá": None, "adulto": (.78, 0), "joven": (.27, 0), "esposa": (.62, .07), "esposo": (.78, .06), "enorme": None}
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8") if l.strip() and l[0] != "#"]
for word, to in MOVE.items():
    if len(sys.argv) > 2 and word not in sys.argv[2:]: continue
    sh = [r[0] for r in rows if r[1].split(",")[0] == word][-1]; k = [r[1].split(",")[0] for r in rows if r[0] == sh].index(word); f = f"{D}/{sh}.png"
    if not os.path.exists(f + ".orig"): shutil.copy(f, f + ".orig")
    im = Image.open(f).convert("RGB"); W, H = im.size; box = (k % 4 * W // 4, k // 4 * H // 3, (k % 4 + 1) * W // 4, (k // 4 + 1) * H // 3); c = np.asarray(Image.open(f + ".orig").convert("RGB").crop(box)).copy(); bg = c[4, 4].copy(); a = c.astype(int)
    solid = np.abs(a - bg).sum(2) > 90; lab, n = nd.label(solid); yellow = (a[..., 0] > 225) & (a[..., 1] > 150) & (a[..., 2] < 110); best = max(range(1, n + 1), key=lambda i: (yellow & (lab == i)).sum() / max(400, (lab == i).sum()))
    m = nd.binary_dilation(lab == best, iterations=4); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; arrow = Image.fromarray(c[y0:y1, x0:x1]); mk = Image.fromarray((m[y0:y1, x0:x1] * 255).astype("uint8")); c[m] = bg; cell = Image.fromarray(c)
    if to:
        ys, xs = np.where(np.abs(c.astype(int) - bg).sum(2) > 90); fig = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); top = ys.min(); room = round(cell.height * .27); f_ = min(1, (cell.height * .96 - room) / fig.height); q = fig.resize((round(fig.width * f_), round(fig.height * f_)), Image.LANCZOS); X = (cell.width - q.width) // 2; cell = Image.new("RGB", cell.size, tuple(int(v) for v in bg)); cell.paste(q, (X, room)); to = ((X + to[0] * q.width) / cell.width, (room + to[1] * q.height) / cell.height - .012)  # the figure makes room for the arrow
        ref = Image.open(f"{ROOT}/src-art/word-pics/arrow.png").convert("RGBA"); s = int(cell.width * .2); ref = ref.resize((s, round(ref.height * s / ref.width * .8)), Image.LANCZOS); cell.paste(ref, (round(to[0] * cell.width - s / 2), max(4, round(to[1] * cell.height) - ref.height)), ref)
    im.paste(cell, box[:2]); im.save(f); print(word, sh, k + 1, "arrow", "away" if not to else "set", (x1 - x0, y1 - y0))
