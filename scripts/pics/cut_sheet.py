#!/usr/bin/env python3
"""Cuts a painted sheet (flat magenta ground) into single pictures and gives them to their words.
  python3 scripts/pics/cut_sheet.py <image> <sheet number> [--install] [--cols n]
Writes <image>_check.png: every picture at game size on a light and a dark ground, and <image>_big.png.
Names every faulty picture (cut off, touching its neighbour, missing); a faulty one is never installed, the good ones are.
With --install: data-src/pictos-raw/own_<word>.webp + pic_overrides.json; then run build_atlas.py and lookalikes.py."""
import sys, os, json, re, unicodedata
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); B = f"{ROOT}/scripts/vocab/build5000/"
img, sheet = sys.argv[1], sys.argv[2]; COLS = int(sys.argv[sys.argv.index("--cols") + 1]) if "--cols" in sys.argv else 0
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8") if l.strip() and l[0] != "#"]; rows = [r for r in rows if r[0] == sheet]; N = len(rows); COLS = COLS or (4 if N == 12 else 3); ROWS = N // COLS
A = np.asarray(Image.open(img).convert("RGB")).astype(float); H, W, _ = A.shape
edge = np.concatenate([A[:6].reshape(-1, 3), A[-6:].reshape(-1, 3), A[:, :6].reshape(-1, 3), A[:, -6:].reshape(-1, 3)]); bg = np.median(edge, 0)
d = np.sqrt(((A - bg) ** 2).sum(2))
# How much magenta is mixed into a pixel, min(R,B) - G, says how see-through it is (soft edges, smoke, glass): nothing in the pictures may be magenta, so this holds everywhere.
spill = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1)
far = nd.binary_dilation(d < 60, iterations=max(4, W // 250))                                                                    # close to the ground every bit counts; inside, only a clear mix
a = 1 - np.where(far, spill, np.clip((spill - .25) / .75, 0, 1)); a = np.where((d < 45) | (a < .08), 0, a); t = np.maximum(a, .08)[..., None]
C = np.where((a > 0)[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), 0)
solid = a > .5; blobs, n = nd.label(nd.binary_dilation(solid, iterations=max(3, W // 200))); cells = {}; faults = {}
def fault(i, why): faults.setdefault(i, []).append(why)
for i, sl in enumerate(nd.find_objects(blobs)):
    m = (blobs[sl] == i + 1) & solid[sl]
    if m.sum() < W * H * 0.0004: continue
    cy, cx = nd.center_of_mass(m); cells.setdefault(int((sl[0].start + cy) / H * ROWS) * COLS + int((sl[1].start + cx) / W * COLS), []).append(i + 1)
out = {}
for k in range(N):
    if k not in cells: fault(k, "missing"); continue
    r, c = divmod(k, COLS); mask = np.isin(blobs, cells[k]); ys, xs = np.where(mask & solid); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if (x1 - x0) > W / COLS * 1.02 or (y1 - y0) > H / ROWS * 1.02: fault(k, "touches its neighbour")
    s = mask & solid                                                                                                              # cut off = a long dead-straight end exactly on the border of its place
    for name, line, pos, want, span in (("top", s[y0], y0, r * H / ROWS, x1 - x0), ("bottom", s[y1 - 1], y1, (r + 1) * H / ROWS, x1 - x0), ("left", s[:, x0], x0, c * W / COLS, y1 - y0), ("right", s[:, x1 - 1], x1, (c + 1) * W / COLS, y1 - y0)):
        if abs(pos - want) < W * .012 and line.sum() > span * .1: fault(k, "cut off at the " + name)
    im = Image.fromarray(np.dstack([C, a * mask * 255])[y0:y1, x0:x1].astype(np.uint8), "RGBA")
    f = 256 / max(im.size); im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS); o = Image.new("RGBA", (256, 256)); o.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2)); out[k] = o
chk = Image.new("RGB", (N * 100, 200), "#f4ecd8"); chk.paste("#2a1030", (0, 100, N * 100, 200)); big = Image.new("RGB", (COLS * 270, ROWS * 270), "#2f7d8c")
for k, o in out.items():
    s = o.resize((92, 92), Image.LANCZOS); [chk.paste(s, (k * 100 + 4, y), s) for y in (4, 104)]; big.paste(o, (k % COLS * 270 + 7, k // COLS * 270 + 7), o)
base = os.path.splitext(img)[0]; chk.save(base + "_check.png"); big.save(base + "_big.png")
for k, why in sorted(faults.items()): print(f"FAULT {k+1} {rows[k][1]}: {', '.join(why)}")
print(f"{N - len(faults)} of {N} good")
if "--install" in sys.argv:
    v5 = {}; [v5.setdefault(w["es"].lower(), w["id"]) for w in json.load(open(f"{ROOT}/src/quest/data/vocab5000.json"))]
    ov = json.load(open(B + "pic_overrides.json"))
    for k, o in out.items():
        if k in faults: continue
        slug = "own_" + re.sub(r"\W+", "_", unicodedata.normalize("NFD", rows[k][1]).encode("ascii", "ignore").decode()); o.save(f"{ROOT}/data-src/pictos-raw/{slug}.webp", "WEBP", quality=92); ov[v5[rows[k][1].lower()]] = slug
    json.dump(ov, open(B + "pic_overrides.json", "w"), ensure_ascii=False, indent=0); print("installed; now run build_atlas.py and lookalikes.py")
