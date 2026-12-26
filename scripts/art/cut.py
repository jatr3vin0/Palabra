#!/usr/bin/env python3
"""Cuts a character sheet (magenta ground) and gives each figure to the game:  python3 scripts/art/cut.py <sheet.png> <sheet> [--install]
→ public/hero/cast/<name>.webp (420 px high, feet on the lower edge) and src/quest/data/cast.json {name: [width, height, x of the feet]}; a look-over sheet <sheet>_cast.png on a light and a dark ground."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); f, sheet = sys.argv[1], sys.argv[2]; CASTS = sheet.startswith("cast"); HIGH = 420 if CASTS else 288
if sheet.startswith("bg-"):
    im = Image.open(f).convert("RGB"); im = im.resize((round(im.width * 1000 / im.height), 1000), Image.LANCZOS); os.makedirs(f"{ROOT}/public/hero/bg", exist_ok=True); p = f"{ROOT}/public/hero/bg/{sheet[3:]}.webp"; im.save(p, "WEBP", quality=80, method=6); sys.exit(print(sheet, im.size, os.path.getsize(p) // 1024, "KB"))
if sheet.startswith("ter-"):
    im = Image.open(f).convert("RGB").resize((640, 640), Image.LANCZOS); os.makedirs(f"{ROOT}/public/hero/bg", exist_ok=True); p = f"{ROOT}/public/hero/bg/{sheet}.webp"; im.save(p, "WEBP", quality=74, method=6); sys.exit(print(sheet, os.path.getsize(p) // 1024, "KB"))
if sheet.startswith("strip-"):  # long strips (the wall under the edge of a hole): full width, one under the other
    im = Image.open(f).convert("RGB"); A = np.asarray(im).astype(int); W = im.width; mag = (np.minimum(A[..., 0], A[..., 2]) - A[..., 1] > 110); solid = mag.mean(1) < .5; lab, n = nd.label(solid); sl = [o[0] for o in nd.find_objects(lab) if o[0].stop - o[0].start > 120]
    names = [l.split("|")[1] for l in open(f"{ROOT}/scripts/art/things.txt", encoding="utf8") if l.startswith(sheet + "|")]; assert len(sl) == len(names), (len(sl), names); P = f"{ROOT}/src/quest/data/art.json"; J = json.load(open(P))
    for o, name in zip(sl, names):
        t = max(0, o.start - 26); B = A[t:o.stop - 4, 6:W - 6]; sp = np.clip((np.minimum(B[..., 0], B[..., 2]) - B[..., 1]) / 255, 0, 1); top = np.zeros(sp.shape, bool); top[:round(sp.shape[0] * .42)] = True; a = np.where(top, np.clip(1 - sp * 1.05, 0, 1), 1); a[a < .08] = 0; al = np.maximum(a, .1)[..., None]
        C = np.where((top & (sp > .02))[..., None], np.clip((B - (1 - al) * np.array([255, 0, 255])) / al, 0, 255), B); q = Image.fromarray(np.dstack([C, a * 255]).astype("uint8"), "RGBA"); q = q.resize((1600, round(q.height * 1600 / q.width)), Image.LANCZOS); p = f"{ROOT}/public/hero/art/{name}.webp"; q.save(p, "WEBP", quality=82, method=6); J[name] = list(q.size); print(name, q.size, os.path.getsize(p) // 1024, "KB")
    json.dump(J, open(P, "w"), separators=(",", ":")); sys.exit()
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/art/{'cast' if CASTS else 'things'}.txt", encoding="utf8") if l.startswith(sheet + "|")]; N = len(rows); COLS = {12: 4, 6: 3, 4: 2, 2: 2, 1: 1}[N]; ROWS = N // COLS
A = np.asarray(Image.open(f).convert("RGB")).astype(float); H, W, _ = A.shape; bg = np.median(np.concatenate([A[:5].reshape(-1, 3), A[-5:].reshape(-1, 3)]), 0); d = np.sqrt(((A - bg) ** 2).sum(2))
spill = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1); near = nd.binary_dilation(d < 60, iterations=6); a = 1 - np.where(near, spill, np.clip((spill - .35) / .4, 0, 1)); a = np.where((d < 45) | (a < .08), 0, a)
t = np.maximum(a, .08)[..., None]; C = np.where((a > 0)[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), 0)
soft = nd.gaussian_filter(A, (1.2, 1.2, 0)); step = np.maximum(np.abs(np.diff(soft, axis=0, append=soft[-1:])).max(2), np.abs(np.diff(soft, axis=1, append=soft[:, -1:])).max(2)) < 9                      # the glow of a lamp: unmixed from the magenta (see scripts/pics/cut_sheet.py)
gl, _ = nd.label(step); ids = np.unique(gl[(d < 12) & step]); glow = nd.binary_dilation(np.isin(gl, ids[ids > 0]), iterations=3) & (a > 0) & (C[..., 0] - C[..., 1] > 14) & (C[..., 2] - C[..., 1] > 14)
u = np.where(glow, np.clip(np.maximum(C[..., 0] - C[..., 1], C[..., 2] - C[..., 1]) / 255, 0, .97), 0); C = np.where(glow[..., None], np.clip((C - u[..., None] * np.array([255, 0, 255])) / (1 - u[..., None]), 0, 255), C); a = a * (1 - u); pale = glow & (C.max(2) - C.min(2) < 60); C = np.where(pale[..., None], C * .25 + np.array([255, 238, 170]) * .75, C); a = np.where(pale, a * .75, a); a[a < .06] = 0  # what is left of a lamp's glow is warm light, never a grey ring
solid = a > .5; lab, n = nd.label(nd.binary_dilation(solid, iterations=3)); cell = {}; bad = []
parts = [(i + 1, sl, int(((lab[sl] == i + 1) & solid[sl]).sum())) for i, sl in enumerate(nd.find_objects(lab))]; main = [p for p in parts if p[2] > W * H / N * .04]
for i, sl, size in parts:
    if size < 60: continue
    cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
    if size <= W * H / N * .04 and main: m = min(main, key=lambda p: max(p[1][0].start - cy, cy - p[1][0].stop, 0) ** 2 + max(p[1][1].start - cx, cx - p[1][1].stop, 0) ** 2); cy, cx = (m[1][0].start + m[1][0].stop) / 2, (m[1][1].start + m[1][1].stop) / 2
    cell.setdefault(int(cy / H * ROWS) * COLS + int(cx / W * COLS), []).append(i)
KIND = "cast" if CASTS else "art"; D = f"{ROOT}/src/quest/data/{KIND}.json"; J = json.load(open(D)) if os.path.exists(D) else {}; look = Image.new("RGB", (N * 190, 520), "#e9f1f4"); look.paste("#22304a", (0, 260, N * 190, 520))
POSES = CASTS and "-" in rows[0][1]; one = 0  # twelve movements of one person: all in one size (measured on the first picture)
for k, r in enumerate(rows):
    if k not in cell: bad.append(f"{r[1]} missing"); continue
    m = np.isin(lab, cell[k]) & (a > 0); ys, xs = np.where(m & solid); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; o = np.dstack([C, a * m * 255])[y0:y1, x0:x1].clip(0, 255).astype("uint8")
    turn = [float(x[4:]) for x in r[3:] if x.startswith("rot=")]                                                              # sheet|name|text|rot=-48 : painted at a slant, laid straight here (degrees, anticlockwise)
    if turn: q = Image.fromarray(o, "RGBA").rotate(turn[0], Image.BICUBIC, expand=True); q = q.crop(q.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox()); o = np.asarray(q); y1, x1 = y0 + o.shape[0], x0 + o.shape[1]
    if x1 - x0 > W / COLS * 1.1 or y1 - y0 > H / ROWS * 1.02: bad.append(f"{r[1]} touches its neighbour")  # "touches" may only mean: wider than its cell; look at the sheet
    feet = np.where(o[int(o.shape[0] * .96):, :, 3].max(0) > 128)[0]; mid = (feet.min() + feet.max()) / 2 / o.shape[1]; im = Image.fromarray(o, "RGBA"); one = one or HIGH / im.height; s = one if POSES else HIGH * (2.4 if "huge" in r[3:] else 1.9 if "big" in r[3:] else 1) / (im.height if CASTS else max(im.size)); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    for y in (0, 260): q = im.copy(); q.thumbnail((240, 240) if CASTS else (180, 180), Image.LANCZOS); look.paste(q, (k * 190 + 95 - q.width // 2, y + 10), q)
    if "--install" in sys.argv: os.makedirs(f"{ROOT}/public/hero/{KIND}", exist_ok=True); im.save(f"{ROOT}/public/hero/{KIND}/{r[1]}.webp", "WEBP", quality=88, method=6); J[r[1]] = [im.width, im.height] + ([round(mid, 3)] if CASTS else [])
look.save(os.path.splitext(f)[0] + "_cast.png"); print(f"{N - len(bad)} of {N} good", bad)
if "--install" in sys.argv: json.dump(J, open(D, "w"), ensure_ascii=False, indent=0, sort_keys=True)
