#!/usr/bin/env python3
"""Cuts single pictures out of a GREEN sheet again when they hold green or glowing things of their own (cut_sheet.py takes those for the ground):
only the ground that touches the rim of the cell goes; a light that shines on the green ground becomes yellow light.   python3 scripts/pics/recut.py <sheet.png> <column> <row> <own_name> [glow|whole: the green inside belongs to the picture]"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
f, c, r, name = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; glow = "glow" in sys.argv
A = np.asarray(Image.open(f).convert("RGB")).astype(float); H, W, _ = A.shape; bg = np.median(A[:6].reshape(-1, 3), 0)
pad = W // 60; x0, y0, x1, y1 = max(0, c * W // 4 - pad), max(0, r * H // 3 - pad), min(W, (c + 1) * W // 4 + pad), min(H, (r + 1) * H // 3 + pad); A = A[y0:y1, x0:x1]
spill = np.clip((A[..., 1] - np.maximum(A[..., 0], A[..., 2])) / (bg[1] - max(bg[0], bg[2])), 0, 1)
near = np.sqrt(((A - bg) ** 2).sum(2)) < 70; lab, n = nd.label(near); rim = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}; ground = np.isin(lab, list(rim))
big = nd.sum(near, lab, range(1, n + 1)); cyy = [c_[0] for c_ in nd.center_of_mass(near, lab, range(1, n + 1))]
ground |= np.isin(lab, [i + 1 for i in range(n) if big[i] > 60 and not glow and not ("whole" in sys.argv and cyy[i] > A.shape[0] * .25)])                       # closed holes of pure ground
edge = nd.binary_dilation(ground, iterations=5) & ~ground; a = np.where(ground, 0, np.where(edge, 1 - spill, 1))
C = np.where((edge & (a > .05))[..., None], np.clip((A - (1 - a[..., None]) * bg) / np.maximum(a, .05)[..., None], 0, 255), A)
if glow:
    k = np.clip((C[..., 1] - np.maximum(C[..., 0], C[..., 2]) - 22) / 60, 0, 1) * (C[..., 1] > 130) * (a > 0); s = nd.gaussian_filter(k, 1)[..., None]
    C = C * (1 - s) + s * np.stack([np.minimum(255, C[..., 1] * 1.0), C[..., 1] * .9, np.minimum(255, C[..., 2] + 40)], 2)
lab, n = nd.label(a > .4); size = nd.sum(a > .4, lab, range(1, n + 1)); main = int(np.argmax(size)) + 1; ys, xs = np.where(lab == main); cy, cx = ys.mean(), xs.mean(); keep = np.zeros_like(a, bool)
for i in range(1, n + 1):
    yy, xx = np.where(lab == i)
    if i == main or (size[i - 1] > 40 and pad < xx.mean() < a.shape[1] - pad and pad < yy.mean() < a.shape[0] - pad): keep |= lab == i
a = a * nd.binary_dilation(keep, iterations=2); ys, xs = np.where(a > .3)
im = Image.fromarray(np.dstack([C, a * 255]).round().astype("uint8"), "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); im.thumbnail((248, 248), Image.LANCZOS)
o = Image.new("RGBA", (256, 256)); o.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2), im); o.save(f"{ROOT}/data-src/pictos-raw/{name}.webp", quality=92); print(name, im.size)
