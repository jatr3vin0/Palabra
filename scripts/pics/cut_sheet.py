#!/usr/bin/env python3
"""Cuts a painted sheet (12 pictures, 4 x 3, flat magenta) into single pictures and gives them to their words.
  python3 scripts/pics/cut_sheet.py <image> <sheet number> [--install]
Without --install it only writes a check sheet (next to the image, *_check.png) at game size on a light and a dark ground.
With --install: data-src/pictos-raw/own_<word>.webp + pic_overrides.json; then run build_atlas.py and lookalikes.py.
It refuses a sheet when it does not find exactly 12 pictures, or when one is cut off at the edge."""
import sys, os, json, re, unicodedata
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); B = f"{ROOT}/scripts/vocab/build5000/"
img, sheet = sys.argv[1], sys.argv[2]
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8") if l.strip() and l[0] != "#"]; rows = [r for r in rows if r[0] == sheet]
A = np.asarray(Image.open(img).convert("RGB")).astype(float); H, W, _ = A.shape
edge = np.concatenate([A[:6].reshape(-1, 3), A[-6:].reshape(-1, 3), A[:, :6].reshape(-1, 3), A[:, -6:].reshape(-1, 3)]); bg = np.median(edge, 0)
d = np.sqrt(((A - bg) ** 2).sum(2)); alpha = np.clip((d - 40) / 90, 0, 1)          # how far from the ground colour
near = alpha < 0.5; lab, _ = nd.label(near)
rim = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}; ground = np.isin(lab, list(rim))   # only the ground that reaches the rim is ground
holes = near & ~ground & (d < 60); ground |= nd.binary_opening(holes, iterations=2)                                      # and clear holes (between an arm and the body)
soft = nd.binary_dilation(ground, iterations=3); a = np.where(ground, np.where(d < 40, 0, alpha), np.where(soft, alpha, 1.0))
k = max(3, W // 160); blobs, n = nd.label(nd.binary_dilation(a > .5, iterations=k)); cells = {}
for i, sl in enumerate(nd.find_objects(blobs)):
    m = (blobs[sl] == i + 1) & (a[sl] > .5)
    if m.sum() < W * H * 0.0004: continue
    cy, cx = nd.center_of_mass(m); cells.setdefault((int((sl[0].start + cy) / H * 3), int((sl[1].start + cx) / W * 4)), []).append((i + 1, sl))
if len(cells) != 12: sys.exit(f"found {len(cells)} of 12 pictures: {sorted(cells)}")
# the soft edge: how much of the ground's magenta is still mixed in (min(R,B) - G) decides how see-through it is, then that share is taken out of the colour
rimz = nd.binary_dilation(ground, iterations=max(3, W // 300)); spill = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1)
a = np.where(rimz & ~(a <= 0), np.minimum(a, 1 - spill), a); a = np.where(a < .06, 0, a); t = np.maximum(a, .06)[..., None]
C = np.where((rimz & (a > 0))[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), A)
out = []
for r in range(3):
    for c in range(4):
        ps = cells[(r, c)]; y0, y1 = min(s[0].start for _, s in ps), max(s[0].stop for _, s in ps); x0, x1 = min(s[1].start for _, s in ps), max(s[1].stop for _, s in ps)
        if min(y0, x0, H - y1, W - x1) <= 0: sys.exit(f"picture {r*4+c+1} ({rows[r*4+c][1]}) is cut off at the edge")
        m = np.isin(blobs[y0:y1, x0:x1], [i for i, _ in ps]); im = np.dstack([C[y0:y1, x0:x1], a[y0:y1, x0:x1] * m * 255]).astype(np.uint8); im = Image.fromarray(im, "RGBA"); im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
        s = 192 / max(im.size); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS); o = Image.new("RGBA", (192, 192)); o.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2)); out.append(o)
chk = Image.new("RGB", (12 * 100, 200), "#f4ecd8"); chk.paste("#2a1030", (0, 100, 1200, 200))
for i, o in enumerate(out):
    s = o.resize((92, 92), Image.LANCZOS)
    for y in (4, 104): chk.paste(s, (i * 100 + 4, y), s)
chk.save(os.path.splitext(img)[0] + "_check.png"); print("12 pictures cut")
if "--install" in sys.argv:
    v5 = {}; [v5.setdefault(w["es"].lower(), w["id"]) for w in json.load(open(f"{ROOT}/src/quest/data/vocab5000.json"))]
    ov = json.load(open(B + "pic_overrides.json"))
    for r, o in zip(rows, out):
        slug = "own_" + re.sub(r"\W+", "_", unicodedata.normalize("NFD", r[1]).encode("ascii", "ignore").decode()); o.save(f"{ROOT}/data-src/pictos-raw/{slug}.webp", "WEBP", quality=92); ov[v5[r[1].lower()]] = slug
    json.dump(ov, open(B + "pic_overrides.json", "w"), ensure_ascii=False, indent=0); print("installed; now run build_atlas.py and lookalikes.py")
