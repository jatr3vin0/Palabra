#!/usr/bin/env python3
"""BODY ARMOR THAT MOVES WITH THE ARMS (26 Dec, found while fixing the helmets: in the poses with raised arms the far shoulder plate hung in pieces beside the arm).
The armors 3 to 8 were painted on his own body in all 32 side poses (sheets src-art/hero-plates/a<t>, b<t>; which cell is which pose: meta.json).
  python3 scripts/hero-art/plates.py <folder with the sheets>   → public/hero/pose/chest-<3..8>-{side,act}.webp"""
import sys, os, json, numpy as np, multiprocessing as mp
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]; P = "public/hero/pose/"; C, Z, Q = 320, 220, 512; EIGHT = np.ones((3, 3))
meta = json.load(open(f"{D}/meta.json")); anch = json.load(open("src/quest/data/hero-anchors.json"))
def key(a):  # magenta away, soft edge, no pink rim
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = np.clip((112 - pink) / 78, 0, 1); col = np.where(al[..., None] > .02, (a - (1 - al)[..., None] * np.array([255, 0, 255])) / np.maximum(al[..., None], .02), 0)
    sp = np.clip(np.minimum(col[..., 0], col[..., 2]) - col[..., 1] - 16, 0, None); col[..., 0] -= sp * .8; col[..., 2] -= sp * .8; return np.clip(col, 0, 255), al
def skinny(c): r, g, b = c[..., 0], c[..., 1], c[..., 2]; return (r > 150) & (b > .42 * r) & (b < .8 * r) & (g > .58 * r) & (g < .92 * r) & (g > b)
def big(m, n): l, _ = nd.label(m, EIGHT); z = np.bincount(l.ravel()); z[0] = 0; return z[l] >= n
def small(rgb, al, x, y):
    pre = np.clip(np.dstack([rgb * al[..., None], al * 255]), 0, 255).astype(np.uint8); q = np.stack([np.asarray(Image.fromarray(pre[..., j]).resize((Z, Z), Image.LANCZOS)).astype(float) for j in range(4)], -1)
    out = np.zeros((C, C, 4)); a = q[..., 3:] / 255; q[..., :3] = np.where(a > .01, q[..., :3] / np.maximum(a, .01), 0); x0, y0, x1, y1 = max(0, x), max(0, y), min(C, x + Z), min(C, y + Z); out[y0:y1, x0:x1] = q[y0 - y:y1 - y, x0 - x:x1 - x]; return np.clip(out, 0, 255).astype(np.uint8)
