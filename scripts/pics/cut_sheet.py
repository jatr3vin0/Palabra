#!/usr/bin/env python3
"""Cuts a painted sheet (flat magenta ground) into single pictures and gives them to their words.
  python3 scripts/pics/cut_sheet.py <image> <sheet number> [--install [--only word,word]] [--cols n]
(sheet "2:gracias" = a sheet with only that picture)
Writes <image>_check.png: every picture at game size on a light and a dark ground, and <image>_big.png.
Names every faulty picture (cut off, touching its neighbour, missing); a faulty one is never installed, the good ones are.
With --out <dir>: every picture by itself, nothing exchanged.
With --install: data-src/pictos-raw/own_<word>.webp + pic_overrides.json; then run build_atlas.py and lookalikes.py."""
import sys, os, json, re, unicodedata
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); B = f"{ROOT}/scripts/vocab/build5000/"
img, sheet = sys.argv[1], sys.argv[2]; COLS = int(sys.argv[sys.argv.index("--cols") + 1]) if "--cols" in sys.argv else 0
rows = [l.rstrip("\n").split("|") for l in open(f"{ROOT}/scripts/pics/scenes.txt", encoding="utf8") if l.strip() and l[0] != "#"]; sheet, _, only = sheet.partition(":"); rows = [r for r in rows if r[0] == sheet and (not only or r[1] in only.split(","))]; N = len(rows); COLS = COLS or {12: 4, 1: 1}.get(N, 3); ROWS = N // COLS
A = np.asarray(Image.open(img).convert("RGB")).astype(float); H, W, _ = A.shape
edge = np.concatenate([A[:6].reshape(-1, 3), A[-6:].reshape(-1, 3), A[:, :6].reshape(-1, 3), A[:, -6:].reshape(-1, 3)]); bg = np.median(edge, 0)
d = np.sqrt(((A - bg) ** 2).sum(2))
# How much magenta is mixed into a pixel, min(R,B) - G, says how see-through its edge is.
CRISP = bool(re.match(r"[nop]\d|t0[7-9]|t1\d", sheet)); GREEN = bg[1] > max(bg[0], bg[2])                                                                                                # sheets with purple and pink things are painted on green
spill = np.clip((A[..., 1] - np.maximum(A[..., 0], A[..., 2])) / max(1, bg[1] - max(bg[0], bg[2])), 0, 1) if GREEN else np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1)
far = nd.binary_dilation(d < 60, iterations=max(4, W // 250))                                                                    # close to the ground every bit counts; inside, only a clear mix
inner = np.clip((spill - (.6 if GREEN else .3)) / .4, 0, 1)                                                                      # a hole or a glow deep inside: only a strong tint counts (a leaf is green too)
a = 1 - np.where(far, spill, inner); a = np.where((d < 45) | (a < .08), 0, a); t = np.maximum(a, .08)[..., None]
C = np.where((a > 0)[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), 0)
# A glow, a ray or a light sky that ends in the ground without an outline is a mix with magenta: it is unmixed, so a lamp shines yellow and not pink.
if not GREEN:
    soft = nd.gaussian_filter(A, (1.2, 1.2, 0)); step = np.maximum(np.abs(np.diff(soft, axis=0, append=soft[-1:])).max(2), np.abs(np.diff(soft, axis=1, append=soft[:, -1:])).max(2)) < 9                  # a glow fades slowly into the ground; clothes and outlines end at once and are left alone
    lab, _ = nd.label(step); ids = np.unique(lab[(d < 12) & step]); glow = nd.binary_dilation(np.isin(lab, ids[ids > 0]), iterations=3) & (a > 0) & (C[..., 0] - C[..., 1] > 14) & (C[..., 2] - C[..., 1] > 14)
    u = np.where(glow, np.clip(np.maximum(C[..., 0] - C[..., 1], C[..., 2] - C[..., 1]) / 255, 0, .97), 0); C = np.where(glow[..., None], np.clip((C - u[..., None] * np.array([255, 0, 255])) / (1 - u[..., None]), 0, 255), C); a = a * (1 - u); pale = glow & (C.max(2) - C.min(2) < 60); C = np.where(pale[..., None], C * .25 + np.array([255, 238, 170]) * .75, C); a = np.where(pale, a * .75, a); a[a < .06] = 0  # what is left of a lamp's glow is warm light, never a grey ring
def place(opt):                                                                                                                   # the places on the sheet of the words named after an option
    ws = sys.argv[sys.argv.index(opt) + 1].split(",") if opt in sys.argv else []; m = np.zeros((H, W), bool)
    for k, r_ in enumerate(rows):
        if r_[1].split(",")[0] in ws: r, c = divmod(k, COLS); m[r * H // ROWS:(r + 1) * H // ROWS, c * W // COLS:(c + 1) * W // COLS] = True
    return m
gone = place("--noglow"); clear = place("--clear")
if gone.any(): a = np.where(gone & nd.binary_dilation(np.isin(lab, ids[ids > 0]), iterations=4), 0, a)                             # --noglow word: the light around it goes away altogether, up to its outline
if clear.any(): m_ = np.where(clear, np.clip(np.minimum(C[..., 0], C[..., 2]) - C[..., 1], 0, 255), 0); C[..., 0] -= m_; C[..., 2] -= m_ * .6   # --clear word: glass and nets lose the pink that shines through them
solid = a > .5; blobs, n = nd.label(nd.binary_dilation(solid, iterations=max(3, W // 200))); cells = {}; faults = {}
def fault(i, why): faults.setdefault(i, []).append(why)
parts = []
for i, sl in enumerate(nd.find_objects(blobs)):
    m = (blobs[sl] == i + 1) & solid[sl]
    if m.sum() < W * H * 0.0004: continue
    cy, cx = nd.center_of_mass(m); parts.append((i, sl, m.sum(), cy, cx))
main = [p for p in parts if p[2] > W * H / N * .05]
for i, sl, size, cy, cx in parts:
    if size < W * H / N * .012 and main:                                                                                          # a drop, a spark, a leaf: it belongs to the nearest big thing, not to the cell it flew into
        near = min(main, key=lambda p: max(p[1][0].start - sl[0].start - cy, sl[0].start + cy - p[1][0].stop, 0) ** 2 + max(p[1][1].start - sl[1].start - cx, sl[1].start + cx - p[1][1].stop, 0) ** 2); cy, cx, sl = near[3], near[4], near[1]
    cells.setdefault(int((sl[0].start + cy) / H * ROWS) * COLS + int((sl[1].start + cx) / W * COLS), []).append(i + 1)
OKD = sys.argv[sys.argv.index("--accept") + 1].split(",") if "--accept" in sys.argv else []                                           # looked at by eye and fine
out = {}
for k in range(N):
    if k not in cells: fault(k, "missing"); continue
    r, c = divmod(k, COLS); mask = np.isin(blobs, cells[k]); ys, xs = np.where(mask & solid); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if (x1 - x0) > W / COLS * 1.02 or (y1 - y0) > H / ROWS * 1.02: fault(k, "touches its neighbour")
    s = mask & solid                                                                                                              # cut off = a long dead-straight end exactly on the border of its place
    for name, line, pos, want, span in (("top", s[y0], y0, r * H / ROWS, x1 - x0), ("bottom", s[y1 - 1], y1, (r + 1) * H / ROWS, x1 - x0), ("left", s[:, x0], x0, c * W / COLS, y1 - y0), ("right", s[:, x1 - 1], x1, (c + 1) * W / COLS, y1 - y0)):
        if abs(pos - want) < W * .012 and line.sum() > span * .1: fault(k, "cut off at the " + name)
    # sawn off = a straight end that is not closed by a dark outline (a branch, a cloth, a spoon that simply stops), wherever it lies
    for name, cut, sub, span in (("top", s[y0:y0 + 4, x0:x1], C[y0 + 2, x0:x1], x1 - x0), ("bottom", s[y1 - 4:y1, x0:x1], C[y1 - 3, x0:x1], x1 - x0), ("left", s[y0:y1, x0:x0 + 4].T, C[y0:y1, x0 + 2], y1 - y0), ("right", s[y0:y1, x1 - 4:x1].T, C[y0:y1, x1 - 3], y1 - y0)):
        flat = cut.all(0); runs, m_ = nd.label(flat); size_ = nd.sum(flat, runs, range(1, m_ + 1)) if m_ else [0]; j_ = int(np.argmax(size_)) + 1
        if max(size_) > span * .05 and sub[runs == j_].mean() > 100: fault(k, f"sawn off at the {name}")
    left = (np.clip((np.minimum(C[..., 0], C[..., 2]) - C[..., 1]) / 255, 0, 1) > .35) & (a > .3) & mask
    if not GREEN and left.sum() > (mask & solid).sum() * .004: fault(k, f"magenta left in it ({left.sum() / max(1, (mask & solid).sum()):.1%})")
    # a person painted down to the waist ends in a dead-straight line: round it off and close it with an outline
    cell = np.dstack([C, a * mask * 255])[y0:y1, x0:x1].copy(); h, w = cell.shape[:2]; row = np.where(cell[max(0, h - 4), :, 3] > 128)[0]
    above = np.where(cell[int(h * .93), :, 3] > 128)[0]                                                                           # a foot or a round base gets narrower towards its end, a cut waist does not
    if len(row) and np.ptp(row) + 1 > .22 * w and len(row) > .85 * (np.ptp(row) + 1) and np.ptp(row) > .9 * np.ptp(above) and sum("sawn off" in f_ for f_ in faults.get(k, [])) < 4:
        l, r_ = row.min(), row.max(); body = cell[int(h * .97), l:r_ + 1, :3]; edge_dark = (cell[h - max(3, h // 90):h - 1, l:r_ + 1, :3].mean() < 95)                        # already ends in a dark outline: it is finished
        if not edge_dark:
            xs_ = np.arange(l, r_ + 1); u = (xs_ - (l + r_) / 2) / max(1, (r_ - l) / 2); lift = (h * .075 * u ** 2 + 0).astype(int); th = max(3, h // 95)
            for x_, q in zip(xs_, lift): cell[h - q:, x_, 3] = 0 if q else cell[h - q:, x_, 3]; cell[max(0, h - q - th):h - q, x_, :3] = (70, 40, 28)
    if CRISP:                                                                                                                     # a soft haze around the painting is no part of it: only what lies at its solid body stays
        A8 = cell[..., 3]; body = nd.binary_opening(A8 > 225, iterations=2); body |= (A8 > 225) & nd.binary_dilation(body, iterations=8); far_ = nd.distance_transform_edt(~body); A8[far_ > max(3, W // 1100)] = 0
        bits, nb = nd.label(A8 > 0); sizes = nd.sum(A8 > 0, bits, range(1, nb + 1)); A8[np.isin(bits, [j + 1 for j, z in enumerate(sizes) if z < h * w * .0006])] = 0
    if any("cut off" in f_ for f_ in faults.get(k, [])):                                                                          # accepted by eye although it runs into the border: at least no square corner
        q = int(.16 * min(h, w)); Y, X = np.ogrid[:h, :w]; dy = np.maximum(np.maximum(q - Y, Y - (h - 1 - q)), 0); dx = np.maximum(np.maximum(q - X, X - (w - 1 - q)), 0); cell[..., 3] *= np.clip(q - np.sqrt(dx * dx + dy * dy) + .5, 0, 1)
    im = Image.fromarray(cell.astype(np.uint8), "RGBA")
    f = 256 / max(im.size); im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS); o = Image.new("RGBA", (256, 256)); o.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2)); out[k] = o
for k in [k for k in faults if rows[k][1].split(",")[0] in OKD and k in out]: del faults[k]
chk = Image.new("RGB", (N * 100, 200), "#f4ecd8"); chk.paste("#2a1030", (0, 100, N * 100, 200)); big = Image.new("RGB", (COLS * 270, ROWS * 270), "#2f7d8c")
for k, o in out.items():
    s = o.resize((92, 92), Image.LANCZOS); [chk.paste(s, (k * 100 + 4, y), s) for y in (4, 104)]; big.paste(o, (k % COLS * 270 + 7, k // COLS * 270 + 7), o)
base = os.path.splitext(img)[0]; chk.save(base + "_check.png"); big.save(base + "_big.png")
for k, why in sorted(faults.items()): print(f"FAULT {k+1} {rows[k][1]}: {', '.join(why)}")
print(f"{N - len(faults)} of {N} good")
def rim(o):                                                                                                                       # the last three points before the clear ground: the pink of the ground that shines into the edge goes away
    a = np.asarray(o).copy(); m = (a[..., 3] > 0) & nd.binary_dilation(a[..., 3] < 20, iterations=3, border_value=1); r, g, b = [a[..., i].astype(int) for i in range(3)]
    m &= np.minimum(r, b) - g > 10; top = (g + 10).clip(0, 255); a[..., 0] = np.where(m, np.minimum(r, top), r); a[..., 2] = np.where(m, np.minimum(b, top), b); return Image.fromarray(a)
if not GREEN: out = {k: rim(o) for k, o in out.items()}
if "--out" in sys.argv:                                                                                                          # every picture by itself, to be looked at beside the old one BEFORE anything is exchanged: <dir>/<sheet>_<place>.webp + faults.json
    D = sys.argv[sys.argv.index("--out") + 1]; os.makedirs(D, exist_ok=True); [o.save(f"{D}/{sheet}_{k + 1}.webp", "WEBP", quality=94, method=6) for k, o in out.items()]
    json.dump({str(k + 1): v for k, v in faults.items()}, open(f"{D}/{sheet}_faults.json", "w"))
if "--install" in sys.argv:
    v5 = {}; [v5.setdefault(w["es"].lower(), w["id"]) for w in json.load(open(f"{ROOT}/src/quest/data/vocab5000.json"))]
    ov = json.load(open(B + "pic_overrides.json"))
    take = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else [r[1] for r in rows]
    for k, o in out.items():
        if k in faults or rows[k][1] not in take and rows[k][1].split(",")[0] not in take: continue
        ws = rows[k][1].split(",")
        if ws == ["-"]: continue                                                                                                  # painted, but not wanted
        slug = "own_" + (v5.get(ws[0].lower()) or re.sub(r"\W+", "_", unicodedata.normalize("NFD", ws[0]).encode("ascii", "ignore").decode()))  # the word's id, so papa and papá, bajo and bajó never share a file
        o.save(f"{ROOT}/data-src/pictos-raw/{slug}.webp", "WEBP", quality=92); 
        for w in ws: ov[v5[w.lower()]] = slug
    json.dump(ov, open(B + "pic_overrides.json", "w"), ensure_ascii=False, indent=0); print("installed; now run build_atlas.py and lookalikes.py")
