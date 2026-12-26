#!/usr/bin/env python3
"""THE BIG STANDING HERO of the armory page (owner, 26 Dec): python3 scripts/hero-art/stand.py <folder with the paintings>
Painted by Gemini on one paper doll per hero, all in exactly the same place (1696x2528, magenta ground): <who>-0 plain, <who>-r in rags with the burden, <who>-<tier> whole set, <who>-<tier>b helmet+belt+boots, <who>-<tier>c the breastplate alone;
swords.png and shields.png (4x2). What differs from the plain doll IS the piece, so any mix of tiers fits. -> public/hero/stand/<who>-<tier>.webp (all layers of a tier in one file), <who>-0, <who>-r, arms.webp and src/quest/data/stand.json."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); SRC = sys.argv[1]; OUT = f"{ROOT}/public/hero/stand"; W, H = 848, 1264; os.makedirs(OUT, exist_ok=True)
def key(p, size=(W, H)):
    """Magenta ground -> transparent, its shine taken off the edges."""
    A = np.asarray(Image.open(p).convert("RGB").resize(size, Image.LANCZOS)).astype(float); bg = np.median(np.concatenate([A[:4].reshape(-1, 3), A[-4:].reshape(-1, 3)]), 0); d = np.sqrt(((A - bg) ** 2).sum(2))
    spill = np.clip((np.minimum(A[..., 0], A[..., 2]) - A[..., 1]) / max(1, min(bg[0], bg[2]) - bg[1]), 0, 1); near = nd.binary_dilation(d < 70, iterations=4); a = 1 - np.where(near, spill, 0); a = np.where((d < 40) | (a < .1), 0, a)
    t = np.maximum(a, .1)[..., None]; C = np.where((a > 0)[..., None], np.clip((A - (1 - t) * bg) / t, 0, 255), 0); return A, C, a
def big(m, n):
    lab, k = nd.label(m); s = nd.sum(m, lab, range(1, k + 1)); return np.isin(lab, 1 + np.where(np.asarray(s) >= n)[0]) if k else m
def differs(A, B, thr=30, fill=700):
    d = nd.gaussian_filter(np.abs(A - B).max(2), 1.1) > thr; d = big(nd.binary_opening(d, iterations=1), 260); d = nd.binary_closing(np.pad(d, 8), iterations=5)[8:-8, 8:-8]; holes = nd.binary_fill_holes(d) & ~d; d |= holes & ~big(holes, fill); return d
Y = np.arange(H)[:, None] / H * np.ones((1, W))
def layer(X, base, lo, hi, ref=None, no=None, thr=30, fill=700, same=None, hue=False):
    """(what lies on top, what of the plain doll must go) between two heights."""
    m = differs(X[0], (ref or base)[0], thr, fill) & (Y > lo) & (Y < hi)
    if same is not None:  # what belongs to the piece looks alike in the whole set and without the breastplate; folds of the tunic and trimmings of its collar do not
        like = nd.gaussian_filter(np.abs(X[0] - same[0]).max(2), 1.0) < 34; tan = (X[1][..., 0] - X[1][..., 1] > 25) & (X[1][..., 0] - X[1][..., 2] > 34) & (lo > 0) & (lo < .7); tan = m & nd.binary_dilation(nd.binary_opening(tan & m, iterations=2), iterations=2); cream = (X[1][..., 0] - X[1][..., 1] < 25) & (X[1][..., 0] > 112) & (X[1][..., 0] - X[1][..., 2] > 5); tan = tan & ~cream if (m & like & tan).sum() < .8 * tan.sum() else tan & False; m = big(nd.binary_opening(m & (like | tan), iterations=2), 420); m = nd.binary_closing(np.pad(m, 8), iterations=4)[8:-8, 8:-8]; h = nd.binary_fill_holes(m) & ~m; m |= h & ~big(h, 1500 if lo else 500)
        if hue:  # shadows on the cream tunic have the tunic's hue, whatever their brightness: no rope and no leather has it
            T = X[1].sum(2) + 1; cream = (np.abs(X[1][..., 0] / T - .358) < .029) & (np.abs(X[1][..., 2] / T - .303) < .034) & (T > 200); m = big(nd.binary_opening(m & ~cream, iterations=1), 420); h = nd.binary_fill_holes(m) & ~m; m |= h & ~big(h, 700)
    if no is not None: m &= ~no
    m = big(m, 260); s = np.clip(nd.gaussian_filter(nd.binary_dilation(m, iterations=1).astype(float), .8) * 1.15, 0, 1); over = np.dstack([X[1], X[2] * s * 255]); off = (X[2] < .5) & (base[2] > .02) & (Y > lo) & (Y < hi) & nd.binary_dilation(m, iterations=70 if lo == 0 else 14); gone = np.clip(nd.gaussian_filter(nd.binary_dilation(off, iterations=1).astype(float), .7) * 1.4, 0, 1) * (Y > lo) * (Y < hi) if lo == 0 else np.clip(base[2] - X[2], 0, 1) * off
    return over, np.dstack([np.zeros((H, W, 3)), gone * 255]), m
def clean(L, hands):
    """A layer without what is not its own: the edge of a hand that was painted a hair differently, and the pink of the ground in its outline."""
    a = np.where(hands, 0, L[..., 3]); keep = big(a > 40, 60); a = np.where(nd.binary_dilation(keep, iterations=2), a, 0); C = L[..., :3]; pink = np.minimum(C[..., 0], C[..., 2]) - C[..., 1]; rim = nd.binary_dilation(a < 200, iterations=4)
    s = np.where(rim & (pink > 14), pink - 6, 0); return np.dstack([C[..., 0] - s, C[..., 1], C[..., 2] - s, a])
def hands_of(base):
    r, g, b = base[1][..., 0], base[1][..., 1], base[1][..., 2]; X = np.arange(W)[None] / W; m = nd.binary_opening((base[2] > .5) & (r > 165) & (r - g > 30) & (r - b > 56) & (Y > .53) & (Y < .64) & ((X < .33) | (X > .67)), iterations=2)
    return nd.binary_dilation(nd.binary_fill_holes(big(m, 900)), iterations=13) & nd.binary_dilation(base[2] > .03, iterations=1)
def bare(L, base):
    """His skin where it shows in a layer (round the eyes in a helmet, between the straps of a sandal), or None: what is the plain doll itself, and the shade beside it in the colour of shaded skin (wood, bronze and linen have less or more blue)."""
    B, C = base[1], L[..., :3]; r, g, b = B[..., 0], B[..., 1], B[..., 2]; place = nd.binary_dilation((base[2] > .5) & (r > 150) & (r - g > 30) & (r - b > 60) & (r - b < r * .56), iterations=2); on = L[..., 3] > 30
    s = C.sum(2) + 1; R, Q = nd.gaussian_filter(C[..., 0], .8) / nd.gaussian_filter(s, .8), nd.gaussian_filter(C[..., 2], .8) / nd.gaussian_filter(s, .8); tone = (R > .412) & (R < .5) & (Q > .236) & (Q < .269) & (C[..., 0] > 140)
    sure = nd.binary_opening(place & on & tone & (np.abs(C - B).max(2) < 42), iterations=1); m = nd.binary_propagation(sure, mask=place & on & tone & nd.binary_dilation(sure, iterations=11)); m = big(m, 30)
    for _ in range(2): m |= nd.binary_dilation(m, iterations=1) & (C[..., 0] - C[..., 2] > 26) & (R > .40) & (Q > .2) & on      # the half-tones of its rim
    if m.sum() < 60: return None
    own = L.copy(); own[..., 3] = np.where(m, L[..., 3], 0); return own
def pack(parts, path):
    boxes, y, W2 = {}, 0, 0; crops = []
    row, x, rh = [], 0, 0
    for n, L in parts.items():
        ys, xs = np.where(L[..., 3] > 6)
        if not len(ys): continue
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; w, h = x1 - x0, y1 - y0
        if x + w > W: y += rh + 2; x = rh = 0
        boxes[n] = [int(v) for v in (x, y, w, h, x0, y0)]; crops.append((x, y, L[y0:y1, x0:x1])); x += w + 2; rh = max(rh, h); W2 = max(W2, x)
    im = Image.new("RGBA", (W2, y + rh)); [im.paste(Image.fromarray(np.clip(c, 0, 255).astype("uint8"), "RGBA"), (x, y)) for x, y, c in crops]; im.save(path, "WEBP", quality=90, method=6, alpha_quality=95); return boxes
if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    def one(who):
        base = key(f"{SRC}/{who}-0.png"); J = {}
        for n in "0r": A, C, a = key(f"{SRC}/{who}-{n}.png"); Image.fromarray(np.dstack([C, a * 255]).astype("uint8"), "RGBA").save(f"{OUT}/{who}-{n}.webp", "WEBP", quality=91, method=6, alpha_quality=95)
        for t in range(1, 9):
            A, B, C = (key(f"{SRC}/{who}-{t}{k}.png") for k in ("", "b", "c"))
            helm, helmX, hm = layer(B, base, 0, .325, same=A); boots, bootsX, _ = layer(B, base, .738, 1, same=A); belt, _, _ = layer(B, base, .44, .735, same=A, hue=t in (1, 3, 4, 8)); chest, chestX, cm = layer(C, base, .235, .725, fill=9000)
            neck, _, _ = layer(A, base, .235, .36, ref=B, no=hm | nd.binary_erosion(cm, iterations=3), thr=24); beltA, _, _ = layer(A, base, .445, .735, ref=C)
            if t == 1: hands = hands_of(base); assert 6000 < hands.sum() < 40000, hands.sum()
            belt, beltA, chest, neck = (clean(q, hands) for q in (belt, beltA, chest, neck)); chestX[..., 3][hands] = 0; none = np.zeros_like(hands); helm, boots = clean(helm, none), clean(boots, none)
            parts = {"helmet": helm, "helmetX": helmX, "breastplate": chest, "breastplateX": chestX, "neck": neck, "belt": belt, "beltA": beltA, "shoes": boots, "shoesX": bootsX}
            for n in ("helmet", "shoes", "neck"):
                own = bare(parts[n], base)
                if own is not None: parts[n + "S"] = own; print(who, t, n, int((own[..., 3] > 30).sum()))
            J[t] = pack(parts, f"{OUT}/{who}-{t}.webp")
        return who, J
    def arms():
        if not os.path.exists(f"{SRC}/swords.png"): return "arms", json.load(open(f"{ROOT}/src/quest/data/stand.json"))["arms"]
        parts = {}
        for n in ("sword", "shield"):
            A, C, a = key(f"{SRC}/{n}s.png", (2528, 1696)); lab, k = nd.label(nd.binary_dilation(a > .5, iterations=5)); sl = [(i + 1, o) for i, o in enumerate(nd.find_objects(lab)) if (lab[o] == i + 1).sum() > 9000]; assert len(sl) == 8, (n, len(sl))
            for i, o in sl: r, c = int((o[0].start + o[0].stop) / 2 / 848), int((o[1].start + o[1].stop) / 2 / 632); parts[f"{n}-{r*4+c+1}"] = np.dstack([C, a * (lab == i) * 255])[o]
        x = y = rh = 0; J = {}; hi = {"sword": 560, "shield": 440}; im = Image.new("RGBA", (1500, 2400))
        for n, L in sorted(parts.items()):
            q = Image.fromarray(np.clip(L, 0, 255).astype("uint8"), "RGBA"); q = q.crop(q.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox()); h = hi[n[:-2]]; q = q.resize((round(q.width * h / q.height), h), Image.LANCZOS)
            if x + q.width > 1500: y += rh + 2; x = rh = 0
            im.paste(q, (x, y)); J[n] = [x, y, q.width, q.height]; x += q.width + 2; rh = max(rh, h)
        im = im.crop((0, 0, 1500, y + rh)); im.save(f"{OUT}/arms.webp", "WEBP", quality=90, method=6, alpha_quality=95); return "arms", J
    from multiprocessing import get_context
    ctx = get_context("fork"); q = ctx.Queue(); fs = [lambda: one("boy"), lambda: one("girl"), arms]; ps = [ctx.Process(target=lambda f=f: q.put(f())) for f in fs]; [p.start() for p in ps]; J = {"size": [W, H]}; [J.update([q.get()]) for _ in ps]; [p.join() for p in ps]
    json.dump(J, open(f"{ROOT}/src/quest/data/stand.json", "w"), separators=(",", ":"), sort_keys=True); os.system(f"{sys.executable} {ROOT}/scripts/hero-art/fist.py"); print(sum(os.path.getsize(f"{OUT}/{f}") for f in os.listdir(OUT)) // 1024, "kB", len(os.listdir(OUT)), "files")
