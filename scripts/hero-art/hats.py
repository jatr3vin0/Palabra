#!/usr/bin/env python3
"""HELMETS THAT LOOK WHERE HE LOOKS (owner, 26 Dec: "the helmet is not facing the same direction as the head in all these poses").
Every helmet was painted on his own head in every pose (sheets src-art/hero-hats/: T = the 16 poses with the face turned to us, P = the 16 seen from the side), so angle, tilt and fit are those of the head itself. In the helmets 6, 7 and 8 his own painted face looks out of the opening (part of the layer).
  python3 scripts/hero-art/hats.py <folder with the sheets>   → public/hero/pose/helmet-<1..8>-{side,act}.webp and the heads under them: {boy,girl}{h,c}-{side,act}.webp (h: open helmets, the face stays; c: shut, only the neck)"""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]; P = "public/hero/pose/"; C, Z, Q = 320, 200, 512; EIGHT = np.ones((3, 3))
T = [("side", f) for f in range(8, 16)] + [("act", f) for f in (1, 2, 3, 10, 11, 13, 14, 15)]; S = [("side", f) for f in range(8)] + [("act", f) for f in (0, 4, 5, 6, 7, 8, 9, 12)]
meta = json.load(open(f"{D}/meta.json")); anch = json.load(open("src/quest/data/hero-anchors.json")); sheets = {}
def cell(name, i):
    if name not in sheets:
        im = np.asarray(Image.open(f"{D}/{name}").convert("RGB").resize((Q * 4, Q * 4))).astype(float); sheets[name] = im
    return sheets[name][(i // 4) * Q:(i // 4) * Q + Q, (i % 4) * Q:(i % 4) * Q + Q]
def source(t, v, f):
    if (v, f) in T and t > 3: return cell(f"T-{t}.webp", T.index((v, f)))
    if t > 5: return cell(f"P-{t}.webp", S.index((v, f)))
    return cell(f"{v}-{t}.webp", f)
def key(a):  # magenta away, soft edge, no pink rim
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = np.clip((112 - pink) / 78, 0, 1); col = np.where(al[..., None] > .02, (a - (1 - al)[..., None] * np.array([255, 0, 255])) / np.maximum(al[..., None], .02), 0)
    sp = np.clip(np.minimum(col[..., 0], col[..., 2]) - col[..., 1] - 16, 0, None); col[..., 0] -= sp * .8; col[..., 2] -= sp * .8; return np.clip(col, 0, 255), al
big = lambda m, n: (lambda l: np.isin(l, np.flatnonzero(np.bincount(l.ravel()) >= n)[1:]))(nd.label(m, EIGHT)[0])
def skinny(c): r, g, b = c[..., 0], c[..., 1], c[..., 2]; return (r > 150) & (b > .42 * r) & (b < .8 * r) & (g > .58 * r) & (g < .92 * r) & (g > b)  # skin; not hair (less blue), not gold, not bronze
def frame(im, f): return im[(f // 4) * C:(f // 4) * C + C, (f % 4) * C:(f % 4) * C + C]
def small(rgb, al, x, y):  # from the painted cell to the frame of the game
    pre = Image.fromarray(np.clip(np.dstack([rgb * al[..., None], al * 255]), 0, 255).astype(np.uint8), "RGBA"); q = np.stack([np.asarray(Image.fromarray(np.asarray(pre)[..., j]).resize((Z, Z), Image.LANCZOS)).astype(float) for j in range(4)], -1)
    out = np.zeros((C, C, 4)); a = q[..., 3:] / 255; q[..., :3] = np.where(a > .01, q[..., :3] / np.maximum(a, .01), 0); x0, y0, x1, y1 = max(0, x), max(0, y), min(C, x + Z), min(C, y + Z); out[y0:y1, x0:x1] = q[y0 - y:y1 - y, x0 - x:x1 - x]; return np.clip(out, 0, 255)
def shift(a, b, m):  # does the painted sheet lie exactly on ours? (measured on the robe)
    a, b, m = a[::4, ::4], b[::4, ::4], m[::4, ::4]; best = (1e9, 0, 0)
    for dy in (0, -1, 1):
        for dx in (0, -1, 1):
            e = np.abs(np.roll(a, (dy, dx), (0, 1))[m] - b[m]).mean()
            if e < best[0] * .8: best = (e, dy * 4, dx * 4)
    return best
def big_of(im):  # our own frame at the painted size
    return np.asarray(Image.fromarray(im).resize((Q, Q), Image.LANCZOS)).astype(float)
bodies = {(w, v): np.array(Image.open(f"{P}{w}-{v}.webp").convert("RGBA")) for w in ("boy", "girl") for v in ("side", "act")}
hat = {(t, v): np.zeros((C * 4, C * 4, 4), np.uint8) for t in range(1, 9) for v in ("side", "act")}; under = {}
def one(job):
    v, f = job; res = {}
    if True:
        x, y = meta[v][f]; hx, hy = anch[v][f]["h"]; nx, ny = anch[v][f]["n"]
        pad = np.zeros((C * 3, C * 3, 4), np.uint8); pad[C:2 * C, C:2 * C] = frame(bodies["boy", v], f); b = pad[C + y:C + y + Z, C + x:C + x + Z]; B = big_of(b); bon = B[..., 3] > 120; yy, xx = np.indices((Q, Q)); cx, cy = (hx - x) * Q / Z, (hy - y) * Q / Z; U = Q / Z; R_ = np.hypot(xx - cx, yy - cy)
        brown = bon & (B[..., :3].max(2) < 205) & (B[..., 0] - B[..., 2] > 22) & (B[..., 0] > B[..., 1] + 8) & (R_ < 74 * U) & ~skinny(B[..., :3]); l, n = nd.label(nd.binary_opening(brown, EIGHT, iterations=3), EIGHT); zs = np.bincount(l.ravel()); zs[0] = 0
        HAIR = nd.binary_dilation(l == zs.argmax(), EIGHT, iterations=5) & bon & ((B[..., :3].max(2) < 205) & ~skinny(B[..., :3])) if n else np.zeros((Q, Q), bool)
        flesh = nd.binary_opening(skinny(B[..., :3]) & bon, EIGHT, iterations=2); l, n = nd.label(flesh, EIGHT); d0 = nd.minimum(np.hypot(xx - cx - 6 * U, yy - cy - 10 * U), l, np.arange(1, n + 1)); face = l == 1 + int(np.argmin(d0))
        FRINGE = nd.distance_transform_edt(~(face & (yy < cy + 44 * U))) < 13 * U
        HEAD = nd.binary_fill_holes(nd.binary_dilation(HAIR | (face & (yy < cy + 44 * U)), EIGHT, iterations=6) & bon & (R_ < 60 * U)) & bon & ~nd.binary_dilation(flesh & ~face & (R_ > 44 * U), EIGHT, iterations=3) & ~((B[..., :3].min(2) > 180) & (yy > cy + 30 * U))
        for t in range(1, 9):
            a = source(t, v, f); col, al = key(a); robe = bon & (B[..., :3].min(2) > 175) & (np.indices((Q, Q))[0] > Q * .62)
            e, dy, dx = shift(col, B[..., :3], robe) if robe.sum() > 900 else (0, 0, 0)
            if dy or dx: col, al = np.roll(col, (dy, dx), (0, 1)), np.roll(al, (dy, dx), (0, 1))
            on = al > .5; diff = np.abs(col - B[..., :3]).sum(2); same = bon & (diff < 105)
            # the hair of the bare head is always hidden by the helmet, whatever its color; the face only by a shut one; neck, arms and robe never
            shut = t > 3; skin = skinny(col) & skinny(B[..., :3]) & bon; below = yy > cy + 24 * Q / Z
            if shut: d = on & ((~bon | (diff > 105) | HEAD) & ~(skin & below) & ~(same & ~HEAD))
            else:
                fringe = nd.binary_opening(HAIR & (nd.uniform_filter(diff, 9) < 46) & (diff < 60) & FRINGE, EIGHT, iterations=2)  # a lock of hair that shows under the rim is not part of the helmet
                d = on & (~bon | (diff > 105) | HAIR) & ~nd.binary_dilation(big(fringe, 90), EIGHT, iterations=2) & ~(skin & (diff < 170))
            if t > 5: d |= on & nd.binary_dilation(face & (yy < cy + 40 * U) & (R_ < 48 * U), EIGHT, iterations=3) & (yy < cy + 40 * U)  # his face belongs to these
            d &= (np.hypot(xx - cx, (yy - cy) * .9) < 64 * Q / Z) | (yy < cy)
            m = nd.binary_opening(d, EIGHT, iterations=2); l, n = nd.label(m, EIGHT)
            if not n: print("nothing", t, v, f); continue
            zs = np.bincount(l.ravel()); zs[0] = 0; main = l == zs.argmax(); keep = nd.binary_dilation(main, EIGHT, iterations=3) & d
            if t == 8: keep |= d & big(d, 90) & (yy < cy - 20 * Q / Z) & (col[..., 0] - col[..., 2] > 20)  # the halo floats free
            if t == 8:  # a halo that would float out of the frame comes down, behind the helmet
                ring = keep & ~nd.binary_dilation(main, EIGHT, iterations=4); r = np.where(ring.any(1))[0]; need = int(np.ceil((3 - (y + r.min() / U)) * U)) if len(r) else 0
                if need > 0:
                    m2, c2, a2 = (np.roll(q, need, 0) for q in (ring, col, al)); m2 &= ~nd.binary_dilation(main, EIGHT, iterations=2); keep = (keep & ~ring) | m2; al = np.where(ring, 0, al); col, al = np.where(m2[..., None], c2, col), np.where(m2, a2, al)
            if not shut: keep |= nd.binary_closing(np.pad(keep, 30), EIGHT, iterations=14)[30:-30, 30:-30] & on & (yy < cy - 14 * U)  # above the rim everything painted is helmet
            if shut: keep |= nd.binary_closing(np.pad(keep, 20), EIGHT, iterations=9)[20:-20, 20:-20] & on & ~(skin & below)
            hole = nd.binary_fill_holes(keep) & ~keep; keep |= hole & ~big(hole, 260 if t < 4 else 6000)
            soft = np.clip(nd.gaussian_filter(keep.astype(float), 1.1) * 2 - .35, 0, 1) * np.where(keep, 1, 0); edge = nd.binary_dilation(keep, EIGHT, iterations=1) & (al < .95); soft = np.where(edge, al, soft)
            res[t] = (small(col, soft * al, x, y).astype(np.uint8), small(col, al, x, y).astype(np.uint8), small(col, keep.astype(float), x, y)[..., 3] > 128, (dy, dx))
    return v, f, res
import multiprocessing as mp
F = [int(q) for q in os.environ["F"].split(",")] if os.environ.get("F") else range(16)
with mp.Pool(4) as pool:
    for v, f, res in pool.imap_unordered(one, [(v, f) for v in ("side", "act") for f in F]):
        for t, (h, p_, m_, mv) in res.items():
            hat[t, v][(f // 4) * C:(f // 4) * C + C, (f % 4) * C:(f % 4) * C + C] = h; under[t, v, f] = (p_.astype(float), m_)
            if mv != (0, 0): print("moved", t, v, f, mv)
# one helmet that came out in another metal gets the one of a pose that looks the same way
for t, v, f, v2, f2 in ((8, "side", 8, "side", 14),):
    if f not in F or f2 not in F: continue
    dx, dy = [round(a - b) for a, b in zip(anch[v][f]["h"], anch[v2][f2]["h"])]; mv = lambda a: nd.shift(a.astype(float), (dy, dx) + (0,) * (a.ndim - 2), order=0); frame(hat[t, v], f)[:] = mv(frame(hat[t, v2], f2)); p_, m_ = under[t, v2, f2]; under[t, v, f] = (mv(p_), mv(m_) > .5)
for (t, v), im in hat.items(): Image.fromarray(im).save(f"{P}helmet-{t}-{v}.webp", quality=92, method=6)
hair = lambda c: (c[..., :3].max(2) < 150) & (c[..., 0] >= c[..., 1]) & (c[..., 3] > 40)
for kind, tiers in (("h", (1, 2, 3)), ("c", (4, 5, 6, 7, 8))):
    for v in ("side", "act"):
        for w in ("boy", "girl"):
            out = bodies[w, v].copy()
            for f in F:
                o = frame(out, f); base = frame(bodies["boy", v], f); hx, hy = anch[v][f]["h"]; nx, ny = anch[v][f]["n"]; yy, xx = np.indices((C, C)); rad = np.hypot(xx - hx, yy - hy)
                L = [under[t, v, f] for t in tiers if (t, v, f) in under]; empty = np.any([p[..., 3] < 90 for p, _ in L], 0); on_all = np.all([m for _, m in L], 0)
                stays = np.any([(p[..., 3] > 150) & ~m for p, m in L], 0) & (base[..., 3] > 60) & ~hair(base); zone = (rad < 82) & (yy < ny + 26)
                near = nd.binary_dilation(stays, EIGHT, iterations=1) if w == "boy" else nd.binary_dilation(stays, EIGHT, iterations=2) & ~hair(o)
                gone = zone & empty & ~near & (o[..., 3] > 0); o[gone] = 0
                # where hair hung over the neck or the robe, the painted neck and robe come in its place
                for p, m in L:
                    seen = (p[..., 3] > 200) & ~nd.binary_dilation(m, EIGHT) & zone & ((skinny(p) | (p[..., :3].min(2) > 150)))
                    if kind == "h": fill = seen & hair(o) & (xx < hx - 2) & (yy > hy + 14)
                    else: fill = seen & (hair(o) | (rad < 52) & (yy < ny + 3)) & ~((o[..., :3].min(2) > 165) & (o[..., 3] > 200))
                    o[fill] = p[fill].astype(np.uint8); o[fill, 3] = 255
                if kind == "c": inner = on_all & nd.binary_erosion(on_all, EIGHT, iterations=5) & zone; o[inner] = 0
                l, n = nd.label(o[..., 3] > 40, EIGHT); z = np.bincount(l.ravel()); crumb = np.isin(l, np.flatnonzero(z < 60)) & (l > 0) & zone; o[crumb] = 0
            Image.fromarray(out).save(f"{P}{w}{kind}-{v}.webp", quality=92, method=6)
# a tuft of hair that sticks out in front of an open helmet goes away; hair on the forehead under the rim stays
for v in ("side", "act"):
    for w in ("boy", "girl"):
        out = np.array(Image.open(f"{P}{w}h-{v}.webp").convert("RGBA")); n_ = 0
        for f in range(16):
            o = frame(out, f); hx, hy = anch[v][f]["h"]; yy, xx = np.indices((C, C))
            for t in (1, 2, 3):
                h = np.asarray(Image.open(f"{P}helmet-{t}-{v}.webp").convert("RGBA")); h = frame(h, f)[..., 3]; vis = (o[..., 3] > 30) & (h < 70) & ((hair(o)) | (o[..., :3].max(2) < 130)) & (yy < hy + 2) & (np.hypot(xx - hx, yy - hy) < 80); void = (o[..., 3] < 30) & (h < 30); l, n = nd.label(vis, EIGHT)
                for i, sl in enumerate(nd.find_objects(l), 1):
                    m = l == i; ring = nd.binary_dilation(m, EIGHT, iterations=2) & ~m; flesh = skinny(o[..., :3].astype(float)) & (o[..., 3] > 150) & (h < 70)
                    if m.sum() < 220 and void[ring].mean() > .22 and flesh[ring].mean() < .12: o[nd.binary_dilation(m, EIGHT, iterations=1) & ~flesh] = 0; n_ += 1
        Image.fromarray(out).save(f"{P}{w}h-{v}.webp", quality=92, method=6); print("tufts", w, v, n_)
