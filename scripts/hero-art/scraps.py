#!/usr/bin/env python3
"""Tiny bits of hair and outline that stick out beside an open helmet (seen when he is drawn large): found by putting on every helmet that this head is made for, and taken off the head's own file.
  python3 scripts/hero-art/scraps.py [--write]     (prints how many per file)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
C = 320; P = "public/hero/pose/"; EIGHT = np.ones((3, 3))
def run(who, kind, view, write):
    tiers = (1, 2, 3) if kind == "h" else (4, 5, 6, 7, 8); f = f"{P}{who}{kind}-{view}.webp"
    B = np.array(Image.open(f).convert("RGBA")); hel = [np.asarray(Image.open(f"{P}helmet-{t}-{view}.webp").convert("RGBA"))[..., 3] for t in tiers]; n = 0; R = B[..., :3].astype(int)
    skin = (R[..., 0] > 150) & (R[..., 0] - R[..., 2] > 25) & (R[..., 1] > 90); cloth = (R.min(2) > 150)
    for y in range(0, B.shape[0], C):
        for x in range(0, B.shape[1], C):
            c = (slice(y, y + C), slice(x, x + C)); a = B[c][..., 3]
            if not a.any(): continue
            for h in hel:
                H = h[c] > 90
                if not H.any(): continue
                near = nd.binary_dilation(H, EIGHT, iterations=16); vis = (a > 20) & ~H; l, k = nd.label(vis, EIGHT)
                if not k: continue
                z = np.bincount(l.ravel(), minlength=k + 1); good = np.bincount(l.ravel(), (skin[c] | cloth[c]).ravel(), minlength=k + 1); inn = np.bincount(l.ravel(), near.ravel(), minlength=k + 1)
                free = (a <= 20) & ~H; out = lambda i: free[(r := nd.binary_dilation(l == i, EIGHT, iterations=2) & (l != i))].mean()  # how much open air is around it: a bit of cheek between two plates has little, a lost curl has much
                bad = [i for i in range(1, k + 1) if inn[i] > .9 * z[i] and ((z[i] < 260 and good[i] < .22 * z[i]) or (z[i] < 75 and out(i) > .42))]
                if bad: m = np.isin(l, bad); n += len(bad); B[c][m] = 0
    if n and write: Image.fromarray(B).save(f, quality=92, method=6)
    print(f"{who}{kind}-{view}: {n}")
for w in ("boy", "girl"):
    for k in "hc":
        for v in ("side", "act", "rear", "front"): run(w, k, v, "--write" in sys.argv)