def cell(n, i): return np.asarray(Image.open(f"{D}/{n}").convert("RGB").resize((Q * 4, Q * 4), Image.LANCZOS).crop(((i % 4) * Q, (i // 4) * Q, (i % 4) * Q + Q, (i // 4) * Q + Q))).astype(float)
def one(job):
    t, i = job; v, f, x, y = meta[i]; a = cell(f"{'a' if i < 16 else 'b'}{t}.webp", i % 16); B = cell(f"body{'2' if i > 15 else ''}.webp", i % 16); U = Q / Z; yy, xx = np.indices((Q, Q))
    col, al = key(a); bc, ba = key(B); on, bon = al > .5, ba > .5; hx, hy = [(p - o) * U for p, o in zip(anch[v][f]["h"], (x, y))]; nx, ny = [(p - o) * U for p, o in zip(anch[v][f]["n"], (x, y))]
    # does the sheet lie exactly on ours? measured on head and hands
    flesh = nd.binary_dilation(skinny(bc) & bon, EIGHT, iterations=6) & (yy < ny + 40 * U); best = (1e9, 0, 0); s = 3
    for dy in range(-9, 10, 3):
        for dx in range(-9, 10, 3):
            e = np.abs(np.roll(a, (dy, dx), (0, 1))[::s, ::s][flesh[::s, ::s]] - B[::s, ::s][flesh[::s, ::s]]).mean()
            if e < best[0] - (.6 if (dy, dx) != (0, 0) else 0): best = (e, dy, dx)
    if best[1:] != (0, 0): col, al = np.roll(col, best[1:], (0, 1)), np.roll(al, best[1:], (0, 1)); on = al > .5
    diff = nd.uniform_filter(np.abs(np.where(on[..., None], col, 255) - np.where(bon[..., None], bc, 255)).sum(2), 5); cream = (col.min(2) > 178) & (col[..., 0] - col[..., 2] < 62) & (col[..., 0] >= col[..., 2] - 2)
    head = (np.hypot(xx - hx, (yy - hy)) < 50 * U) & (yy < ny + 4 * U); face = nd.binary_dilation(big(skinny(col) & skinny(bc), 300), EIGHT, iterations=2); hair = (diff < 120) & head
    d = on & (diff > 58) & ~hair & ~(face & (diff < 130)) & ((yy > ny - 16 * U) | (xx < nx - 14 * U)) & ~((yy < ny + 6 * U) & head & (np.hypot(xx - nx, yy - ny) > 30 * U))
    m = nd.binary_opening(d, EIGHT, iterations=2); l, n = nd.label(m, EIGHT); z = np.bincount(l.ravel()); z[0] = 0; near = np.hypot(xx - nx, yy - ny - 44 * U) < 92 * U
    keep = np.isin(l, [k for k in range(1, n + 1) if z[k] > 700 and near[l == k].mean() > .5]); keep = nd.binary_dilation(keep, EIGHT, iterations=3) & d
    keep = nd.binary_closing(np.pad(keep, 40), EIGHT, iterations=(16 if t == 6 else 9))[40:-40, 40:-40] & on & ~face & ~hair
    # a white sleeve that crosses the chest stays in front (it is the robe itself, unchanged)
    sleeve = big(nd.binary_opening(cream & (diff < 40) & bon, EIGHT, iterations=5), 900) if t != 6 else big(nd.binary_opening(cream & (diff < 26) & bon, EIGHT, iterations=8), 2600); keep &= ~nd.binary_dilation(sleeve, EIGHT, iterations=4)
    hole = nd.binary_fill_holes(keep) & ~keep & ~face; keep |= hole & ~big(hole, 900 if t != 6 else 5000); keep = big(keep, 900)
    grow = nd.binary_dilation(keep, EIGHT, iterations=2) & on & ~cream & ~face & ~hair; keep |= grow
    # a tunic longer than the painted cell gets its hem here: a curved golden seam with a dark outline, not a straight cut
    if keep[-5:].any():
        xs = np.where(keep[-40:].any(0))[0]; x0, x1 = xs.min(), xs.max(); mid, half = (x0 + x1) / 2, max(20, (x1 - x0) / 2); line = Q - 12 - 16 * np.clip((xx - mid) / half, -1, 1) ** 2; cloth = (keep | ((t == 6) & (xx >= x0) & (xx <= x1))) & on
        keep &= yy <= line; gold = np.array([222, 180, 96] if t != 4 else [150, 156, 170], float); seam = cloth & (yy <= line) & (yy > line - 10); rim = cloth & (yy <= line) & (yy > line - 3); col = col.copy(); col[seam] = gold; col[rim] = [70, 42, 30]; keep |= seam
    soft = np.clip(nd.gaussian_filter(keep.astype(float), 1.1) * 2 - .35, 0, 1) * keep; soft = np.where(nd.binary_dilation(keep, EIGHT) & (al < .95), al, soft)
    return t, v, f, small(col, soft * al, x, y), best[1:]
if __name__ == "__main__":
    TT = [int(q) for q in os.environ.get("T", "3,4,5,6,7,8").split(",")]; out = {(t, v): np.zeros((C * 4, C * 4, 4), np.uint8) for t in TT for v in ("side", "act")}
    with mp.Pool(4) as pool:
        for t, v, f, im, mv in pool.imap_unordered(one, [(t, i) for t in TT for i in range(32)], 4):
            out[t, v][(f // 4) * C:(f // 4) * C + C, (f % 4) * C:(f % 4) * C + C] = im
            if mv != (0, 0): print("moved", t, v, f, mv)
    for (t, v), im in out.items(): Image.fromarray(im).save(f"{P}chest-{t}-{v}.webp", quality=92, method=5)
